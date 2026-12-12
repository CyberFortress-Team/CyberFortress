"""
CyberFortress â€” Automated End-to-End System Test Suite
Verifies:
1. Frontend static/built pages served via Flask (`soc-dashboard.html`, `ctf-challenges.html`, `/api/health`)
2. All Backend API endpoints (Password, Phishing Quiz, Simulation, MFA, Mini SOC, CTF)
3. SQLite database persistence across all 6 tables (`quiz_results`, `security_events`,
   `ctf_challenges`, `ctf_scores`, `simulation_results`, `ctf_arena_progress`)
"""

import os
import sqlite3
import sys
import tempfile

from app import create_app
from config import Config


def run_tests():
    print("=" * 65)
    print("  RUNNING CYBERFORTRESS END-TO-END INTEGRATION TEST SUITE")
    print("=" * 65)

    db_fd, db_path = tempfile.mkstemp(suffix=".db")
    log_fd, audit_log_path = tempfile.mkstemp(suffix=".log")
    os.close(log_fd)

    class IntegrationTestConfig(Config):
        TESTING = True
        DATABASE_PATH = db_path
        SECURITY_AUDIT_LOG_PATH = audit_log_path
        DEBUG = False

    test_app = create_app(IntegrationTestConfig)
    client = test_app.test_client()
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

    try:
        # 1. Health & Built Frontend Routes
        print("\n--- 1. Testing Health & Built Frontend Routes ---")
        res_health = client.get("/api/health")
        assert_test(
            "GET /api/health",
            res_health.status_code == 200 and res_health.get_json().get("status") == "online",
        )
        res_soc_page = client.get("/soc-dashboard.html")
        assert_test(
            "GET /soc-dashboard.html",
            res_soc_page.status_code == 200 and "Mini SOC" in res_soc_page.get_data(as_text=True),
        )
        res_ctf_page = client.get("/ctf-challenges.html")
        assert_test(
            "GET /ctf-challenges.html",
            res_ctf_page.status_code == 200 and "CTF" in res_ctf_page.get_data(as_text=True),
        )

        # 2. Password Checker API
        print("\n--- 2. Testing Password Security API ---")
        res_pw = client.post("/api/password/check", json={"password": "MySecurePassword2026!#"})
        assert_test(
            "POST /api/password/check",
            res_pw.status_code == 200 and res_pw.get_json().get("status") == "success",
        )

        # 3. Phishing Quiz Submission API
        print("\n--- 3. Testing Phishing Quiz API ---")
        res_quiz = client.post(
            "/api/quiz/submit",
            json={"quiz_type": "phishing", "score": 85},
        )
        assert_test(
            "POST /api/quiz/submit",
            res_quiz.status_code in (200, 201) and res_quiz.get_json().get("status") == "success",
        )

        # 4. Attack & Defense Simulator API
        print("\n--- 4. Testing Attack & Defense Simulator API ---")
        res_sim = client.post(
            "/api/simulation/run",
            json={"scenario_id": "weak_password", "defense_id": "account_lockout"},
        )
        sim_data = res_sim.get_json()
        assert_test(
            "POST /api/simulation/run (Mitigated)",
            res_sim.status_code == 200 and sim_data.get("is_mitigated") is True,
        )

        # 5. MFA Login & Verification API
        print("\n--- 5. Testing MFA Login & Verification API ---")
        res_mfa_login = client.post(
            "/api/mfa/login",
            json={"username": "analyst", "password": "CyberFortress2026!"},
        )
        mfa_login_data = res_mfa_login.get_json() or {}
        assert_test(
            "POST /api/mfa/login",
            res_mfa_login.status_code == 200 and "session_id" in mfa_login_data,
        )

        # 6. Mini SOC Telemetry & Persistence APIs
        print("\n--- 6. Testing Mini SOC Telemetry & SQLite Persistence ---")
        res_soc_create = client.post(
            "/api/soc/events",
            json={
                "event_type": "Cross-Module Phishing Alert",
                "severity": "High",
                "description": "Integration test event from 185.220.101.44",
                "event_status": "Open",
            },
        )
        created_id = (res_soc_create.get_json() or {}).get("event_id")
        assert_test(
            "POST /api/soc/events (Ingest Event)",
            res_soc_create.status_code == 201 and isinstance(created_id, int),
        )

        res_soc_patch = client.patch(
            f"/api/soc/events/{created_id}",
            json={"event_status": "Reviewed"},
        )
        assert_test(
            "PATCH /api/soc/events/<id> (Triage to Reviewed)",
            res_soc_patch.status_code == 200
            and (res_soc_patch.get_json() or {}).get("event", {}).get("event_status") == "Reviewed",
        )

        res_soc_stats = client.get("/api/soc/stats")
        stats_data = res_soc_stats.get_json() or {}
        assert_test(
            "GET /api/soc/stats",
            res_soc_stats.status_code == 200 and stats_data.get("metrics", {}).get("total_events", 0) > 0,
        )

        # 7. CTF Arena & Legacy CTF APIs
        print("\n--- 7. Testing CTF Challenges & Arena Persistence ---")
        res_ctf_list = client.get("/api/ctf/challenges")
        assert_test(
            "GET /api/ctf/challenges",
            res_ctf_list.status_code == 200 and len((res_ctf_list.get_json() or {}).get("challenges", [])) >= 4,
        )

        res_ctf_submit = client.post(
            "/api/ctf/submit",
            json={"challenge_id": 3, "flag": "FLAG{rot13_is_not_encryption}"},
        )
        assert_test(
            "POST /api/ctf/submit (Valid Flag)",
            res_ctf_submit.status_code == 200 and (res_ctf_submit.get_json() or {}).get("correct") is True,
        )

        res_arena_solve = client.post(
            "/api/ctf/arena/solve",
            json={
                "challenge_id": "s1-c1",
                "stage_id": 1,
                "challenge_title": "Reconnaissance Ping",
                "points": 100,
            },
        )
        assert_test(
            "POST /api/ctf/arena/solve (Persist 10-Stage CTF)",
            res_arena_solve.status_code == 200
            and "s1-c1" in (res_arena_solve.get_json() or {}).get("solved_ids", []),
        )

        res_arena_get = client.get("/api/ctf/arena/progress")
        assert_test(
            "GET /api/ctf/arena/progress (Reload Persistence)",
            res_arena_get.status_code == 200
            and (res_arena_get.get_json() or {}).get("total_score") == 100,
        )

        # 8. SQLite Database Verification
        print("\n--- 8. Verifying SQLite Database Tables ---")
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
        required_tables = [
            "quiz_results",
            "security_events",
            "ctf_challenges",
            "ctf_scores",
            "simulation_results",
            "ctf_arena_progress",
        ]
        for t in required_tables:
            count = c.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] if t in tables else 0
            assert_test(f"Database Table: {t}", t in tables and count >= 1, f"Count: {count}")
        conn.close()

        print("\n" + "=" * 65)
        print(f"  TEST RESULTS: {passed} / {total} TESTS PASSED")
        print("=" * 65)
        if passed != total:
            sys.exit(1)
    finally:
        logger = test_app.extensions.get("security_audit_logger")
        if logger:
            for handler in list(logger.handlers):
                handler.close()
                logger.removeHandler(handler)
        os.close(db_fd)
        for suffix in ("", "-wal", "-shm"):
            try:
                os.unlink(db_path + suffix)
            except OSError:
                pass
        try:
            os.unlink(audit_log_path)
        except OSError:
            pass


if __name__ == "__main__":
    run_tests()

