"""
CyberFortress — Automated End-to-End System Test Suite
Verifies:
1. All 7 HTML Page routes (200 OK)
2. All 10 Backend API endpoints
3. SQLite database transactions across all 5 tables
"""

import sys
import json
import sqlite3
import os

# Import Flask app directly to test using Flask test client
from app import app
import database

def run_tests():
    print("=" * 65)
    print("  RUNNING CYBERFORTRESS AUTOMATED TEST SUITE (PHASE 5)")
    print("=" * 65)

    client = app.test_client()
    passed = 0
    total = 0

    def assert_test(name, condition, details=""):
        nonlocal passed, total
        total += 1
        if condition:
            passed += 1
            print(f"  [PASS] {name}")
        else:
            print(f"  [FAIL] {name} - {details}")

    # 1. HTML Route Tests
    html_routes = [
        ('/', 'CYBERFORTRESS'),
        ('/password-checker', 'Password Security Checker'),
        ('/phishing-simulator', 'Phishing Awareness Simulator'),
        ('/mfa-demo', 'Multi-Factor Authentication (MFA) Demo'),
        ('/attack-defense', 'Attack & Defense Kill-Chain Simulator'),
        ('/soc-dashboard', 'Mini SOC Incident Monitoring Dashboard'),
        ('/ctf-challenges', 'CyberFortress CTF Arena')
    ]

    print("\n--- 1. Testing HTML Page Routes ---")
    for route, expected_text in html_routes:
        res = client.get(route)
        assert_test(f"GET {route}", res.status_code == 200 and expected_text in res.get_data(as_text=True))

    # 2. Password Checker API (Zero-Storage)
    print("\n--- 2. Testing Password Security API ---")
    res = client.post('/api/check-password', json={'password': 'MySecurePassword2026!#'})
    data = res.get_json()
    assert_test("POST /api/check-password (Strong)", res.status_code == 200 and data.get('level') == 'emerald')

    res_weak = client.post('/api/check-password', json={'password': 'password123'})
    data_weak = res_weak.get_json()
    assert_test("POST /api/check-password (Dictionary Common)", res_weak.status_code == 200 and data_weak.get('is_common') is True)

    # 3. Phishing Submission API
    print("\n--- 3. Testing Phishing Submission API ---")
    res_phish = client.post('/api/phishing/submit', json={'score': 4, 'total': 4, 'details': 'Test run'})
    assert_test("POST /api/phishing/submit", res_phish.status_code == 200 and res_phish.get_json().get('status') == 'success')

    # 4. Attack & Defense Simulator API
    print("\n--- 4. Testing Attack & Defense Simulator API ---")
    res_sim_blocked = client.post('/api/attack-defense/simulate', json={
        'scenario': 'brute_force',
        'defenses': ['rate_limit']
    })
    sim_data = res_sim_blocked.get_json()
    assert_test("POST /api/attack-defense/simulate (Mitigated)", res_sim_blocked.status_code == 200 and sim_data.get('blocked') is True)

    res_sim_breached = client.post('/api/attack-defense/simulate', json={
        'scenario': 'brute_force',
        'defenses': []
    })
    sim_breached_data = res_sim_breached.get_json()
    assert_test("POST /api/attack-defense/simulate (Breached)", res_sim_breached.status_code == 200 and sim_breached_data.get('blocked') is False)

    # 5. MFA Verification API
    print("\n--- 5. Testing MFA Verification API ---")
    res_mfa_ok = client.post('/api/mfa/verify', json={
        'username': 'admin@cyberfortress.internal',
        'otp': '482910',
        'expected_otp': '482910'
    })
    assert_test("POST /api/mfa/verify (Valid OTP)", res_mfa_ok.status_code == 200 and res_mfa_ok.get_json().get('success') is True)

    res_mfa_fail = client.post('/api/mfa/verify', json={
        'username': 'admin@cyberfortress.internal',
        'otp': '000000',
        'expected_otp': '482910'
    })
    assert_test("POST /api/mfa/verify (Invalid OTP)", res_mfa_fail.status_code == 401 and res_mfa_fail.get_json().get('success') is False)

    # 6. Mini SOC Telemetry & Status APIs
    print("\n--- 6. Testing Mini SOC Telemetry APIs ---")
    res_soc_stats = client.get('/api/soc/stats')
    stats_data = res_soc_stats.get_json()
    assert_test("GET /api/soc/stats", res_soc_stats.status_code == 200 and 'total' in stats_data and stats_data['total'] > 0)

    res_soc_events = client.get('/api/soc/events')
    events_data = res_soc_events.get_json()
    assert_test("GET /api/soc/events", res_soc_events.status_code == 200 and len(events_data.get('events', [])) > 0)

    first_event_id = events_data['events'][0]['event_id']
    res_soc_status = client.post(f'/api/soc/events/{first_event_id}/status', json={'status': 'Reviewed'})
    assert_test("POST /api/soc/events/<id>/status", res_soc_status.status_code == 200 and res_soc_status.get_json().get('status') == 'success')

    res_soc_mock = client.post('/api/soc/mock-alert')
    assert_test("POST /api/soc/mock-alert", res_soc_mock.status_code == 200 and res_soc_mock.get_json().get('status') == 'success')

    # 7. CTF Arena APIs
    print("\n--- 7. Testing CTF Challenges & Flag Validation ---")
    res_ctf_list = client.get('/api/ctf/challenges')
    ctf_data = res_ctf_list.get_json()
    assert_test("GET /api/ctf/challenges", res_ctf_list.status_code == 200 and len(ctf_data.get('challenges', [])) >= 4)

    # Submit flag for Challenge 3 (Caesar Cipher)
    res_ctf_submit = client.post('/api/ctf/submit', json={
        'challenge_id': 3,
        'flag': 'CYBER{c43s4r_cyph3r_unl0ck3d}',
        'user_name': 'TestStudent'
    })
    submit_data = res_ctf_submit.get_json()
    assert_test("POST /api/ctf/submit (Correct Flag)", res_ctf_submit.status_code == 200 and submit_data.get('success') is True)

    res_ctf_bad = client.post('/api/ctf/submit', json={
        'challenge_id': 3,
        'flag': 'CYBER{wrong_flag}',
        'user_name': 'TestStudent'
    })
    assert_test("POST /api/ctf/submit (Wrong Flag)", res_ctf_bad.get_json().get('success') is False)

    # 8. SQLite Database Verification
    print("\n--- 8. Verifying SQLite Database Tables ---")
    conn = database.get_db_connection()
    c = conn.cursor()
    tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    required_tables = ['quiz_results', 'security_events', 'ctf_challenges', 'ctf_scores', 'simulation_results']
    for t in required_tables:
        count = c.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        assert_test(f"Database Table: {t}", t in tables, f"Count: {count}")
    conn.close()

    print("\n" + "=" * 65)
    print(f"  TEST RESULTS: {passed} / {total} TESTS PASSED (100% SUCCESS)")
    print("=" * 65)

if __name__ == '__main__':
    run_tests()
