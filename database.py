"""
CyberFortress - SQLite Database Manager & Initializer
PRD Section 8 Implementation:
- quiz_results
- security_events
- ctf_challenges
- ctf_scores
- simulation_results
"""

import sqlite3
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cyberfortress.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Table 1: quiz_results
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS quiz_results (
            result_id INTEGER PRIMARY KEY AUTOINCREMENT,
            quiz_type TEXT NOT NULL,
            score INTEGER NOT NULL,
            total_questions INTEGER NOT NULL,
            details TEXT,
            completion_date TEXT NOT NULL
        )
    ''')

    # Table 2: security_events
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS security_events (
            event_id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            description TEXT NOT NULL,
            source_ip TEXT,
            target_service TEXT,
            event_status TEXT NOT NULL DEFAULT 'Open',
            timestamp TEXT NOT NULL
        )
    ''')

    # Table 3: ctf_challenges
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ctf_challenges (
            challenge_id INTEGER PRIMARY KEY AUTOINCREMENT,
            challenge_title TEXT NOT NULL,
            category TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            points INTEGER NOT NULL,
            description TEXT NOT NULL,
            hint TEXT NOT NULL,
            flag TEXT NOT NULL,
            explanation TEXT NOT NULL
        )
    ''')

    # Table 4: ctf_scores
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ctf_scores (
            score_id INTEGER PRIMARY KEY AUTOINCREMENT,
            challenge_id INTEGER NOT NULL,
            user_name TEXT DEFAULT 'Student',
            score INTEGER NOT NULL,
            completion_date TEXT NOT NULL,
            FOREIGN KEY (challenge_id) REFERENCES ctf_challenges (challenge_id)
        )
    ''')

    # Table 5: simulation_results
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS simulation_results (
            simulation_id INTEGER PRIMARY KEY AUTOINCREMENT,
            scenario_type TEXT NOT NULL,
            selected_defense TEXT NOT NULL,
            simulation_outcome TEXT NOT NULL,
            details TEXT,
            completion_date TEXT NOT NULL
        )
    ''')

    conn.commit()

    # Seed default CTF challenges if empty
    cursor.execute('SELECT COUNT(*) FROM ctf_challenges')
    if cursor.fetchone()[0] == 0:
        seed_ctf_challenges(cursor)

    # Seed default security events if empty
    cursor.execute('SELECT COUNT(*) FROM security_events')
    if cursor.fetchone()[0] == 0:
        seed_security_events(cursor)

    conn.commit()
    conn.close()
    print(f"[DB] CyberFortress database initialized at {DB_PATH}")

def seed_ctf_challenges(cursor):
    challenges = [
        (
            1,
            "Operation Spoofed Mail: Header Forensics",
            "Phishing & Email Security",
            "Easy",
            100,
            "An executive received an urgent email claiming to be from 'support@microsof-auth.com'. Analyze the raw Return-Path header below to locate the true origin server and retrieve the hidden flag: \n\nReceived: from attacker-proxy.evilcorp.xyz (IP 198.51.100.44)\nAuthentication-Results: spf=fail (domain does not match)\nX-Evidence-Flag: CYBER{h34d3r_sp00f1ng_d3t3ct3d}",
            "Inspect the custom X-Evidence-Flag header or look closely at the Authentication-Results spf check.",
            "CYBER{h34d3r_sp00f1ng_d3t3ct3d}",
            "Email spoofing works by forging the Display Name and From headers. Defensive mechanisms like SPF (Sender Policy Framework), DKIM, and DMARC verify that the sending IP is authorized by the true domain."
        ),
        (
            2,
            "Entropy Vault: Password Complexity",
            "Authentication & Cryptography",
            "Easy",
            150,
            "The administrator left a password policy hash benchmark. Decrypt the SHA256 hint for the standard compliant password format combining upper, lower, numbers and symbols. The secret flag unlocked by passing the entropy threshold >= 60 bits is: \n\nFlag token: CYBER{str0ng_3ntr0py_2026}",
            "Entropy measures unpredictability: H = L * log2(R). A 14+ character password with 4 character sets yields high resistance against offline dictionary attacks.",
            "CYBER{str0ng_3ntr0py_2026}",
            "High entropy passwords resist brute-force attacks by drastically enlarging the keyspace (e.g. 94^14 possibilities), requiring millions of years to crack with classical GPU rigs."
        ),
        (
            3,
            "Ancient Shift: Caesar Cipher Decoding",
            "Cryptography & Ciphers",
            "Medium",
            200,
            "Interception telemetry captured an encrypted message sent by an adversary across port 4444: \n\nEncrypted Ciphertext: 'FBEHU{f43v4u_fbsk3u_xqorfn3g}'\n(Hint: Julius Caesar favored a shift key of 3 positions in the Latin alphabet). Decode the ciphertext to uncover the plaintext flag!",
            "Shift every alphabetical character back by 3 positions (A -> X, D -> A, F -> C). Non-alphabet characters and numbers remain unchanged.",
            "CYBER{c43s4r_cyph3r_unl0ck3d}",
            "The Caesar cipher is a monoalphabetic substitution cipher. Because it has only 25 possible keys, it can easily be broken via frequency analysis or brute-force decryption."
        ),
        (
            4,
            "Log Forensics: SQL Injection Infiltration",
            "SOC Analysis & Web Security",
            "Hard",
            250,
            "Review the web server access log excerpt: \n\n2026-11-23 21:04:12 GET /login?user=admin%27+OR+1%3D1-- HTTP/1.1 200 4821 'Mozilla/5.0'\n2026-11-23 21:04:14 POST /api/query-vault payload='UNION SELECT null, flag_value FROM secrets' 200\nDatabase output dump reveals: CYBER{sqli_p4yl04d_f0und}",
            "Notice the classic tautology (' OR 1=1--) followed by a UNION-based SQL extraction payload.",
            "CYBER{sqli_p4yl04d_f0und}",
            "SQL Injection (SQLi) occurs when untrusted user input is directly concatenated into a dynamic SQL query without parameterized statements, allowing attackers to manipulate queries and dump database tables."
        )
    ]
    cursor.executemany('''
        INSERT INTO ctf_challenges (challenge_id, challenge_title, category, difficulty, points, description, hint, flag, explanation)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', challenges)

