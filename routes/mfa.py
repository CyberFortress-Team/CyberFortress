import random
import threading
import time
import uuid
from flask import Blueprint, jsonify, request
from db import log_security_event
from routes.audit import log_security_audit
from routes.rate_limit import auth_rate_limiter, get_client_ip, rate_limit_response

mfa_bp = Blueprint('mfa', __name__, url_prefix='/api/mfa')

# In-memory store for demonstration MFA verification sessions (5-minute TTL = 300s)
# Format: session_id -> { "username": ..., "otp": ..., "created_at": ..., "expires_at": ... }
MFA_SESSION_TTL_SECONDS = 300
MFA_SESSIONS = {}
MFA_SESSIONS_LOCK = threading.Lock()

# Predefined educational demonstration credentials (as specified in PRD Section 3.4)
DEMO_USERS = {
    'analyst': {
        'username': 'analyst',
        'password': 'CyberFortress2026!',
        'role': 'Senior Security Operations Analyst',
        'email': 'analyst@cyberfortress.org'
    },
    'demo_user': {
        'username': 'demo_user',
        'password': 'Password123!',
        'role': 'Junior Cybersecurity Intern',
        'email': 'intern@cyberfortress.org'
    }
}

AUTHENTICATION_FACTORS = [
    {
        'factor': 'Knowledge',
        'description': 'Something You Know',
        'examples': ['Passwords', 'Passphrases', 'PINs', 'Security Questions'],
        'vulnerability': 'Vulnerable to phishing, credential-stuffing, keyloggers, and dictionary attacks.'
    },
    {
        'factor': 'Possession',
        'description': 'Something You Have',
        'examples': ['Virtual Authenticator App (TOTP)', 'Hardware FIDO2 Security Key', 'SMS Token', 'Smart Card'],
        'vulnerability': 'Attacker cannot compromise this remotely without physically possessing the device or cryptographic secret.'
    },
    {
        'factor': 'Inherence',
        'description': 'Something You Are',
        'examples': ['Biometric Fingerprint Scan', 'Facial Recognition', 'Retina Scan', 'Voice Recognition'],
        'vulnerability': 'Extremely difficult to spoof or forge without physical access and specialized equipment.'
    }
]

SUPPORTED_MFA_METHODS = [
    {
        'id': 'totp',
        'name': 'Time-based One-Time Passcode (TOTP)',
        'factor_type': 'Possession',
        'description': 'Dynamic 6-digit cryptographic verification codes regenerated every 30 seconds via virtual authenticator apps.',
        'security_rating': 'High',
        'recommended': True
    },
    {
        'id': 'fido2',
        'name': 'FIDO2 / WebAuthn Hardware Security Key',
        'factor_type': 'Possession',
        'description': 'Physical cryptographic USB/NFC hardware security keys providing phishing-resistant public-key authentication.',
        'security_rating': 'Maximum',
        'recommended': True
    },
    {
        'id': 'biometrics',
        'name': 'Biometric Verification (FIDO Inherence)',
        'factor_type': 'Inherence',
        'description': 'TouchID, Windows Hello facial recognition, or fingerprint sensors verifying physical user presence.',
        'security_rating': 'High',
        'recommended': False
    },
    {
        'id': 'sms',
        'name': 'SMS / Email One-Time Code',
        'factor_type': 'Possession',
        'description': 'Single-use numerical codes transmitted out-of-band via telecommunications (legacy standard).',
        'security_rating': 'Moderate / Deprecated',
        'recommended': False
    }
]

def _is_session_expired(session: dict, now: float) -> bool:
    expires_at = session.get('expires_at', session['created_at'] + MFA_SESSION_TTL_SECONDS)
    return now >= expires_at


def clean_expired_sessions() -> int:
    """Remove MFA sessions exceeding the 5-minute TTL and return purged count."""
    now = time.time()
    with MFA_SESSIONS_LOCK:
        expired = [sid for sid, data in MFA_SESSIONS.items() if _is_session_expired(data, now)]
        for sid in expired:
            MFA_SESSIONS.pop(sid, None)
    return len(expired)

