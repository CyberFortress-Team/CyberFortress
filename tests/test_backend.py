import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import time
import unittest
import uuid

from app import create_app
from config import Config
from db import backup_db, check_db, get_db, reset_db
from routes.mfa import MFA_SESSIONS, MFA_SESSION_TTL_SECONDS, clean_expired_sessions
from routes.rate_limit import auth_rate_limiter

class BackendTestCase(unittest.TestCase):
    def setUp(self):
        auth_rate_limiter.reset()
        # Create a temporary SQLite database and audit log for test isolation
        self.db_fd, self.db_path = tempfile.mkstemp()
        self.log_fd, self.audit_log_path = tempfile.mkstemp(suffix='.log')
        os.close(self.log_fd)

        class TestConfig(Config):
            TESTING = True
            DATABASE_PATH = self.db_path
            SECURITY_AUDIT_LOG_PATH = self.audit_log_path
            DEBUG = False

        self.app = create_app(TestConfig)
        self.client = self.app.test_client()

    def tearDown(self):
        logger = self.app.extensions.get('security_audit_logger')
        if logger:
            for handler in list(logger.handlers):
                handler.close()
                logger.removeHandler(handler)
        os.close(self.db_fd)
        for suffix in ('', '-wal', '-shm'):
            try:
                os.unlink(self.db_path + suffix)
            except OSError:
                pass
        try:
            os.unlink(self.audit_log_path)
        except OSError:
            pass

    # ---------------------------------------------------------
    # 1. Health Check Endpoint
    # ---------------------------------------------------------
    def test_health_endpoint(self):
        res = self.client.get('/api/health')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'online')
        self.assertEqual(data.get('service'), 'CyberFortress Sentinel')
        self.assertGreaterEqual(data.get('uptime_seconds', -1), 0.0)
        self.assertEqual(data['database']['journal_mode'].lower(), 'wal')
        self.assertEqual(data['database']['table_counts']['security_events'], 9)
        self.assertEqual(data['database']['table_counts']['ctf_challenges'], 4)
        # Security & observability headers
        self.assertEqual(res.headers.get('X-Content-Type-Options'), 'nosniff')
        self.assertEqual(res.headers.get('X-Frame-Options'), 'DENY')
        self.assertEqual(res.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin')
        self.assertEqual(res.headers.get('Permissions-Policy'), 'geolocation=(), microphone=(), camera=()')
        self.assertIn('X-Response-Time-Ms', res.headers)
        self.assertGreaterEqual(float(res.headers['X-Response-Time-Ms']), 0.0)
        self.assertIn('X-Request-ID', res.headers)
        self.assertEqual(uuid.UUID(res.headers['X-Request-ID']).version, 4)

    # ---------------------------------------------------------
    # 2. Attack & Defense Simulator (Feature 2)
    # ---------------------------------------------------------
    def test_simulation_scenarios_list(self):
        res = self.client.get('/api/simulation/scenarios')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'success')
        scenario_ids = [s['id'] for s in data['scenarios']]
        self.assertIn('phishing_incident', scenario_ids)
        self.assertIn('weak_password', scenario_ids)
        self.assertIn('unauthorized_login', scenario_ids)
        self.assertIn('network_intrusion', scenario_ids)

    def test_simulation_run_mitigated(self):
        payload = {
            'scenario_id': 'weak_password',
            'defense_id': 'account_lockout'
        }
        res = self.client.post('/api/simulation/run', json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('outcome'), 'Mitigated')
        self.assertTrue(data.get('is_mitigated'))
        self.assertEqual(len(data.get('stages')), 5)
        self.assertIn('soc_event_logged', data)
        self.assertEqual(data.get('event_id'), data['soc_event_logged']['event_id'])
        self.assertEqual(data['soc_event_logged']['event_status'], 'Reviewed')

    def test_simulation_run_compromised(self):
        payload = {
            'scenario_id': 'network_intrusion',
            'defense_id': 'none'
        }
        res = self.client.post('/api/simulation/run', json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('outcome'), 'Compromised')
        self.assertFalse(data.get('is_mitigated'))
        self.assertEqual(data['soc_event_logged']['event_status'], 'Open')

    def test_simulation_run_invalid_scenario(self):
        res = self.client.post('/api/simulation/run', json={'scenario_id': 'zero_day_worm'})
        self.assertEqual(res.status_code, 404)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'error')

    def test_simulation_history(self):
        # Run two simulations
        self.client.post('/api/simulation/run', json={'scenario_id': 'phishing_incident', 'defense_id': 'mfa'})
        self.client.post('/api/simulation/run', json={'scenario_id': 'unauthorized_login', 'defense_id': 'none'})

        res = self.client.get('/api/simulation/history')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertGreaterEqual(data.get('count'), 2)
        self.assertEqual(data['history'][0]['scenario_type'], 'Unauthorized Login Attempt')

    # ---------------------------------------------------------
    # 3. MFA Demonstration (Feature 4)
    # ---------------------------------------------------------
    def test_mfa_methods_endpoint(self):
        res = self.client.get('/api/mfa/methods')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn('methods', data)
        self.assertIn('authentication_factors', data)
        self.assertGreaterEqual(len(data['methods']), 3)

    def test_mfa_demo_credentials(self):
        res = self.client.get('/api/mfa/demo-credentials')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn('demo_accounts', data)
        self.assertIn('authentication_factors', data)
        self.assertIn('comparative_security', data)

    def test_mfa_full_authentication_flow(self):
        # Step 1: Login with valid credentials
        login_res = self.client.post('/api/mfa/login', json={
            'username': 'analyst',
            'password': 'CyberFortress2026!'
        })
        self.assertEqual(login_res.status_code, 200)
        login_data = login_res.get_json()
        self.assertTrue(login_data.get('requires_mfa'))
        session_id = login_data.get('session_id')
        demo_otp = login_data.get('demo_otp')
        self.assertIsNotNone(session_id)
        self.assertIsNotNone(demo_otp)
        self.assertIn('demo_otp_hint', login_data)
        self.assertIn('presentation_helper', login_data)
        self.assertEqual(login_data['presentation_helper']['otp_code'], demo_otp)

        # Step 2: Verify with correct OTP
        verify_res = self.client.post('/api/mfa/verify', json={
            'session_id': session_id,
            'otp_code': demo_otp
        })
        self.assertEqual(verify_res.status_code, 200)
        verify_data = verify_res.get_json()
        self.assertTrue(verify_data.get('verified'))
        self.assertTrue(verify_data.get('access_granted'))

    def test_mfa_invalid_login(self):
        res = self.client.post('/api/mfa/login', json={
            'username': 'analyst',
            'password': 'WrongPassword999!'
        })
        self.assertEqual(res.status_code, 401)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'error')

    def test_mfa_invalid_otp_code(self):
        # Step 1: Login
        login_res = self.client.post('/api/mfa/login', json={
            'username': 'demo_user',
            'password': 'Password123!'
        })
        session_id = login_res.get_json()['session_id']

        # Step 2: Submit incorrect OTP
        verify_res = self.client.post('/api/mfa/verify', json={
            'session_id': session_id,
            'otp_code': '000000'
        })
        self.assertEqual(verify_res.status_code, 401)
        verify_data = verify_res.get_json()
        self.assertFalse(verify_data.get('verified'))
        self.assertFalse(verify_data.get('access_granted'))

    def test_mfa_compare_scenarios(self):
        for vector in ('phishing_breach', 'credential_stuffing', 'session_hijacking'):
            res = self.client.post('/api/mfa/compare', json={'attack_vector': vector})
            self.assertEqual(res.status_code, 200)
            data = res.get_json()
            self.assertIn('comparison', data)
            self.assertFalse(data['comparison']['without_mfa']['protected'])
            self.assertTrue(data['comparison']['with_mfa']['protected'])

    def test_quiz_db_check_constraint(self):
        with self.app.app_context():
            db = get_db()
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute("INSERT INTO quiz_results (quiz_type, score) VALUES ('phishing_awareness', 150)")

    # ---------------------------------------------------------
    # 4. Phishing Quiz Results (Feature 1)
    # ---------------------------------------------------------
    def test_quiz_submit_and_retrieve(self):
        payload = {'quiz_type': 'phishing_awareness', 'score': 85}
        res = self.client.post('/api/quiz/submit', json=payload)
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'success')
        self.assertTrue(data.get('passed'))

        get_res = self.client.get('/api/quiz/results')
        self.assertEqual(get_res.status_code, 200)
        get_data = get_res.get_json()
        self.assertGreaterEqual(get_data['statistics']['total_attempts'], 1)

    def test_quiz_submit_invalid_score(self):
        res = self.client.post('/api/quiz/submit', json={'quiz_type': 'phishing_awareness', 'score': 150})
        self.assertEqual(res.status_code, 400)

    # ---------------------------------------------------------
    # 5. Password Security Checker (Feature 3) - Zero Storage
    # ---------------------------------------------------------
    def test_password_check_weak(self):
        res = self.client.post('/api/password/check', json={'password': 'password123'})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['metrics']['strength_level'], 'Very Weak')
        self.assertTrue(data['metrics']['is_common_password'])

    def test_password_check_strong(self):
        res = self.client.post('/api/password/check', json={'password': 'River!Cloud7-Mango-Security'})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn(data['metrics']['strength_level'], ['Strong', 'Very Strong'])
        self.assertGreater(data['metrics']['entropy_bits'], 70)

    def test_password_zero_storage_policy(self):
        # Ensure password is NEVER saved to any database table
        test_pass = 'SecretSuperPasswordToVerifyZeroStorage!2026'
        self.client.post('/api/password/check', json={'password': test_pass})

        with self.app.app_context():
            db = get_db()
            for table in ['quiz_results', 'security_events', 'ctf_challenges', 'ctf_scores', 'simulation_results']:
                rows = db.execute(f"SELECT * FROM {table}").fetchall()
                for row in rows:
                    for val in row:
                        self.assertNotIn(test_pass, str(val), f"Password leaked into table {table}!")

    # ---------------------------------------------------------
    # 6. Mini SOC Dashboard (Feature 5)
    # ---------------------------------------------------------
    def test_soc_events_list_and_filter(self):
        res = self.client.get('/api/soc/events')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertGreaterEqual(data.get('total'), 9)  # Baseline seeded events

        # Filter by severity
        crit_res = self.client.get('/api/soc/events?severity=Critical')
        self.assertEqual(crit_res.status_code, 200)
        crit_data = crit_res.get_json()
        for ev in crit_data['events']:
            self.assertEqual(ev['severity'], 'Critical')

    def test_soc_stats(self):
        res = self.client.get('/api/soc/stats')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn('metrics', data)
        self.assertIn('chart_data', data)
        self.assertGreater(data['metrics']['total_events'], 0)

    def test_soc_patch_event_status(self):
        patch_res = self.client.patch('/api/soc/events/1', json={'event_status': 'Reviewed'})
        self.assertEqual(patch_res.status_code, 200)
        data = patch_res.get_json()
        self.assertEqual(data['event']['event_status'], 'Reviewed')

    def test_soc_create_event(self):
        create_res = self.client.post('/api/soc/events', json={
            'event_type': 'Custom Test Alert',
            'severity': 'High',
            'description': 'Integration verification alert.',
            'event_status': 'Open'
        })
        self.assertEqual(create_res.status_code, 201)

    # ---------------------------------------------------------
    # 7. CyberFortress CTF Challenges (Feature 6)
    # ---------------------------------------------------------
    def test_ctf_challenges_without_flag_hashes(self):
        res = self.client.get('/api/ctf/challenges')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('count'), 4)
        for ch in data['challenges']:
            self.assertNotIn('flag_hash', ch, "flag_hash must NEVER be exposed via API!")

    def test_ctf_submit_correct_flag(self):
        # Challenge 1 flag: FLAG{sp00f3d_r3turn_p4th}
        res = self.client.post('/api/ctf/submit', json={
            'challenge_id': 1,
            'flag': 'FLAG{sp00f3d_r3turn_p4th}'
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data.get('correct'))
        self.assertEqual(data.get('points_awarded'), 100)

        # Check scoreboard stats
        stats_res = self.client.get('/api/ctf/stats')
        stats_data = stats_res.get_json()
        self.assertEqual(stats_data['metrics']['total_score'], 100)
        self.assertEqual(stats_data['metrics']['challenges_solved'], 1)

    def test_ctf_submit_incorrect_flag(self):
        res = self.client.post('/api/ctf/submit', json={
            'challenge_id': 1,
            'flag': 'FLAG{wrong_flag_attempt}'
        })
        self.assertEqual(res.status_code, 400)
        data = res.get_json()
        self.assertFalse(data.get('correct'))

    # ---------------------------------------------------------
    # 8. SQL Injection & Error Handling
    # ---------------------------------------------------------
    def test_sql_injection_defense(self):
        payload = "' OR 1=1; DROP TABLE security_events; --"
        res = self.client.get(f'/api/soc/events?search={payload}')
        self.assertEqual(res.status_code, 200)

        # Confirm security_events table still exists and is untouched
        with self.app.app_context():
            db = get_db()
            count = db.execute('SELECT COUNT(*) FROM security_events').fetchone()[0]
            self.assertGreater(count, 0)

    def test_404_error_envelope(self):
        res = self.client.get('/api/nonexistent_endpoint')
        self.assertEqual(res.status_code, 404)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'error')

    # ---------------------------------------------------------
    # 9. Production-Grade Upgrades (WAL, Rate Limiting, Hardening, Timeline)
    # ---------------------------------------------------------
    def test_database_wal_and_timeout(self):
        with self.app.app_context():
            db = get_db()
            journal_mode = db.execute('PRAGMA journal_mode;').fetchone()[0]
            busy_timeout = db.execute('PRAGMA busy_timeout;').fetchone()[0]
            self.assertEqual(journal_mode.lower(), 'wal')
            self.assertEqual(busy_timeout, 5000)

    def test_rate_limiting_mfa_login_and_ip_isolation(self):
        ip_a = {'X-Forwarded-For': '203.0.113.10'}
        ip_b = {'X-Forwarded-For': '203.0.113.11'}

        for _ in range(5):
            res = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'bad'}, headers=ip_a)
            self.assertEqual(res.status_code, 401)

        blocked = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'CyberFortress2026!'}, headers=ip_a)
        self.assertEqual(blocked.status_code, 429)
        self.assertIn('Retry-After', blocked.headers)
        self.assertGreaterEqual(blocked.get_json().get('retry_after_seconds'), 1)

        # Different IP is unaffected
        other_ip = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'CyberFortress2026!'}, headers=ip_b)
        self.assertEqual(other_ip.status_code, 200)

    def test_rate_limiting_mfa_verify_and_ctf_submit(self):
        login_res = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'CyberFortress2026!'})
        session_id = login_res.get_json()['session_id']

        for _ in range(5):
            res = self.client.post('/api/mfa/verify', json={'session_id': session_id, 'otp_code': '000000'})
            self.assertEqual(res.status_code, 401)

        blocked_verify = self.client.post('/api/mfa/verify', json={'session_id': session_id, 'otp_code': '000000'})
        self.assertEqual(blocked_verify.status_code, 429)

        for _ in range(5):
            res = self.client.post('/api/ctf/submit', json={'challenge_id': 1, 'flag': 'FLAG{wrong}'})
            self.assertEqual(res.status_code, 400)

        blocked_ctf = self.client.post('/api/ctf/submit', json={'challenge_id': 1, 'flag': 'FLAG{sp00f3d_r3turn_p4th}'})
        self.assertEqual(blocked_ctf.status_code, 429)

    def test_ctf_prevent_duplicate_points(self):
        first = self.client.post('/api/ctf/submit', json={'challenge_id': 1, 'flag': 'FLAG{sp00f3d_r3turn_p4th}'})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.get_json().get('points_awarded'), 100)
        self.assertFalse(first.get_json().get('already_solved'))

        second = self.client.post('/api/ctf/submit', json={'challenge_id': 1, 'flag': 'FLAG{sp00f3d_r3turn_p4th}'})
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.get_json().get('points_awarded'), 0)
        self.assertTrue(second.get_json().get('already_solved'))

        stats = self.client.get('/api/ctf/stats').get_json()
        self.assertEqual(stats['metrics']['total_score'], 100)
        self.assertEqual(stats['metrics']['challenges_solved'], 1)

        with self.app.app_context():
            with self.assertRaises(sqlite3.IntegrityError):
                get_db().execute('INSERT INTO ctf_scores (challenge_id, score) VALUES (1, 100)')

    def test_request_hardening_content_type_and_size(self):
        non_json = self.client.post('/api/quiz/submit', data='score=80', content_type='text/plain')
        self.assertEqual(non_json.status_code, 415)
        self.assertEqual(non_json.get_json().get('status'), 'error')

        bad_json = self.client.post('/api/quiz/submit', data='{invalid', content_type='application/json')
        self.assertEqual(bad_json.status_code, 400)

        oversized = self.client.post('/api/password/check', data='{"password":"' + ('a' * 17000) + '"}', content_type='application/json')
        self.assertEqual(oversized.status_code, 413)
        self.assertEqual(oversized.get_json().get('status'), 'error')

    def test_low_quiz_score_returns_soc_event_id(self):
        low_res = self.client.post('/api/quiz/submit', json={'quiz_type': 'phishing_awareness', 'score': 40})
        self.assertEqual(low_res.status_code, 201)
        data = low_res.get_json()
        self.assertIsNotNone(data.get('event_id'))
        self.assertEqual(data['soc_event_logged']['event_id'], data['event_id'])

        with self.app.app_context():
            row = get_db().execute('SELECT event_id, severity FROM security_events WHERE event_id = ?', (data['event_id'],)).fetchone()
            self.assertIsNotNone(row)
            self.assertEqual(row['severity'], 'Medium')

    def test_soc_timeline(self):
        before = self.client.get('/api/soc/timeline?granularity=hour').get_json()
        initial_total = sum(before['chart_data']['datasets']['total'])

        self.client.post('/api/simulation/run', json={'scenario_id': 'weak_password', 'defense_id': 'none'})
        res = self.client.get('/api/soc/timeline?granularity=hour')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'success')
        self.assertEqual(data.get('granularity'), 'hour')
        self.assertGreaterEqual(data.get('count'), 1)
        self.assertIn('chart_data', data)
        self.assertEqual(len(data['chart_data']['labels']), data['count'])
        self.assertEqual(sum(data['chart_data']['datasets']['total']), initial_total + 1)

        day_res = self.client.get('/api/soc/timeline?granularity=day')
        self.assertEqual(day_res.status_code, 200)

        bad_res = self.client.get('/api/soc/timeline?granularity=minute')
        self.assertEqual(bad_res.status_code, 400)

    # ---------------------------------------------------------
    # 10. Observability, Audit Logging, CLI Reset & OpenAPI Docs
    # ---------------------------------------------------------
    def test_db_cli_reset(self):
        fd, cli_db = tempfile.mkstemp(suffix='.db')
        os.close(fd)
        try:
            # Seed stale data first so we verify --reset wipes and recreates cleanly
            project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            subprocess.run(
                [sys.executable, 'db.py', '--reset', '--db', cli_db],
                cwd=project_dir,
                capture_output=True,
                text=True,
                check=True
            )
            pre_conn = sqlite3.connect(cli_db)
            pre_conn.execute("INSERT INTO quiz_results (quiz_type, score) VALUES ('stale_quiz', 50)")
            pre_conn.commit()
            pre_conn.close()

            res = subprocess.run(
                [sys.executable, 'db.py', '--reset', '--db', cli_db],
                cwd=project_dir,
                capture_output=True,
                text=True,
                check=True
            )
            self.assertIn('journal_mode=wal', res.stdout.lower())
            self.assertIn('security_events=9', res.stdout)
            self.assertIn('ctf_challenges=4', res.stdout)

            conn = sqlite3.connect(cli_db)
            self.assertEqual(conn.execute('PRAGMA journal_mode;').fetchone()[0].lower(), 'wal')
            self.assertEqual(conn.execute('SELECT COUNT(*) FROM security_events').fetchone()[0], 9)
            self.assertEqual(conn.execute('SELECT COUNT(*) FROM ctf_challenges').fetchone()[0], 4)
            self.assertEqual(conn.execute('SELECT COUNT(*) FROM quiz_results').fetchone()[0], 0)
            conn.close()
        finally:
            for suffix in ('', '-wal', '-shm'):
                try:
                    os.unlink(cli_db + suffix)
                except OSError:
                    pass

    def test_security_audit_logging_and_password_redaction(self):
        headers = {'X-Forwarded-For': '198.51.100.88'}
        self.client.get('/api/nonexistent_route', headers=headers)
        self.client.post('/api/quiz/submit', json={'score': 999}, headers=headers)

        login_res = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'CyberFortress2026!'}, headers=headers)
        sid = login_res.get_json()['session_id']
        for _ in range(5):
            self.client.post('/api/mfa/verify', json={'session_id': sid, 'otp_code': '000000'}, headers=headers)
        # 6th attempt triggers HTTP 429
        self.client.post('/api/mfa/verify', json={'session_id': sid, 'otp_code': '000000'}, headers=headers)
        self.client.post('/api/ctf/submit', json={'challenge_id': 1, 'flag': 'FLAG{nope}'}, headers=headers)

        # Trigger both 400 and 200 on /api/password/check with secrets that must NEVER be logged
        secret_sample = 'AuditRedactSecret!999'
        valid_secret = 'ValidSecretPass!2026'
        self.client.post('/api/password/check', data=f'{{"password":"{secret_sample}"', content_type='application/json', headers=headers)
        self.client.post('/api/password/check', json={'password': valid_secret}, headers=headers)

        with open(self.audit_log_path, 'r', encoding='utf-8') as f:
            log_text = f.read()

        self.assertIn('ip=198.51.100.88', log_text)
        self.assertIn('status=404', log_text)
        self.assertIn('status=400', log_text)
        self.assertIn('status=429', log_text)
        self.assertIn('event=mfa_otp_failed', log_text)
        self.assertIn('event=ctf_invalid_flag', log_text)
        self.assertIn('payload_redacted=True', log_text)
        self.assertNotIn(secret_sample, log_text)
        self.assertNotIn(valid_secret, log_text)

    def test_api_docs_endpoint(self):
        res = self.client.get('/api/docs')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data.get('openapi'), '3.0.3')
        self.assertIn('paths', data)
        self.assertEqual(data.get('endpoint_count'), len(data['paths']))
        self.assertGreaterEqual(len(data['paths']), 19)
        for path in ('/api/health', '/api/docs', '/api/docs/ui', '/api/simulation/run', '/api/mfa/login', '/api/quiz/submit', '/api/password/check', '/api/soc/timeline', '/api/ctf/submit'):
            self.assertIn(path, data['paths'])

    def test_api_docs_ui_endpoint(self):
        res = self.client.get('/api/docs/ui')
        self.assertEqual(res.status_code, 200)
        self.assertIn('text/html', res.content_type)
        html = res.get_data(as_text=True)
        self.assertIn('/api/docs', html)
        self.assertIn('CyberFortress Sentinel', html)

    def test_405_method_not_allowed_json(self):
        res = self.client.delete('/api/health')
        self.assertEqual(res.status_code, 405)
        data = res.get_json()
        self.assertEqual(data.get('status'), 'error')
        self.assertIn('Method not allowed', data.get('message', ''))

    def test_mfa_session_ttl_expiration_and_cleanup(self):
        self.assertEqual(MFA_SESSION_TTL_SECONDS, 300)
        login_res = self.client.post('/api/mfa/login', json={'username': 'analyst', 'password': 'CyberFortress2026!'})
        login_data = login_res.get_json()
        sid = login_data['session_id']
        otp = login_data['demo_otp']

        # Force session past 5-minute TTL
        MFA_SESSIONS[sid]['created_at'] = time.time() - 305
        MFA_SESSIONS[sid]['expires_at'] = time.time() - 5

        verify_res = self.client.post('/api/mfa/verify', json={'session_id': sid, 'otp_code': otp})
        self.assertEqual(verify_res.status_code, 400)
        self.assertNotIn(sid, MFA_SESSIONS)

        # Confirm direct clean_expired_sessions purges expired entries
        MFA_SESSIONS['expired-test-sid'] = {'username': 'analyst', 'otp': '123456', 'created_at': time.time() - 400, 'expires_at': time.time() - 100, 'attempts': 0}
        purged = clean_expired_sessions()
        self.assertGreaterEqual(purged, 1)
        self.assertNotIn('expired-test-sid', MFA_SESSIONS)

    def test_request_id_propagation_and_audit_log(self):
        custom_id = str(uuid.uuid4())
        res = self.client.get('/api/missing_trace_endpoint', headers={'X-Request-ID': custom_id})
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.headers.get('X-Request-ID'), custom_id)

        with open(self.audit_log_path, 'r', encoding='utf-8') as f:
            log_text = f.read()
        self.assertIn(f'request_id={custom_id}', log_text)

        # Invalid incoming X-Request-ID is replaced with a fresh UUID4
        bad_id_res = self.client.get('/api/health', headers={'X-Request-ID': 'not-a-valid-uuid'})
        generated = bad_id_res.headers.get('X-Request-ID')
        self.assertNotEqual(generated, 'not-a-valid-uuid')
        self.assertEqual(uuid.UUID(generated).version, 4)

    def test_db_cli_check_and_backup(self):
        project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        backup_dir = tempfile.mkdtemp()
        try:
            check_res = subprocess.run(
                [sys.executable, 'db.py', '--check', '--db', self.db_path],
                cwd=project_dir,
                capture_output=True,
                text=True,
                check=True
            )
            self.assertIn('integrity=ok', check_res.stdout.lower())
            self.assertIn('security_events=9', check_res.stdout)
            self.assertIn('ctf_challenges=4', check_res.stdout)

            backup_res = subprocess.run(
                [sys.executable, 'db.py', '--backup', '--db', self.db_path, '--backup-dir', backup_dir],
                cwd=project_dir,
                capture_output=True,
                text=True,
                check=True
            )
            self.assertIn('[DB BACKUP]', backup_res.stdout)

            backups = [f for f in os.listdir(backup_dir) if f.endswith('.db')]
            self.assertEqual(len(backups), 1)
            backup_conn = sqlite3.connect(os.path.join(backup_dir, backups[0]))
            self.assertEqual(backup_conn.execute('PRAGMA integrity_check;').fetchone()[0].lower(), 'ok')
            self.assertEqual(backup_conn.execute('SELECT COUNT(*) FROM security_events').fetchone()[0], 9)
            backup_conn.close()
        finally:
            for f in os.listdir(backup_dir):
                try:
                    os.unlink(os.path.join(backup_dir, f))
                except OSError:
                    pass
            try:
                os.rmdir(backup_dir)
            except OSError:
                pass

    def test_db_python_api_reset_check_backup(self):
        fd, api_db = tempfile.mkstemp(suffix='.db')
        os.close(fd)
        backup_dir = tempfile.mkdtemp()
        try:
            reset_summary = reset_db(api_db)
            self.assertEqual(reset_summary['security_events'], 9)
            self.assertEqual(reset_summary['ctf_challenges'], 4)

            check_summary = check_db(api_db)
            self.assertEqual(check_summary['integrity'].lower(), 'ok')
            self.assertEqual(check_summary['journal_mode'].lower(), 'wal')

            backup_summary = backup_db(api_db, backup_dir)
            self.assertTrue(os.path.exists(backup_summary['backup_path']))
            self.assertGreater(backup_summary['size_bytes'], 0)
        finally:
            for suffix in ('', '-wal', '-shm'):
                try:
                    os.unlink(api_db + suffix)
                except OSError:
                    pass
            for f in os.listdir(backup_dir):
                try:
                    os.unlink(os.path.join(backup_dir, f))
                except OSError:
                    pass
            try:
                os.rmdir(backup_dir)
            except OSError:
                pass

    def test_password_all_strength_tiers_and_validation(self):
        bad = self.client.post('/api/password/check', json={'password': 12345})
        self.assertEqual(bad.status_code, 400)

        cases = [
            ('', 'Empty'),
            ('abc', 'Very Weak'),
            ('abcdefgh', 'Weak'),
            ('MyPass2026', 'Moderate'),
            ('Cyber!Fort12', 'Strong'),
        ]
        for pwd, expected_level in cases:
            res = self.client.post('/api/password/check', json={'password': pwd})
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.get_json()['metrics']['strength_level'], expected_level)

    def test_soc_validation_and_filtering_branches(self):
        filtered = self.client.get('/api/soc/events?status=Open&search=SSH')
        self.assertEqual(filtered.status_code, 200)
        self.assertGreaterEqual(filtered.get_json()['total'], 1)

        self.assertEqual(self.client.get('/api/soc/events?severity=Extreme').status_code, 400)
        self.assertEqual(self.client.get('/api/soc/events?status=Closed').status_code, 400)
        self.assertEqual(self.client.patch('/api/soc/events/1', json={'event_status': 'Invalid'}).status_code, 400)
        self.assertEqual(self.client.patch('/api/soc/events/99999', json={'event_status': 'Reviewed'}).status_code, 404)
        self.assertEqual(self.client.post('/api/soc/events', json={'event_type': ''}).status_code, 400)
        self.assertEqual(self.client.post('/api/soc/events', json={'event_type': 'X', 'severity': 'Bad', 'description': 'Y'}).status_code, 400)
        self.assertEqual(self.client.post('/api/soc/events', json={'event_type': 'X', 'severity': 'High', 'description': 'Y', 'event_status': 'Bad'}).status_code, 400)

    def test_quiz_ctf_and_simulation_validation_branches(self):
        self.assertEqual(self.client.post('/api/quiz/submit', json={'quiz_type': 'phishing'}).status_code, 400)
        self.assertEqual(self.client.post('/api/quiz/submit', json={'score': 'nan'}).status_code, 400)
        self.assertEqual(self.client.post('/api/simulation/run', json={}).status_code, 400)

        fallback_sim = self.client.post('/api/simulation/run', json={'scenario_id': 'phishing_incident', 'defense_id': 'unknown_ctl'})
        self.assertEqual(fallback_sim.status_code, 200)
        self.assertEqual(fallback_sim.get_json()['outcome'], 'Compromised')

        self.assertEqual(self.client.post('/api/ctf/submit', json={'challenge_id': 1}).status_code, 400)
        self.assertEqual(self.client.post('/api/ctf/submit', json={'challenge_id': 'abc', 'flag': 'FLAG{x}'}).status_code, 400)
        self.assertEqual(self.client.post('/api/ctf/submit', json={'challenge_id': 9999, 'flag': 'FLAG{x}'}).status_code, 404)

if __name__ == '__main__':
    unittest.main()