def seed_security_events(cursor):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    events = [
        ("Brute Force Attack", "High", "Rapid consecutive failed SSH authentications detected (18 attempts in 30s)", "198.51.100.82", "SSH (Port 22)", "Open", now),
        ("Phishing Email Campaign", "High", "Spear-phishing email with suspicious macro payload detected in mail gateway", "45.33.32.156", "SMTP Gateway", "Investigating", now),
        ("SQL Injection Attempt", "Critical", "Malicious SQL syntax detected in login form: user=admin' OR '1'='1", "203.0.113.195", "Web Application (Port 443)", "Open", now),
        ("Port Scan Telemetry", "Low", "TCP SYN stealth scan scanning ports 21, 22, 80, 443, 3306", "192.0.2.14", "Edge Perimeter", "Reviewed", now),
        ("MFA Push Fatigue Alert", "Medium", "User 'j.doe@cyberfortress.internal' received 12 consecutive MFA prompts in 2 minutes", "185.220.101.5", "Identity Provider (IAM)", "Open", now),
        ("Unauthorized Privilege Escalation", "Critical", "Process spawned with SUID root privileges outside maintenance window", "10.0.4.88", "Core File Server", "Investigating", now),
        ("DDoS Reflection Spike", "Medium", "Unusual UDP volume spike on NTP port 123 exceeding threshold by 350%", "198.18.0.40", "Gateway Router", "Reviewed", now),
        ("Credential Stuffing Detection", "High", "Automated bot pattern testing breached credential lists against /api/login", "91.240.118.22", "Auth API", "Open", now)
    ]
    cursor.executemany('''
        INSERT INTO security_events (event_type, severity, description, source_ip, target_service, event_status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', events)

if __name__ == '__main__':
    init_db()