@mfa_bp.route('/methods', methods=['GET'])
@mfa_bp.route('/demo-credentials', methods=['GET'])
def get_demo_credentials():
    """
    Returns educational demo credentials, factor definitions, supported methods,
    and comparative data for interactive student learning.
    """
    return jsonify({
        'status': 'success',
        'methods': SUPPORTED_MFA_METHODS,
        'authentication_factors': AUTHENTICATION_FACTORS,
        'demo_accounts': [
            {
                'username': u['username'],
                'password': u['password'],
                'role': u['role'],
                'email': u['email']
            }
            for u in DEMO_USERS.values()
        ],
        'comparative_security': {
            'password_only': {
                'title': 'Single-Factor Authentication (Password Only)',
                'security_level': 'Low / Vulnerable',
                'failure_mode': 'If credentials are stolen via phishing or data breaches, attacker achieves 100% immediate account takeover.',
                'attack_resistance': '0% resistance against credential stuffing or phishing.'
            },
            'mfa_protected': {
                'title': 'Multi-Factor Authentication (Password + TOTP)',
                'security_level': 'High / Resilient',
                'failure_mode': 'Even with valid password, attacker lacks the 30-second cryptographic token. Login attempt is completely rejected.',
                'attack_resistance': '99.9% reduction in automated account takeover attacks (CISA / NIST Guidelines).'
            }
        }
    }), 200

