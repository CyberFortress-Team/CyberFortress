"""
CyberFortress — Sentinel Server & API Engine
PRD Implementation:
- Flask Backend (Member 2)
- SQLite Database Integration (Member 2)
- SOC Telemetry & CTF Challenge Engine (Member 3)
- Static & Template Page Routing (Member 1)
"""

import os
import time
import uuid
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import BadRequest
from config import Config
from db import close_db, init_db
from routes import (
    health_bp,
    simulation_bp,
    mfa_bp,
    quiz_bp,
    password_bp,
    soc_bp,
    ctf_bp
)
from routes.audit import log_security_audit, setup_security_audit_logger


def create_app(config_class=Config):
    app = Flask(__name__, static_folder='dist', template_folder='dist')
    app.config.from_object(config_class)

    # Initialize SQLite database and baseline seed data
    init_db(app)
    app.teardown_appcontext(close_db)
    app.extensions['security_audit_logger'] = setup_security_audit_logger(app)
    app.extensions['start_time'] = time.monotonic()

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    app.register_blueprint(health_bp)
    app.register_blueprint(simulation_bp)
    app.register_blueprint(mfa_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(password_bp)
    app.register_blueprint(soc_bp)
    app.register_blueprint(ctf_bp)

    @app.before_request
    def prepare_request():
        g.request_start_time = time.perf_counter()
        incoming_id = request.headers.get('X-Request-ID', '').strip()
        try:
            g.request_id = str(uuid.UUID(incoming_id, version=4)) if incoming_id else str(uuid.uuid4())
        except ValueError:
            g.request_id = str(uuid.uuid4())
        if request.path.startswith('/api/') and request.url_rule is not None and request.method in ('POST', 'PUT', 'PATCH'):
            if not request.is_json:
                return jsonify({
                    "status": "error",
                    "message": "Unsupported Media Type: Content-Type must be application/json."
                }), 415
            raw_body = request.get_data(cache=True)
            if raw_body:
                try:
                    request.get_json(silent=False)
                except BadRequest:
                    return jsonify({
                        "status": "error",
                        "message": "Malformed JSON payload."
                    }), 400

    @app.after_request
    def set_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()'
        response.headers['X-Request-ID'] = getattr(g, 'request_id', str(uuid.uuid4()))
        start_time = getattr(g, 'request_start_time', None)
        elapsed_ms = (time.perf_counter() - start_time) * 1000.0 if start_time is not None else 0.0
        response.headers['X-Response-Time-Ms'] = f"{elapsed_ms:.2f}"

        if response.status_code in (400, 404, 429, 500):
            log_security_audit(
                'http_error',
                status=response.status_code,
                method=request.method,
                path=request.path
            )
        return response

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"status": "error", "message": getattr(error, 'description', "Bad request")}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"status": "error", "message": "Endpoint not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"status": "error", "message": "Method not allowed"}), 405

    @app.errorhandler(413)
    def payload_too_large(error):
        return jsonify({
            "status": "error",
            "message": f"Payload too large. Maximum allowed size is {app.config['MAX_CONTENT_LENGTH']} bytes."
        }), 413

    @app.errorhandler(415)
    def unsupported_media_type(error):
        return jsonify({
            "status": "error",
            "message": "Unsupported Media Type: Content-Type must be application/json."
        }), 415

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"status": "error", "message": "Internal server error"}), 500

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/') or path == 'api':
            return jsonify({"status": "error", "message": "Endpoint not found"}), 404
        if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, 'index.html')

    return app

_default_app = None

def __getattr__(name):
    if name == 'app':
        global _default_app
        if _default_app is None:
            _default_app = create_app()
        return _default_app
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

import sys
import sqlite3
import math
from datetime import datetime
from flask import Flask, jsonify, request, send_from_directory, render_template

# Initialize Database if needed
import database

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
database.init_db()

app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')

def get_db():
    conn = database.get_db_connection()
    return conn

# --------------------------------------------------------------------------
# 1. HTML Page Routes (Member 1 & Core Layouts)
# --------------------------------------------------------------------------

