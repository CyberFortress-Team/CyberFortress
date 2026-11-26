from flask import Blueprint, jsonify, request
from db import get_db, log_security_event

simulation_bp = Blueprint('simulation', __name__, url_prefix='/api/simulation')

# Predefined attack scenarios according to PRD Section 3 (Feature 2)
SCENARIOS = {
    'phishing_incident': {
        'id': 'phishing_incident',
        'title': 'Phishing Incident',
        'category': 'Social Engineering',
        'severity': 'High',
        'target': 'Corporate Finance Department (user@organization.corp)',
        'description': 'An external adversary launches a targeted spear-phishing campaign using a spoofed executive identity and deceptive domain to harvest corporate credentials.',
        'attacker_activities': [
            'Adversary registers look-alike typo-squatted domain (service-paypal-verification.com)',
            'Crafts high-urgency email claiming pending financial account suspension',
            'Embeds credential harvesting URL pointing to 198.51.100.12',
            'Attempts to harvest employee Active Directory and bank credentials'
        ],
        'defenses': [
            {
                'id': 'email_filtering',
                'title': 'Advanced SPF/DKIM/DMARC Email Filtering',
                'description': 'Inspects incoming email headers, validates cryptographic signatures, and rejects spoofed sender domains before delivery.',
                'effective': True,
                'explanation': 'DMARC policy rejected the message at the mail transfer agent (MTA) level because DKIM signature failed and SPF record did not authorize the originating server.'
            },
            {
                'id': 'user_awareness',
                'title': 'Security Awareness Training & Phishing Report Plugin',
                'description': 'Trained users detect urgency indicators and report suspicious emails to the SOC via a one-click button.',
                'effective': True,
                'explanation': 'User spotted the artificial 2-hour deadline and mismatched hover URL, reporting the payload to SOC analysts who quarantined it across the tenant.'
            },
            {
                'id': 'mfa',
                'title': 'Mandatory Multi-Factor Authentication (MFA)',
                'description': 'Requires a hardware token or TOTP code in addition to password credentials.',
                'effective': True,
                'explanation': 'Although the victim unwittingly entered their password into the harvesting portal, the attacker was completely blocked when prompted for the 6-digit TOTP token.'
            },
            {
                'id': 'none',
                'title': 'No Defense / Ignore Alert',
                'description': 'No security filtering, user education, or MFA protections are enabled.',
                'effective': False,
                'explanation': 'Without defensive controls, the victim entered valid credentials into the fake portal. Adversary obtained administrative access within 3 minutes.'
            }
        ]
    },
    'weak_password': {
        'id': 'weak_password',
        'title': 'Weak Password Attack (Brute Force / Dictionary)',
        'category': 'Credential Access',
        'severity': 'High',
        'target': 'Perimeter SSH / Web Authentication Gateway (auth-gateway-01)',
        'description': 'An attacker automates rapid credential guessing against known usernames using dictionary wordlists (RockYou) and common permutation rules.',
        'attacker_activities': [
            'Adversary runs automated dictionary attack (Hydra/Medusa) against port 22 & /api/login',
            'Executes 320 login attempts per second with predictable passwords (password123, admin2024)',
            'Attempts credential stuffing using leaked dark-web credentials',
            'Aims to establish interactive shell on corporate edge server'
        ],
        'defenses': [
            {
                'id': 'account_lockout',
                'title': 'Account Lockout & Rate Limiting Policy',
                'description': 'Automatically locks user accounts and throttles IP addresses after 5 consecutive failed authentications.',
                'effective': True,
                'explanation': 'Rate limiter dropped connection requests exceeding 5 attempts/minute. The target IP was temporarily banned on the perimeter firewall.'
            },
            {
                'id': 'strong_password_policy',
                'title': 'Enforce Complex Passphrase Policy',
                'description': 'Mandates 16+ character passphrases, disallowing common dictionary terms and personal permutations.',
                'effective': True,
                'explanation': 'Dictionary wordlists failed against high-entropy 18-character passphrases (>82 bits entropy), exhausting the adversary computational window.'
            },
            {
                'id': 'mfa',
                'title': 'Multi-Factor Authentication (MFA)',
                'description': 'Enforces secondary time-based verification challenge for all authentication attempts.',
                'effective': True,
                'explanation': 'Even if a dictionary attack correctly guessed a weak password, the system prompted for the second factor, terminating unauthorized access.'
            },
            {
                'id': 'none',
                'title': 'No Defense / Unrestricted Login Attempts',
                'description': 'Allows unlimited consecutive attempts with no rate-limiting or lockout safeguards.',
                'effective': False,
                'explanation': 'Attacker cracked the default password "Summer2026!" on attempt #421, achieving root shell access.'
            }
        ]
    },
    'unauthorized_login': {
        'id': 'unauthorized_login',
        'title': 'Unauthorized Login Attempt',
        'category': 'Anomalous Access',
        'severity': 'Critical',
        'target': 'Internal Cloud Infrastructure & Customer Database',
        'description': 'An adversary attempts to authenticate from an unfamiliar geographic region during off-hours using compromised single-sign-on credentials.',
        'attacker_activities': [
            'Adversary routes connection through high-risk Tor exit node / proxy IP (185.220.101.42)',
            'Submits valid administrator credentials at 03:14 AM UTC',
            'Attempts to bypass perimeter controls to access production customer records',
            'Prepares automated data exfiltration script'
        ],
        'defenses': [
            {
                'id': 'ip_blocking',
                'title': 'Threat Intelligence IP Geo-Blocking & Reputation Filtering',
                'description': 'Cross-references inbound connections against real-time threat intelligence feeds and drops traffic from known Tor exit nodes and suspicious ASNs.',
                'effective': True,
                'explanation': 'Perimeter firewall matched the source IP against known malicious proxy databases and instantly dropped the TCP handshake.'
            },
            {
                'id': 'adaptive_mfa',
                'title': 'Adaptive Context-Aware MFA Challenge',
                'description': 'Evaluates device fingerprint, IP geolocation, and time of day, demanding step-up biometric or Push verification for risky logins.',
                'effective': True,
                'explanation': 'Because the login originated from an anomalous ASN, an out-of-band push notification was dispatched to the legitimate employee, who tapped "Deny".'
            },
            {
                'id': 'soc_monitoring',
                'title': 'SIEM Anomaly Detection & SOC Incident Response',
                'description': 'Automated behavioral anomaly alerts alert SOC triage analysts within 60 seconds.',
                'effective': True,
                'explanation': 'SOC telemetry flagged impossible travel time (login from London 1 hour after NYC login). Analyst invalidated the session token and revoked credentials.'
            },
            {
                'id': 'none',
                'title': 'No Defense / Implicit Trust',
                'description': 'No behavioral baseline monitoring or geo-fencing controls configured.',
                'effective': False,
                'explanation': 'Adversary logged in completely unnoticed and exfiltrated 45,000 sensitive records before morning shift arrived.'
            }
        ]
    },
    'network_intrusion': {
        'id': 'network_intrusion',
        'title': 'Basic Network Intrusion Scenario',
        'category': 'Perimeter Exploitation',
        'severity': 'Critical',
        'target': 'Demilitarized Zone (DMZ) Application Cluster (10.0.4.15)',
        'description': 'An external attacker performs port scanning, service enumeration, and attempts remote code execution through an unpatched vulnerable network daemon.',
        'attacker_activities': [
            'Sequential TCP SYN scan across perimeter ports 21-8080 to map running services',
            'Discovers exposed legacy debug port 8080 running outdated HTTP service',
            'Injects crafted remote command execution (RCE) payload',
            'Attempts to establish reverse TCP connection to external Command & Control (C2) server'
        ],
        'defenses': [
            {
                'id': 'firewall_rules',
                'title': 'Strict Ingress Firewall Rules & Port Hardening',
                'description': 'Closes non-essential external ports, permitting only encrypted HTTPS (443) traffic through reverse proxy.',
                'effective': True,
                'explanation': 'Inbound packets on port 8080 were dropped at the perimeter router. Port scan returned "Filtered/Stealth", denying attacker visibility.'
            },
            {
                'id': 'ips_ids',
                'title': 'Intrusion Prevention System (IPS/IDS) Signature Filter',
                'description': 'Deep packet inspection analyzes payload signatures and terminates suspicious connections in real-time.',
                'effective': True,
                'explanation': 'Next-Gen IPS identified the malicious exploit signature in the HTTP header and reset the connection before payload execution.'
            },
            {
                'id': 'network_segmentation',
                'title': 'Micro-Segmentation & Zero-Trust DMZ Quarantine',
                'description': 'Isolates perimeter servers into quarantined VLANs, preventing lateral pivot into core database subnets.',
                'effective': True,
                'explanation': 'Even though the DMZ node processed the probe, strict outbound egress filtering prevented reverse shell callback to the C2 server.'
            },
            {
                'id': 'none',
                'title': 'No Defense / Flat Unsegmented Network',
                'description': 'All ports exposed externally with flat unrestricted routing between DMZ and database.',
                'effective': False,
                'explanation': 'Payload executed successfully. Attacker spawned a root reverse shell and established persistent backdoor connection.'
            }
        ]
    }
}