@mfa_bp.route('/login', methods=['POST'])
def mfa_login():
    """
    Step 1: Primary Authentication Handshake.
    Validates username and password against demonstration credentials.
    Upon success, generates a time-sensitive 6-digit OTP and session token.
    """
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('mfa_login', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    clean_expired_sessions()
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip().lower()
    password = data.get('password') or ''

    if not username or not password:
        return jsonify({
            'status': 'error',
            'message': 'Username and password are required.'
        }), 400

    user = DEMO_USERS.get(username)
    if not user or user['password'] != password:
        auth_rate_limiter.record_failure('mfa_login', client_ip)
        log_security_event(
            'Failed Primary Login',
            'Medium',
            f'Authentication failed for user "{username}": invalid credentials supplied.',
            'Investigating'
        )
        return jsonify({
            'status': 'error',
            'message': 'Invalid username or password. Use demo account: analyst / CyberFortress2026!'
        }), 401

    # Generate 6-digit demonstration OTP and session ID with 5-minute TTL
    session_id = str(uuid.uuid4())
    otp_code = f"{random.randint(100000, 999999)}"
    now = time.time()

    with MFA_SESSIONS_LOCK:
        MFA_SESSIONS[session_id] = {
            'username': username,
            'otp': otp_code,
            'created_at': now,
            'expires_at': now + MFA_SESSION_TTL_SECONDS,
            'attempts': 0
        }

    return jsonify({
        'status': 'success',
        'requires_mfa': True,
        'session_id': session_id,
        'demo_otp': otp_code,  # Displayed in UI to simulate authenticator app readout
        'demo_otp_hint': f"🔑 [LIVE DEMO OTP]: {otp_code} (Valid for 5 minutes. Enter this code in Step 2 to verify possession factor)",
        'presentation_helper': {
            'otp_code': otp_code,
            'instructions': f"For live classroom/evaluator demonstration: Copy '{otp_code}' into the OTP input field to simulate virtual authenticator token verification.",
            'expires_in_seconds': 300,
            'test_account': username
        },
        'step': 1,
        'message': f"Primary credentials verified. Step 2 required: Enter 6-digit virtual authenticator code ({otp_code}).",
        'user': {
            'username': user['username'],
            'email': user['email'],
            'role': user['role']
        }
    }), 200

@mfa_bp.route('/verify', methods=['POST'])
def mfa_verify():
    """
    Step 2: Secondary Verification Handshake.
    Validates submitted 6-digit OTP code against session token.
    Demonstrates successful vs. failed outcomes and logs audit events.
    """
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('mfa_verify', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    clean_expired_sessions()
    data = request.get_json(silent=True) or {}
    session_id = data.get('session_id')
    otp_code = (data.get('otp_code') or data.get('token') or '').strip()

    if not session_id or not otp_code:
        return jsonify({
            'status': 'error',
            'message': 'Session ID and 6-digit OTP code are required.'
        }), 400

    with MFA_SESSIONS_LOCK:
        session = MFA_SESSIONS.get(session_id)
        if session and _is_session_expired(session, time.time()):
            MFA_SESSIONS.pop(session_id, None)
            session = None

    if not session:
        auth_rate_limiter.record_failure('mfa_verify', client_ip)
        log_security_audit('mfa_otp_failed', reason='invalid_or_expired_session', path=request.path)
        return jsonify({
            'status': 'error',
            'message': 'MFA session expired or invalid. Please re-authenticate at step 1.'
        }), 400

    session['attempts'] += 1

    # Verify 6-digit OTP code
    if session['otp'] == otp_code:
        # Successful authentication
        username = session['username']
        MFA_SESSIONS.pop(session_id, None)

        log_security_event(
            'MFA Authentication Succeeded',
            'Low',
            f'User "{username}" successfully authenticated with Password + TOTP factor.',
            'Reviewed'
        )

        return jsonify({
            'status': 'success',
            'verified': True,
            'access_granted': True,
            'message': 'Authentication handshake complete. Zero Trust compliance achieved.',
            'explanation': 'Both Knowledge factor (Password) and Possession factor (TOTP) successfully validated.',
            'factors_validated': [
                'Factor 1: Password (Knowledge)',
                'Factor 2: Time-based One-Time Passcode (Possession)'
            ],
            'xp_awarded': 15
        }), 200
    else:
        # Failed verification
        auth_rate_limiter.record_failure('mfa_verify', client_ip)
        username = session['username']
        log_security_audit('mfa_otp_failed', username=username, attempts=session['attempts'], path=request.path)
        log_security_event(
            'MFA Verification Failure',
            'High',
            f'Invalid OTP code submitted for session "{username}". Attempt #{session["attempts"]}.',
            'Investigating'
        )

        return jsonify({
            'status': 'error',
            'verified': False,
            'access_granted': False,
            'message': 'Invalid verification code. Access Denied.',
            'explanation': (
                'Demonstration Insight: Because the attacker does not possess your physical authenticator device, '
                'even a stolen password fails to grant system access.'
            ),
            'attempts_count': session['attempts']
        }), 401

@mfa_bp.route('/compare', methods=['POST'])
def compare_mfa_scenarios():
    """
    Simulates side-by-side comparative attack logic:
    Scenario A: Credential breach without MFA (Account Compromised)
    Scenario B: Credential breach with MFA (Access Blocked / Defended)
    """
    data = request.get_json(silent=True) or {}
    attack_vector = data.get('attack_vector', 'phishing_breach')

    scenarios = {
        'phishing_breach': {
            'vector_name': 'Phishing Credential Harvester',
            'attacker_action': 'Attacker sends phishing email and captures user password "CompanyPass2026!".',
            'without_mfa': {
                'outcome': 'CRITICAL COMPROMISE',
                'description': 'Attacker inputs stolen password. System grants direct access. Data exfiltration begins.',
                'protected': False
            },
            'with_mfa': {
                'outcome': 'ATTACK THWARTED',
                'description': 'Attacker inputs password. System challenges for 6-digit authenticator code. Attacker cannot supply code. Session is terminated and SOC alerted.',
                'protected': True
            }
        },
        'credential_stuffing': {
            'vector_name': 'Dark Web Credential Stuffing',
            'attacker_action': 'Botnet replays 100,000 leaked email/password pairs against login endpoint.',
            'without_mfa': {
                'outcome': 'ACCOUNT TAKEOVER',
                'description': 'Reused passwords succeed. Attacker gains full control of multiple employee profiles.',
                'protected': False
            },
            'with_mfa': {
                'outcome': 'BOTNET NEUTRALIZED',
                'description': 'Every matched password hits an unresolved MFA roadblock. 0 accounts compromised.',
                'protected': True
            }
        },
        'session_hijacking': {
            'vector_name': 'Session Hijacking & Token Replay',
            'attacker_action': 'Attacker intercepts an active browser cookie or attempts re-authentication for sensitive admin actions.',
            'without_mfa': {
                'outcome': 'PRIVILEGE ABUSE',
                'description': 'Attacker performs password resets, exports data, and maintains persistent access with no step-up check.',
                'protected': False
            },
            'with_mfa': {
                'outcome': 'STEP-UP BLOCKED',
                'description': 'Sensitive actions trigger step-up FIDO2/TOTP verification. Attacker lacks the possession factor and the session is revoked.',
                'protected': True
            }
        }
    }

    selected = scenarios.get(attack_vector, scenarios['phishing_breach'])
    return jsonify({
        'status': 'success',
        'comparison': selected,
        'key_takeaway': 'Multi-Factor Authentication stops up to 99.9% of automated credential attacks.'
    }), 200