@app.route('/')
@app.route('/index.html')
def route_home():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/password-checker')
@app.route('/password-checker.html')
def route_password_checker():
    return send_from_directory(BASE_DIR, 'password-checker.html')

@app.route('/phishing-simulator')
@app.route('/phishing-simulator.html')
def route_phishing_simulator():
    return send_from_directory(BASE_DIR, 'phishing-simulator.html')

@app.route('/mfa-demo')
@app.route('/mfa-demo.html')
def route_mfa_demo():
    return send_from_directory(BASE_DIR, 'mfa-demo.html')

@app.route('/attack-defense')
@app.route('/attack-defense.html')
def route_attack_defense():
    return send_from_directory(BASE_DIR, 'attack-defense.html')

@app.route('/soc-dashboard')
@app.route('/soc-dashboard.html')
def route_soc_dashboard():
    return send_from_directory(BASE_DIR, 'soc-dashboard.html')

@app.route('/ctf-challenges')
@app.route('/ctf-challenges.html')
def route_ctf_challenges():
    return send_from_directory(BASE_DIR, 'ctf-challenges.html')

# Static assets (css, js, images)
@app.route('/css/<path:filename>')
def route_css(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'css'), filename)

@app.route('/js/<path:filename>')
def route_js(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'js'), filename)

# --------------------------------------------------------------------------
# 2. FEATURE 3: Password Security Evaluation API (Zero-Storage Privacy)
# --------------------------------------------------------------------------

COMMON_PASSWORDS = {
    'password', 'password123', 'admin', 'admin123', '123456', '12345678',
    'qwerty', 'letmein', 'welcome', 'cyberfortress', 'iloveyou', 'secret',
    'dragon', 'football', 'monkey', 'master', 'shadow', 'trustno1'
}

@app.route('/api/check-password', methods=['POST'])
def api_check_password():
    data = request.get_json(silent=True) or {}
    pwd = data.get('password', '')

    if not pwd:
        return jsonify({'error': 'Password input required'}), 400

    length = len(pwd)
    has_upper = any(c.isupper() for c in pwd)
    has_lower = any(c.islower() for c in pwd)
    has_digit = any(c.isdigit() for c in pwd)
    has_special = any(not c.isalnum() for c in pwd)

    char_pool = 0
    if has_lower: char_pool += 26
    if has_upper: char_pool += 26
    if has_digit: char_pool += 10
    if has_special: char_pool += 32

    # Shannon Entropy in bits
    entropy = round(length * math.log2(char_pool), 1) if char_pool > 0 else 0
    is_common = pwd.lower().strip() in COMMON_PASSWORDS

    # Score calculation
    score = 0
    if length >= 8: score += 1
    if length >= 12: score += 1
    if has_upper and has_lower: score += 1
    if has_digit: score += 1
    if has_special: score += 1

    if is_common:
        score = 0
        status = 'Extremely Compromised (Common Dictionary Password)'
        level = 'danger'
        crack_time = 'Instant (Precomputed Hash Table)'
    elif score <= 2:
        status = 'Weak — Vulnerable to Brute Force'
        level = 'danger'
        crack_time = 'Seconds to Hours'
    elif score <= 4:
        status = 'Moderate — Acceptable for low-risk accounts'
        level = 'amber'
        crack_time = 'Months to Years'
    else:
        status = 'Strong — Excellent Cryptographic Resilience'
        level = 'emerald'
        crack_time = 'Centuries to Billions of Years'

    # STRICT COMPLIANCE: Do not save 'pwd' anywhere. Zero-storage.
    return jsonify({
        'length': length,
        'entropy_bits': entropy,
        'is_common': is_common,
        'has_upper': has_upper,
        'has_lower': has_lower,
        'has_digit': has_digit,
        'has_special': has_special,
        'score': score,
        'status': status,
        'level': level,
        'crack_time_estimate': crack_time
    })

# --------------------------------------------------------------------------
# 3. FEATURE 1: Phishing Awareness Quiz API
# --------------------------------------------------------------------------