@simulation_bp.route('/scenarios', methods=['GET'])
def get_scenarios():
    """Returns all predefined attack scenarios and their available defensive controls."""
    return jsonify({
        'status': 'success',
        'scenarios': list(SCENARIOS.values())
    }), 200

@simulation_bp.route('/run', methods=['POST'])
def run_simulation():
    """
    Executes a step-by-step Attack & Defense simulation.
    Evaluates defensive controls, records outcome to SQLite,
    and automatically emits a security event to the SOC dashboard.
    """
    data = request.get_json(silent=True) or {}
    scenario_id = data.get('scenario_id') or data.get('scenario_type')
    defense_id = data.get('defense_id') or data.get('selected_defense')

    if not scenario_id:
        return jsonify({'status': 'error', 'message': 'Missing scenario_id'}), 400

    scenario = SCENARIOS.get(scenario_id)
    if not scenario:
        return jsonify({
            'status': 'error',
            'message': f'Unknown scenario: {scenario_id}. Choose from: {", ".join(SCENARIOS.keys())}'
        }), 404

    # Locate chosen defense (default to 'none' if not specified)
    defense_id = defense_id or 'none'
    chosen_defense = next((d for d in scenario['defenses'] if d['id'] == defense_id), None)
    
    if not chosen_defense:
        # Fallback to none if defense_id is invalid
        chosen_defense = scenario['defenses'][-1]
        defense_id = chosen_defense['id']

    is_mitigated = chosen_defense['effective']
    outcome_str = 'Mitigated' if is_mitigated else 'Compromised'

    # Build step-by-step progression stages
    stages = [
        {
            'stage': 1,
            'title': 'Reconnaissance & Initial Infiltration',
            'attacker_action': scenario['attacker_activities'][0],
            'defender_status': 'Passive monitoring listening on perimeter interfaces.'
        },
        {
            'stage': 2,
            'title': 'Weaponization & Delivery Attempt',
            'attacker_action': scenario['attacker_activities'][1],
            'defender_status': f'Evaluating incoming traffic with security control: {chosen_defense["title"]}.'
        },
        {
            'stage': 3,
            'title': 'Detection & Telemetry Analysis',
            'attacker_action': scenario['attacker_activities'][2],
            'defender_status': 'Security sensor triggered. Packet inspection and behavioral anomaly logged.'
        },
        {
            'stage': 4,
            'title': 'Defensive Countermeasure Execution',
            'attacker_action': scenario['attacker_activities'][3],
            'defender_status': chosen_defense['description']
        },
        {
            'stage': 5,
            'title': 'Final Engagement Outcome',
            'attacker_action': 'Attack aborted/blocked.' if is_mitigated else 'Adversary objective accomplished.',
            'defender_status': chosen_defense['explanation']
        }
    ]

    # Database Persistence: Record to simulation_results table
    db = get_db()
    cursor = db.execute(
        '''INSERT INTO simulation_results (scenario_type, selected_defense, simulation_outcome)
           VALUES (?, ?, ?)''',
        (scenario['title'], chosen_defense['title'], outcome_str)
    )
    db.commit()
    simulation_id = cursor.lastrowid

    # Cross-Feature Integration: Automatically emit to security_events table for SOC Dashboard
    soc_event_type = f"Simulation: {scenario['title']}"
    # Automatic High-Severity Logging (PRD Section 3.2 & Section 8):
    # Unmitigated attacks escalate to 'Critical' to trigger urgent SOC investigation;
    # Mitigated attacks record the scenario's inherent high threat severity ('High' or 'Critical').
    soc_severity = 'Critical' if not is_mitigated else scenario.get('severity', 'High')
    soc_status = 'Reviewed' if is_mitigated else 'Open'
    soc_description = (
        f"[Simulator Run #{simulation_id}] Control '{chosen_defense['title']}' applied against {scenario['title']}. "
        f"Result: {outcome_str}. {chosen_defense['explanation']}"
    )
    event_id = log_security_event(soc_event_type, soc_severity, soc_description, soc_status)

    xp_awarded = 20 if is_mitigated else 5

    return jsonify({
        'status': 'success',
        'simulation_id': simulation_id,
        'scenario': {
            'id': scenario['id'],
            'title': scenario['title'],
            'category': scenario['category'],
            'target': scenario['target']
        },
        'defense': chosen_defense,
        'outcome': outcome_str,
        'is_mitigated': is_mitigated,
        'explanation': chosen_defense['explanation'],
        'stages': stages,
        'xp_awarded': xp_awarded,
        'event_id': event_id,
        'soc_event_logged': {
            'event_id': event_id,
            'event_type': soc_event_type,
            'severity': soc_severity,
            'event_status': soc_status
        }
    }), 200

@simulation_bp.route('/history', methods=['GET'])
def get_simulation_history():
    """Fetches past simulation executions from SQLite simulation_results."""
    limit = request.args.get('limit', default=10, type=int)
    db = get_db()
    rows = db.execute(
        '''SELECT simulation_id, scenario_type, selected_defense, simulation_outcome, completion_date
           FROM simulation_results
           ORDER BY simulation_id DESC
           LIMIT ?''',
        (min(limit, 100),)
    ).fetchall()

    history = [dict(row) for row in rows]
    return jsonify({
        'status': 'success',
        'count': len(history),
        'history': history
    }), 200
