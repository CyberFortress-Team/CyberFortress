import argparse
from datetime import datetime, timezone
import hashlib
import os
import sqlite3
from flask import current_app, g
from config import Config

CORE_TABLES = (
    'quiz_results',
    'security_events',
    'ctf_challenges',
    'ctf_scores',
    'simulation_results'
)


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


def get_db_diagnostics(conn: sqlite3.Connection, include_integrity: bool = False) -> dict:
    """Inspect SQLite journal_mode, table row counts, and optional PRAGMA integrity_check."""
    journal_mode = conn.execute('PRAGMA journal_mode;').fetchone()[0]
    table_counts = {}
    for table in CORE_TABLES:
        table_counts[table] = conn.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]

    info = {
        'journal_mode': journal_mode,
        'table_counts': table_counts
    }
    if include_integrity:
        rows = conn.execute('PRAGMA integrity_check;').fetchall()
        integrity_results = [row[0] for row in rows]
        info['integrity'] = integrity_results[0] if len(integrity_results) == 1 else '; '.join(integrity_results)
    return info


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
    diag = get_db_diagnostics(conn)
    conn.close()
    return {
        'db_path': db_path,
        'journal_mode': diag['journal_mode'],
        'security_events': diag['table_counts']['security_events'],
        'ctf_challenges': diag['table_counts']['ctf_challenges'],
        'table_counts': diag['table_counts']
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


def check_db(db_path: str = None) -> dict:
    """Run PRAGMA integrity_check and return table row counts for the SQLite database."""
    target_path = db_path or Config.DATABASE_PATH
    conn = sqlite3.connect(target_path, timeout=5.0)
    try:
        _configure_connection(conn)
        diag = get_db_diagnostics(conn, include_integrity=True)
        return {'db_path': target_path, **diag}
    finally:
        conn.close()


def backup_db(db_path: str = None, backup_dir: str = None) -> dict:
    """Create a consistent online SQLite backup in backups/ using sqlite3.Connection.backup()."""
    src_path = db_path or Config.DATABASE_PATH
    target_dir = backup_dir or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backups')
    os.makedirs(target_dir, exist_ok=True)

    stamp = datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S_%f')
    dest_path = os.path.join(target_dir, f'cyberfortress_backup_{stamp}.db')

    src_conn = sqlite3.connect(src_path, timeout=5.0)
    dest_conn = sqlite3.connect(dest_path)
    try:
        src_conn.backup(dest_conn)
    finally:
        dest_conn.close()
        src_conn.close()

    return {
        'source_path': src_path,
        'backup_path': dest_path,
        'size_bytes': os.path.getsize(dest_path)
    }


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
    parser.add_argument('--check', action='store_true', help='Run PRAGMA integrity_check and display table row counts.')
    parser.add_argument('--backup', action='store_true', help='Create an online SQLite backup inside backups/.')
    parser.add_argument('--db', default=None, help='Optional database path override.')
    parser.add_argument('--backup-dir', default=None, help='Optional backup directory override.')
    args = parser.parse_args()

    if args.reset:
        summary = reset_db(args.db)
        print(
            f"[DB RESET] Initialized {summary['db_path']} | "
            f"journal_mode={summary['journal_mode']} | "
            f"security_events={summary['security_events']} | "
            f"ctf_challenges={summary['ctf_challenges']}"
        )
    elif args.check:
        summary = check_db(args.db)
        counts_str = ', '.join(f'{k}={v}' for k, v in summary['table_counts'].items())
        print(
            f"[DB CHECK] {summary['db_path']} | "
            f"integrity={summary['integrity']} | "
            f"journal_mode={summary['journal_mode']} | "
            f"{counts_str}"
        )
        if str(summary['integrity']).lower() != 'ok':
            raise SystemExit(1)
    elif args.backup:
        summary = backup_db(args.db, args.backup_dir)
        print(
            f"[DB BACKUP] Created {summary['backup_path']} "
            f"from {summary['source_path']} ({summary['size_bytes']} bytes)"
        )
    else:
        parser.print_help()