@app.route('/api/phishing/submit', methods=['POST'])
def api_phishing_submit():
    data = request.get_json(silent=True) or {}
    score = data.get('score', 0)
    total = data.get('total', 4)
    details = data.get('details', '')

    conn = get_db()
    cursor = conn.cursor()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    cursor.execute('''
        INSERT INTO quiz_results (quiz_type, score, total_questions, details, completion_date)
        VALUES (?, ?, ?, ?, ?)
    ''', ('Phishing Awareness Quiz', score, total, details, now))

    # Telemetry dispatch to Mini SOC
    soc_desc = f"User completed Phishing Awareness Simulation: Scored {score}/{total}"
    cursor.execute('''
        INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', ('Phishing Training Telemetry', 'Low', soc_desc, '127.0.0.1', 'Security Awareness LMS', 'Reviewed', now))

    conn.commit()
    conn.close()

    return jsonify({
        'status': 'success',
        'message': f'Quiz results successfully logged ({score}/{total})',
        'recorded_at': now
    })

# --------------------------------------------------------------------------
# 4. FEATURE 2: Attack & Defense Simulator API
# --------------------------------------------------------------------------

@app.route('/api/attack-defense/simulate', methods=['POST'])
def api_attack_defense_simulate():
    data = request.get_json(silent=True) or {}
    scenario = data.get('scenario', 'brute_force')
    defenses = data.get('defenses', [])  # list of strings: 'rate_limit', 'mfa', 'firewall', 'email_filter'

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    logs = []
    blocked = False
    blocked_step = None
    outcome = "breached"
    explanation = ""

    if scenario == 'brute_force':
        logs.append(f"[{now}] [ATTACKER] Initiating Hydra dictionary brute-force against SSH Port 22.")
        logs.append(f"[{now}] [ATTACKER] Transmitting credentials list (rockyou.txt subset, 50 req/sec).")

        if 'firewall' in defenses:
            logs.append(f"[{now}] [DEFENDER] Stateful Firewall dropped SYN packets from untrusted source IP.")
            blocked = True
            blocked_step = 1
            explanation = "Stateful Firewall blocked unauthorized incoming connection before authentication began."
        elif 'rate_limit' in defenses:
            logs.append(f"[{now}] [DEFENDER] Fail2ban detected 3 consecutive failed SSH attempts.")
            logs.append(f"[{now}] [DEFENDER] Source IP automatically blacklisted for 3600 seconds.")
            blocked = True
            blocked_step = 2
            explanation = "Rate-Limiting (Fail2ban) severed the connection after 3 failures, preventing full dictionary traversal."
        elif 'mfa' in defenses:
            logs.append(f"[{now}] [ATTACKER] Correct primary password cracked: 'autumn2026'.")
            logs.append(f"[{now}] [DEFENDER] Multi-Factor Authentication challenge triggered. Awaiting OTP token.")
            logs.append(f"[{now}] [ATTACKER] Exploit halted: Attacker lacks access to physical 2FA hardware token.")
            blocked = True
            blocked_step = 3
            explanation = "MFA prevented system takeover even though the primary password was breached."
        else:
            logs.append(f"[{now}] [ATTACKER] Password discovered after 412 attempts: 'summer2026'.")
            logs.append(f"[{now}] [ATTACKER] Interactive root shell spawned. System fully compromised.")
            blocked = False
            blocked_step = 4
            explanation = "Without rate-limiting or MFA, dictionary attack cracked the weak password in under 2 minutes."

    elif scenario == 'phishing':
        logs.append(f"[{now}] [ATTACKER] Spoofed email crafted pretending to be 'IT Support <no-reply@company-portal.xyz>'.")
        logs.append(f"[{now}] [ATTACKER] Infiltration email sent with malicious credential harvesting link.")

        if 'email_filter' in defenses:
            logs.append(f"[{now}] [DEFENDER] Secure Email Gateway inspected SPF, DKIM, and DMARC alignments.")
            logs.append(f"[{now}] [DEFENDER] Domain spoofing detected! SPF=FAIL. Email quarantined.")
            blocked = True
            blocked_step = 2
            explanation = "Email Gateway Filter quarantined the phishing message using cryptographic domain verification (SPF/DKIM)."
        elif 'mfa' in defenses:
            logs.append(f"[{now}] [ATTACKER] Employee tricked into inputting username and password on fake portal.")
            logs.append(f"[{now}] [DEFENDER] Attacker attempted login with stolen credentials. MFA prompt issued.")
            logs.append(f"[{now}] [DEFENDER] Employee denied unauthorized push request on mobile phone.")
            blocked = True
            blocked_step = 3
            explanation = "Although the user submitted credentials to the phishing page, MFA prevented unauthorized session access."
        else:
            logs.append(f"[{now}] [ATTACKER] Stolen credentials accepted. Session cookie acquired.")
            logs.append(f"[{now}] [ATTACKER] Exfiltrating internal HR database and corporate files.")
            blocked = False
            blocked_step = 4
            explanation = "Phishing attack succeeded because no gateway filter intercepted the link and MFA was not enforced."

    elif scenario == 'unauthorized_login':
        logs.append(f"[{now}] [ATTACKER] Attempting login using leaked password from dark-web credential dump.")

        if 'mfa' in defenses:
            logs.append(f"[{now}] [DEFENDER] Primary credentials matched. Secondary TOTP verification requested.")
            logs.append(f"[{now}] [ATTACKER] Attacker failed 2FA prompt. Authentication session terminated.")
            blocked = True
            blocked_step = 3
            explanation = "MFA rendered stolen credentials useless without physical ownership of the secondary device."
        elif 'rate_limit' in defenses:
            logs.append(f"[{now}] [DEFENDER] Geolocation anomaly detected. Account temporarily locked pending admin review.")
            blocked = True
            blocked_step = 2
            explanation = "Anomaly detection and rate limiter restricted unauthorized access attempt."
        else:
            logs.append(f"[{now}] [ATTACKER] Login successful. Attacker authenticated as Administrator.")
            blocked = False
            blocked_step = 4
            explanation = "Password-only authentication allowed credential re-use from third-party breach."

    elif scenario == 'port_scan':
        logs.append(f"[{now}] [ATTACKER] Launching Nmap SYN stealth scan (nmap -sS -p 1-1024 192.168.1.100).")

        if 'firewall' in defenses:
            logs.append(f"[{now}] [DEFENDER] Edge Firewall detected port probing threshold. Incoming SYN dropped silently.")
            blocked = True
            blocked_step = 1
            explanation = "Firewall stealth mode discarded scan probes, depriving attacker of network visibility."
        else:
            logs.append(f"[{now}] [ATTACKER] Open ports mapped: 21 (FTP), 22 (SSH), 80 (HTTP), 3306 (MySQL).")
            logs.append(f"[{now}] [ATTACKER] Vulnerability discovered on outdated MySQL port service.")
            blocked = False
            blocked_step = 4
            explanation = "Unrestricted network perimeter allowed reconnaissance and service version fingerprinting."

    outcome = "blocked" if blocked else "breached"

    # Persist simulation in SQLite (PRD Table: simulation_results)
    conn = get_db()
    cursor = conn.cursor()
    selected_def_str = ", ".join(defenses) if defenses else "None"
    cursor.execute('''
        INSERT INTO simulation_results (scenario_type, selected_defense, simulation_outcome, details, completion_date)
        VALUES (?, ?, ?, ?, ?)
    ''', (scenario, selected_def_str, outcome, explanation, now))

    # Dispatch Telemetry to Mini SOC table (PRD Table: security_events)
    soc_severity = "Low" if blocked else "Critical"
    soc_status = "Reviewed" if blocked else "Open"
    soc_desc = f"Simulation: {scenario.replace('_', ' ').title()} - {outcome.upper()}. {explanation}"
    cursor.execute('''
        INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (f"Simulated {scenario.replace('_', ' ').title()}", soc_severity, soc_desc, "198.51.100.82", "Production Server", soc_status, now))

    conn.commit()
    conn.close()

    return jsonify({
        'scenario': scenario,
        'defenses': defenses,
        'blocked': blocked,
        'blocked_step': blocked_step,
        'outcome': outcome,
        'explanation': explanation,
        'logs': logs
    })

