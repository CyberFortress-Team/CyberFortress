import argparse
import hashlib
import os
import sqlite3
from flask import current_app, g
from config import Config


def hash_flag(plain_flag: str) -> str:
    return hashlib.sha256(plain_flag.strip().encode('utf-8')).hexdigest()


def _configure_connection(conn: sqlite3.Connection, enable_wal: bool = False) -> None:
    """Apply SQLite busy timeout, foreign keys, and optional WAL mode."""
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA busy_timeout = 5000;')
    conn.execute('PRAGMA foreign_keys = ON;')
    if enable_wal:
        try:
            conn.execute('PRAGMA journal_mode = WAL;')
        except sqlite3.OperationalError as exc:
            err_msg = str(exc).lower()
            if 'readonly' not in err_msg and 'unable to open' not in err_msg:
                raise


def get_db():
    if 'db' not in g:
        db_path = current_app.config['DATABASE_PATH']
        g.db = sqlite3.connect(db_path, timeout=5.0)
        _configure_connection(g.db)
    return g.db


def close_db(e=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()


def init_db_path(db_path: str) -> dict:
    """Initialize SQLite schema and baseline seed data at the given db_path."""
    schema_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'schema.sql')

    conn = sqlite3.connect(db_path, timeout=5.0)
    _configure_connection(conn, enable_wal=True)

    with open(schema_path, 'r', encoding='utf-8') as f:
        conn.executescript(f.read())

    # Seed 9 diverse SOC security events (Open / Investigating / Reviewed)
    event_count = conn.execute('SELECT COUNT(*) FROM security_events').fetchone()[0]
    if event_count == 0:
        seed_events = [
            ('Brute Force Login Attempt', 'High', '47 failed SSH login attempts detected from 185.220.101.42 on auth-gateway-01.', 'Open'),
            ('SQL Injection Payload Blocked', 'Critical', 'UNION SELECT payload intercepted on /api/login parameter from 91.240.118.172.', 'Investigating'),
            ('Suspicious PowerShell Execution', 'High', 'Encoded Base64 PowerShell command spawned by winword.exe on workstation-fin-04.', 'Open'),
            ('Port Scan Detected', 'Medium', 'Sequential TCP SYN scan across ports 21-443 detected on perimeter-fw-01.', 'Reviewed'),
            ('Malicious Phishing Link Clicked', 'High', 'Outbound HTTP GET to known credential-harvesting domain from workstation-hr-02.', 'Investigating'),
            ('Anomalous Outbound DNS Traffic', 'Critical', 'High-frequency TXT record queries indicating potential DNS tunneling on db-replica-02.', 'Open'),
            ('Expired TLS Certificate Warning', 'Low', 'Internal TLS certificate on internal-wiki expires in 7 days.', 'Reviewed'),
            ('Privilege Escalation Alert', 'Critical', 'Unauthorized sudoers file modification detected via auditd on linux-app-03.', 'Investigating'),
            ('Unusual Admin Login Hours', 'Medium', 'Domain admin authentication recorded at 03:14 UTC on ad-controller-01.', 'Open')
        ]
        conn.executemany(
            '''INSERT INTO security_events (event_type, severity, description, event_status)
               VALUES (?, ?, ?, ?)''',
            seed_events
        )

    # Seed 4 baseline CTF challenges with SHA-256 flag hashes (zero plaintext)
    ctf_count = conn.execute('SELECT COUNT(*) FROM ctf_challenges').fetchone()[0]
    if ctf_count == 0:
        seed_challenges = [
            (
                'Phishing Header Analysis',
                'Inspect the SPF, DKIM, and Return-Path headers to identify the spoofed sender domain.',
                'Easy',
                100,
                hash_flag('FLAG{sp00f3d_r3turn_p4th}'),
                'Compare the From header against the Return-Path and Received-SPF headers.'
            ),
            (
                'Weak Hash Inspection',
                'Crack the leaked unsalted MD5 hash found in an exposed backup configuration: 5f4dcc3b5aa765d61d8327deb882cf99',
                'Easy',
                150,
                hash_flag('FLAG{password}'),
                'This is one of the most common default passwords in history.'
            ),
            (
                'Caesar Cipher Intercept',
                'Decrypt the intercepted C2 beacon message shifted by ROT-13: SYNT{ebg13_vf_abg_rapelcgvba}',
                'Medium',
                200,
                hash_flag('FLAG{rot13_is_not_encryption}'),
                'Shift each letter backward by 13 positions in the alphabet.'
            ),
            (
                'SOC Anomaly Hunting',
                'Identify the external C2 IP address exfiltrating data over port 4444 in the SIEM logs.',
                'Hard',
                300,
                hash_flag('FLAG{185.220.101.42_c2_detected}'),
                'Filter firewall logs for high outbound byte counts on non-standard ports.'
            )
        ]
        conn.executemany(
            '''INSERT INTO ctf_challenges (challenge_title, description, difficulty, points, flag_hash, hint)
               VALUES (?, ?, ?, ?, ?, ?)''',
            seed_challenges
        )

    conn.commit()
    journal_mode = conn.execute('PRAGMA journal_mode;').fetchone()[0]
    events_total = conn.execute('SELECT COUNT(*) FROM security_events').fetchone()[0]
    ctf_total = conn.execute('SELECT COUNT(*) FROM ctf_challenges').fetchone()[0]
    conn.close()
    return {
        'db_path': db_path,
        'journal_mode': journal_mode,
        'security_events': events_total,
        'ctf_challenges': ctf_total
    }


def init_db(app):
    return init_db_path(app.config['DATABASE_PATH'])


def reset_db(db_path: str = None) -> dict:
    """Delete an existing SQLite database (and WAL/SHM files) and re-initialize cleanly."""
    target_path = db_path or Config.DATABASE_PATH
    for suffix in ('', '-wal', '-shm'):
        candidate = f'{target_path}{suffix}'
        if os.path.exists(candidate):
            os.remove(candidate)
    return init_db_path(target_path)


def log_security_event(event_type: str, severity: str, description: str, event_status: str = 'Open') -> int:
    """Helper to log a security event into the SQLite security_events table."""
    db = get_db()
    cursor = db.execute(
        '''INSERT INTO security_events (event_type, severity, description, event_status)
           VALUES (?, ?, ?, ?)''',
        (event_type, severity, description, event_status)
    )
    db.commit()
    return cursor.lastrowid


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='CyberFortress SQLite database management CLI.')
    parser.add_argument('--reset', action='store_true', help='Delete and re-initialize the SQLite database.')
    parser.add_argument('--db', default=None, help='Optional database path override.')
    args = parser.parse_args()

    if args.reset:
        summary = reset_db(args.db)
        print(
            f"[DB RESET] Initialized {summary['db_path']} | "
            f"journal_mode={summary['journal_mode']} | "
            f"security_events={summary['security_events']} | "
            f"ctf_challenges={summary['ctf_challenges']}"
        )
    else:
        parser.print_help()