# --------------------------------------------------------------------------
# 5. FEATURE 4: Multi-Factor Authentication (MFA) Verification API
# --------------------------------------------------------------------------

@app.route('/api/mfa/verify', methods=['POST'])
def api_mfa_verify():
    data = request.get_json(silent=True) or {}
    username = data.get('username', '')
    entered_otp = data.get('otp', '').strip()
    expected_otp = data.get('expected_otp', '').strip()

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = get_db()
    cursor = conn.cursor()

    if entered_otp and entered_otp == expected_otp:
        cursor.execute('''
            INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', ('MFA Auth Success', 'Low', f"User '{username}' verified 2FA token successfully", '192.168.1.104', 'IAM Portal', 'Reviewed', now))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'MFA Token Verified Successfully. Access Granted.'})
    else:
        cursor.execute('''
            INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', ('MFA Verification Failure', 'High', f"Invalid 2FA code entered for user '{username}' (Potential credential breach)", '198.51.100.99', 'IAM Portal', 'Open', now))
        conn.commit()
        conn.close()
        return jsonify({'success': False, 'message': 'Invalid OTP code. Authentication rejected.'}), 401

# --------------------------------------------------------------------------
# 6. FEATURE 5: Mini SOC Dashboard APIs
# --------------------------------------------------------------------------

@app.route('/api/soc/stats', methods=['GET'])
def api_soc_stats():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute('SELECT COUNT(*) FROM security_events')
    total = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM security_events WHERE severity IN ('Critical', 'High')")
    critical_high = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM security_events WHERE event_status = 'Investigating'")
    investigating = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM security_events WHERE event_status = 'Reviewed'")
    reviewed = cursor.fetchone()[0]

    # Severity distribution
    cursor.execute('SELECT severity, COUNT(*) FROM security_events GROUP BY severity')
    sev_counts = {row[0]: row[1] for row in cursor.fetchall()}

    # Category distribution
    cursor.execute('SELECT event_type, COUNT(*) FROM security_events GROUP BY event_type ORDER BY COUNT(*) DESC LIMIT 6')
    cat_counts = {row[0]: row[1] for row in cursor.fetchall()}

    conn.close()
    return jsonify({
        'total': total,
        'critical_high': critical_high,
        'investigating': investigating,
        'reviewed': reviewed,
        'severity_distribution': sev_counts,
        'category_distribution': cat_counts
    })

@app.route('/api/soc/events', methods=['GET'])
def api_soc_events():
    severity = request.args.get('severity', 'ALL')
    status = request.args.get('status', 'ALL')

    conn = get_db()
    cursor = conn.cursor()

    query = 'SELECT event_id, event_type, severity, description, source_ip, target_service, event_status, timestamp FROM security_events'
    filters = []
    params = []

    if severity != 'ALL':
        filters.append('severity = ?')
        params.append(severity)
    if status != 'ALL':
        filters.append('event_status = ?')
        params.append(status)

    if filters:
        query += ' WHERE ' + ' AND '.join(filters)

    query += ' ORDER BY event_id DESC'

    cursor.execute(query, params)
    rows = cursor.fetchall()
    events = [dict(row) for row in rows]
    conn.close()

    return jsonify({'events': events})

@app.route('/api/soc/events/<int:event_id>/status', methods=['POST'])
def api_soc_update_status(event_id):
    data = request.get_json(silent=True) or {}
    new_status = data.get('status', 'Open')

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('UPDATE security_events SET event_status = ? WHERE event_id = ?', (new_status, event_id))
    conn.commit()
    conn.close()

    return jsonify({'status': 'success', 'event_id': event_id, 'new_status': new_status})

@app.route('/api/soc/mock-alert', methods=['POST'])
def api_soc_mock_alert():
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', ('Live IDS Signature Trigger', 'High', 'Snort rule matched: Outbound C2 beaconing on port 8080', '10.0.5.21', 'Core Gateway', 'Open', now))
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    return jsonify({'status': 'success', 'event_id': new_id, 'timestamp': now})

# --------------------------------------------------------------------------
# 7. FEATURE 6: CyberFortress CTF Challenges API
# --------------------------------------------------------------------------

@app.route('/api/ctf/challenges', methods=['GET'])
def api_ctf_challenges():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('SELECT challenge_id, challenge_title, category, difficulty, points, description, hint FROM ctf_challenges')
    challenges = [dict(row) for row in cursor.fetchall()]

    # Check solved challenges
    cursor.execute('SELECT DISTINCT challenge_id FROM ctf_scores')
    solved_ids = [row[0] for row in cursor.fetchall()]

    for ch in challenges:
        ch['is_solved'] = ch['challenge_id'] in solved_ids

    # Total score
    cursor.execute('SELECT SUM(score) FROM ctf_scores')
    total_score = cursor.fetchone()[0] or 0

    conn.close()
    return jsonify({
        'challenges': challenges,
        'solved_count': len(solved_ids),
        'total_score': total_score
    })

@app.route('/api/ctf/submit', methods=['POST'])
def api_ctf_submit():
    data = request.get_json(silent=True) or {}
    challenge_id = data.get('challenge_id')
    submitted_flag = data.get('flag', '').strip()
    user_name = data.get('user_name', 'Student')

    if not challenge_id or not submitted_flag:
        return jsonify({'success': False, 'message': 'Missing challenge ID or flag parameter'}), 400

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute('SELECT challenge_id, challenge_title, points, flag, explanation FROM ctf_challenges WHERE challenge_id = ?', (challenge_id,))
    challenge = cursor.fetchone()

    if not challenge:
        conn.close()
        return jsonify({'success': False, 'message': 'Challenge not found'}), 404

    correct_flag = challenge['flag'].strip()

    if submitted_flag.lower() == correct_flag.lower():
        # Check if already solved
        cursor.execute('SELECT COUNT(*) FROM ctf_scores WHERE challenge_id = ?', (challenge_id,))
        already_solved = cursor.fetchone()[0] > 0

        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        if not already_solved:
            cursor.execute('''
                INSERT INTO ctf_scores (challenge_id, user_name, score, completion_date)
                VALUES (?, ?, ?, ?)
            ''', (challenge_id, user_name, challenge['points'], now))

            # Telemetry to SOC
            cursor.execute('''
                INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', ('CTF Flag Solved', 'Low', f"User solved '{challenge['challenge_title']}' for +{challenge['points']} pts", '127.0.0.1', 'CTF Arena', 'Reviewed', now))
            conn.commit()

        # Recalculate score
        cursor.execute('SELECT SUM(score) FROM ctf_scores')
        total_score = cursor.fetchone()[0] or 0
        conn.close()

        return jsonify({
            'success': True,
            'message': 'FLAG CAPTURED! Points awarded.',
            'points_awarded': challenge['points'],
            'total_score': total_score,
            'explanation': challenge['explanation']
        })
    else:
        conn.close()
        return jsonify({
            'success': False,
            'message': 'Incorrect flag submission. Review the hint and inspect the artifact carefully.'
        })

# --------------------------------------------------------------------------
# Main Execution
# --------------------------------------------------------------------------
if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=app.config["PORT"], debug=app.config["DEBUG"])
    port = int(os.environ.get('PORT', 5000))
    print("====================================================")
    print("   CyberFortress Sentinel Server (Flask + SQLite)   ")
    print("   Role: Member 2 Backend Engine & Integrations    ")
    print("====================================================")
    print(f"Server online at: http://127.0.0.1:{port}/")
    print("Motto: Learn. Simulate. Detect. Defend.")
    app.run(host='0.0.0.0', port=port, debug=False)
