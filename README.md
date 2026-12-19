# CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform

> **Project Type:** Intro to Cyber Security Project  
> **Academic Program:** BS Cybersecurity — First Semester  
> **Document Reference:** [PRD (2).txt](PRD%20(2).txt)  
> **Technology Stack:** HTML5, CSS3, Vanilla JavaScript for core pages; React, TypeScript, Tailwind CSS and Vite for the Mini SOC/CTF pages; Python Flask and SQLite3 backend  
> **Project Motto:** *Learn. Simulate. Detect. Defend.*  

---

## 🎯 Project Overview

CyberFortress is an interactive cybersecurity educational platform designed to help students and security enthusiasts understand common cyber threats, experience controlled attack simulations, and learn practical defensive techniques.

Rather than merely presenting theoretical concepts, CyberFortress provides a safe, interactive laboratory featuring 6 fully integrated modules.

---

## 👥 Team Structure & Task Distribution (PRD Section 6)

| Member | Role | Primary Responsibility | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Member 1** | Frontend Developer & UI Designer | Website design, layout, styling, and client-side interactions | Homepage (`index.html`), Password Checker (`password-checker.html`), Phishing Simulator (`phishing-simulator.html`), Global CSS (`css/style.css`), Core JS (`js/main.js`) |
| **Member 2** | Backend Developer & Database Manager | Backend server, database schema, simulation logic, and API validation | Flask Server (`app.py`), SQLite Database (`db.py`, `schema.sql`), Attack & Defense Engine (`/api/simulation/run`), MFA Verification API |
| **Member 3** | SOC Dashboard, CTF & Integration Developer | Incident monitoring, data visualization, CTF challenges, and testing | Mini SOC Dashboard (`soc-dashboard.html`, React), CTF Arena (`ctf-challenges.html`), Caesar Cipher Tool, Test Suite (`test_platform.py`) |

---

## 🌟 The 6 Core Modules

### 1. Phishing Awareness Simulator (`phishing-simulator.html`)
- Interactive corporate webmail inbox simulation.
- Triage suspicious emails by inspecting headers, domain typosquatting, urgency cues, and hidden attachments.
- Instant pedagogical feedback and score recording to SQLite `quiz_results`.

### 2. Attack & Defense Kill-Chain Simulator (`attack-defense.html`)
- Predefined attack scenarios:
  - Weak Password Brute Force (Hydra dictionary attack).
  - Phishing Infiltration (Spoofed credential harvesting).
  - Stolen Credential Login (Account takeover).
  - Port Scan Reconnaissance (Nmap SYN scan).
- Interactive defensive toggles (Firewall, Rate Limiter/Fail2ban, MFA, Email Gateway).
- Lockheed Martin Cyber Kill-Chain visualizer and live attack terminal.

### 3. Password Security Checker (`password-checker.html`)
- Real-time client-side Shannon entropy evaluator ($H = L \times \log_2(R)$).
- Dynamic crack-time estimator and rule checklist.
- Strict zero-storage privacy guarantee conforming to PRD specifications.

### 4. Multi-Factor Authentication Demo (`mfa-demo.html`)
- Dual-factor authentication workflow: Primary credentials + Time-Based One-Time Password (TOTP).
- Rotating 30-second token challenge.
- Simulated TOTP verification in the demo page, SOC telemetry dispatch, and a tested backend MFA API (`/api/mfa/login`, `/api/mfa/verify`).

### 5. Mini SOC Incident Monitoring Dashboard (`soc-dashboard.html`)
- Real-time SOC metrics ribbon (Total Events, High/Critical Alerts, Investigating, Reviewed).
- Interactive SOC visualizations:
  - **Severity Distribution:** Doughnut chart color-coded by threat level.
  - **Incident Categories:** Horizontal bar chart mapping attack frequency.
- Filterable security event log table with incident investigation drawer (`Open` &rarr; `Investigating` &rarr; `Reviewed`).

### 6. CyberFortress CTF Challenges Arena (`ctf-challenges.html`)
- Beginner-friendly Capture The Flag challenges:
  - Challenge 1: *Operation Spoofed Mail: Header Forensics* (100 PTS)
  - Challenge 2: *Entropy Vault: Password Complexity* (150 PTS)
  - Challenge 3: *Ancient Shift: Caesar Cipher Decoding* (200 PTS)
  - Challenge 4: *Log Forensics: SQL Injection Infiltration* (250 PTS)
- Built-in interactive Caesar Cipher decoding workbench with live shift slider (1–25).
- Flag submission validation against SQLite `ctf_challenges` and score leaderboard.

---

## 🗄️ Database Architecture (SQLite3)

Conforming strictly to **PRD Section 8**, the database `cyberfortress.db` contains 6 relational tables:
1. `quiz_results` — Stores phishing quiz scores, questions count, and timestamps.
2. `security_events` — Central SOC audit log capturing attacks, scans, and simulated telemetry.
3. `ctf_challenges` — Puzzle repository with difficulty, hints, points, and flags.
4. `ctf_scores` — Student progress, captured flags, and awarded points.
5. `simulation_results` — Audit trail of attack & defense scenarios and selected countermeasures.
6. `ctf_arena_progress` — Solved React CTF Arena challenges and cumulative progress.

---

## 🚀 How to Run CyberFortress

### Option 1: Quick Launch Script (Windows)
Double-click `run_cyberfortress.bat` in the project root folder. This starts Flask at `http://127.0.0.1:5000/` and uses the committed `dist/` build for the Mini SOC and CTF pages.

### Option 2: Command Line
Install dependencies, build the React SOC/CTF pages, then start Flask:

```powershell
pip install -r requirements.txt
npm install
npm run build
python app.py
```

Then open `http://127.0.0.1:5000/`.

For frontend development, `npm run dev` starts the development workflow defined in `scripts/dev.mjs`.

---

## ⚙️ Backend & Database Architecture (Flask + SQLite)

The CyberFortress backend provides a modular RESTful API architecture powered by Python Flask and SQLite, implementing the specifications in **PRD (2).txt** and **MEMBER2.MD**.

### Running the Flask Backend
```bash
# Install Python dependencies
pip install -r requirements.txt

# Initialize or cleanly reset the SQLite database (WAL mode + baseline seed data)
python db.py --reset

# Start the Flask server (port 5000)
python app.py
```

### Running the Automated Test Suite
```bash
# Run all 46 backend unit and integration tests
python -m unittest tests/test_backend.py -v
```

```powershell
# Run live HTTP smoke tests against all endpoints
powershell -ExecutionPolicy Bypass -File tests/smoke_test.ps1
```

### Security Hardening & Production Controls
- **Database Concurrency, Reset & Integrity (`db.py`, `schema.sql`):** SQLite runs with `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000` (5000ms), `PRAGMA foreign_keys = ON`, `CHECK (score BETWEEN 0 AND 100)` on `quiz_results`, and `UNIQUE(challenge_id)` on `ctf_scores` to prevent duplicate point awards. Run `python db.py --reset` to delete and cleanly re-initialize `cyberfortress.db`.
- **Sliding-Window Per-IP Rate Limiting (`routes/rate_limit.py`):** Returns HTTP `429 Too Many Requests` (with `Retry-After` header and `retry_after_seconds`) after 5 failed attempts within 60 seconds per client IP on `POST /api/mfa/login`, `POST /api/mfa/verify`, and `POST /api/ctf/submit`.
- **Rotating Security Audit Log (`routes/audit.py`, `logs/security_audit.log`):** Uses `RotatingFileHandler` (ignored in `.gitignore`) to log HTTP `400`/`404`/`429`/`500` responses, failed MFA OTP attempts, and invalid CTF flag submissions with timestamp and IP, while strictly redacting/omitting `/api/password/check` payloads.
- **Request Validation & Observability (`app.py`, `config.py`, `GET /api/docs`):** Enforces `MAX_CONTENT_LENGTH = 16384` bytes (`413`), strict `application/json` `Content-Type` validation (`415`) and JSON syntax checking (`400`) on `POST`/`PUT`/`PATCH /api/*`, security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), `X-Response-Time-Ms` latency telemetry, and `GET /api/docs` for a structured OpenAPI `3.0.3` JSON summary of all endpoints.

### SQLite Database Schema (6 Tables)
- `quiz_results`: Stores Phishing Simulator attempts, quiz scores, and timestamps.
- `security_events`: High-speed SOC incident log queue with severity classification (`Low`, `Medium`, `High`, `Critical`) and triage status (`Open`, `Investigating`, `Reviewed`).
- `ctf_challenges`: Cryptographic challenge descriptions, difficulty ratings, point values, and SHA-256 flag hashes.
- `ctf_scores`: Captures verified flag submissions and user scoreboard XP.
- `simulation_results`: Audit history of Attack & Defense scenario runs and defensive outcomes.
- `ctf_arena_progress`: Solved React CTF Arena challenges and cumulative score.

### 🔌 Complete REST API Reference & Sample JSON Payloads

#### 1. System Health Check & OpenAPI Documentation
* **Endpoint:** `GET /api/health`
* **Response (200 OK):**
```json
{
  "status": "online",
  "service": "CyberFortress Sentinel",
  "version": "1.0"
}
```

* **Endpoint:** `GET /api/docs` *(Structured OpenAPI 3.0.3 JSON Summary)*
* **Response (200 OK):**
```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "CyberFortress Sentinel API",
    "version": "1.0.0"
  },
  "endpoint_count": 20,
  "paths": {
    "/api/health": { "get": { "summary": "Sentinel system health check" } },
    "/api/docs": { "get": { "summary": "Structured OpenAPI 3.0 endpoint summary" } }
  }
}
```

---

#### 2. Attack & Defense Simulator (PRD Feature 2)
* **Endpoint:** `GET /api/simulation/scenarios`
* **Response (200 OK):**
```json
{
  "status": "success",
  "count": 4,
  "scenarios": [
    {
      "id": "phishing_incident",
      "title": "Phishing Incident",
      "category": "Social Engineering",
      "severity": "High",
      "target": "Corporate Finance Department (user@organization.corp)",
      "attacker_activities": [
        "Adversary registers look-alike typo-squatted domain",
        "Crafts high-urgency email claiming pending financial account suspension",
        "Embeds credential harvesting URL pointing to 198.51.100.12",
        "Attempts to harvest employee Active Directory and bank credentials"
      ],
      "defenses": [
        {
          "id": "email_filtering",
          "title": "Advanced SPF/DKIM/DMARC Email Filtering",
          "effective": true,
          "explanation": "DMARC policy rejected the spoofed email at the gateway."
        }
      ]
    }
  ]
}
```

* **Endpoint:** `POST /api/simulation/run`
* **Request Body:**
```json
{
  "scenario_id": "weak_password",
  "defense_id": "account_lockout"
}
```
* **Response (200 OK) — Automatically logs high-severity event to `security_events`:**
```json
{
  "status": "success",
  "simulation_id": 1,
  "scenario": {
    "id": "weak_password",
    "title": "Weak Password Attack (Brute Force / Dictionary)",
    "category": "Credential Access"
  },
  "defense": {
    "id": "account_lockout",
    "title": "Account Lockout & Rate Limiting Policy",
    "effective": true
  },
  "outcome": "Mitigated",
  "is_mitigated": true,
  "stages": [
    { "stage": 1, "title": "Target Reconnaissance", "defender_status": "Baseline traffic monitoring active." },
    { "stage": 2, "title": "Attack Ingress & Delivery", "defender_status": "Rate limiter active." },
    { "stage": 3, "title": "Detection & Telemetry Analysis", "defender_status": "Anomaly logged." },
    { "stage": 4, "title": "Defensive Countermeasure Execution", "defender_status": "Account locked." },
    { "stage": 5, "title": "Final Engagement Outcome", "defender_status": "Attack aborted." }
  ],
  "soc_event_logged": {
    "event_id": 10,
    "event_type": "Simulation: Weak Password Attack (Brute Force / Dictionary)",
    "severity": "High",
    "event_status": "Reviewed"
  },
  "xp_awarded": 20
}
```

* **Endpoint:** `GET /api/simulation/history?limit=5`
* **Response (200 OK):**
```json
{
  "status": "success",
  "count": 1,
  "history": [
    {
      "simulation_id": 1,
      "scenario_type": "Weak Password Attack (Brute Force / Dictionary)",
      "selected_defense": "Account Lockout & Rate Limiting Policy",
      "simulation_outcome": "Mitigated",
      "completion_date": "2026-11-23 19:48:41"
    }
  ]
}
```

---

#### 3. MFA Demonstration (PRD Feature 4)
* **Endpoint:** `GET /api/mfa/methods`
* **Response (200 OK):**
```json
{
  "status": "success",
  "methods": [
    {
      "id": "totp",
      "name": "Time-based One-Time Passcode (TOTP)",
      "factor_type": "Possession",
      "security_rating": "High",
      "recommended": true
    },
    {
      "id": "fido2",
      "name": "FIDO2 / WebAuthn Hardware Security Key",
      "factor_type": "Possession",
      "security_rating": "Maximum",
      "recommended": true
    }
  ],
  "authentication_factors": [
    { "factor": "Knowledge", "description": "Something You Know" },
    { "factor": "Possession", "description": "Something You Have" },
    { "factor": "Inherence", "description": "Something You Are" }
  ]
}
```

* **Endpoint:** `POST /api/mfa/login` *(Step 1: Primary Authentication with Live Demo OTP Hint)*
* **Request Body:**
```json
{
  "username": "analyst",
  "password": "CyberFortress2026!"
}
```
* **Response (200 OK):**
```json
{
  "status": "success",
  "requires_mfa": true,
  "session_id": "2f3ebc2b-8b50-4c24-be2b-c3f9952010c8",
  "demo_otp": "208031",
  "demo_otp_hint": "🔑 [LIVE DEMO OTP]: 208031 (Valid for 5 minutes. Enter this code in Step 2 to verify possession factor)",
  "presentation_helper": {
    "otp_code": "208031",
    "instructions": "For live classroom/evaluator demonstration: Copy '208031' into the OTP input field to simulate virtual authenticator token verification.",
    "expires_in_seconds": 300,
    "test_account": "analyst"
  },
  "step": 1,
  "message": "Primary credentials verified. Step 2 required: Enter 6-digit virtual authenticator code (208031).",
  "user": {
    "username": "analyst",
    "role": "Senior Security Operations Analyst",
    "email": "analyst@cyberfortress.org"
  }
}
```

* **Endpoint:** `POST /api/mfa/verify` *(Step 2: Secondary OTP Validation)*
* **Request Body:**
```json
{
  "session_id": "2f3ebc2b-8b50-4c24-be2b-c3f9952010c8",
  "otp_code": "208031"
}
```
* **Response (200 OK):**
```json
{
  "status": "success",
  "verified": true,
  "access_granted": true,
  "message": "Authentication handshake complete. Zero Trust compliance achieved.",
  "factors_validated": [
    "Factor 1: Password (Knowledge)",
    "Factor 2: Time-based One-Time Passcode (Possession)"
  ],
  "xp_awarded": 15
}
```

* **Endpoint:** `POST /api/mfa/compare` *(Supports `phishing_breach`, `credential_stuffing`, `session_hijacking`)*
* **Request Body:**
```json
{
  "attack_vector": "phishing_breach"
}
```
* **Response (200 OK):**
```json
{
  "status": "success",
  "comparison": {
    "vector_name": "Phishing Credential Harvester",
    "without_mfa": {
      "outcome": "CRITICAL COMPROMISE",
      "protected": false
    },
    "with_mfa": {
      "outcome": "ATTACK THWARTED",
      "protected": true
    }
  },
  "key_takeaway": "Multi-Factor Authentication stops up to 99.9% of automated credential attacks."
}
```

---

#### 4. Phishing Awareness Quiz (PRD Feature 1)
* **Endpoint:** `POST /api/quiz/submit` *(Scores `< 60` automatically log a `Medium` SOC alert and include `event_id` + `soc_event_logged`)*
* **Request Body:**
```json
{
  "quiz_type": "phishing_awareness",
  "score": 90
}
```
* **Response (201 Created):**
```json
{
  "status": "success",
  "result_id": 1,
  "quiz_type": "phishing_awareness",
  "score": 90,
  "passed": true,
  "message": "Quiz result successfully recorded in database."
}
```

* **Endpoint:** `GET /api/quiz/results?limit=5`
* **Response (200 OK):**
```json
{
  "status": "success",
  "count": 1,
  "statistics": {
    "total_attempts": 1,
    "average_score": 90.0,
    "best_score": 90
  },
  "results": [
    {
      "result_id": 1,
      "quiz_type": "phishing_awareness",
      "score": 90,
      "completion_date": "2026-11-23 19:48:41"
    }
  ]
}
```

---

#### 5. Password Security Checker (PRD Feature 3 — Zero-Storage Policy)
* **Endpoint:** `POST /api/password/check`
* **Request Body:**
```json
{
  "password": "River!Cloud7-Mango-Security"
}
```
* **Response (200 OK) — Strict Zero-Storage Compliance Confirmed:**
```json
{
  "status": "success",
  "metrics": {
    "length": 27,
    "entropy_bits": 177.3,
    "character_pool": 95,
    "strength_level": "Very Strong",
    "estimated_crack_time": "Centuries (Computationally Infeasible with modern hardware)",
    "is_common_password": false
  },
  "criteria": {
    "has_lowercase": true,
    "has_uppercase": true,
    "has_digits": true,
    "has_special": true,
    "meets_recommended_length": true
  },
  "compliance": {
    "zero_storage_policy": true,
    "persisted_to_disk": false,
    "logged_to_server": false,
    "evaluated_in_memory": true,
    "policy_standard": "PRD (2).txt Sections 3.3 & 8"
  },
  "feedback": [
    "Excellent entropy and length. Exceptional resilience against brute-force."
  ],
  "suggestions": []
}
```

---

#### 6. Mini SOC Dashboard Data Layer (PRD Feature 5)
* **Endpoint:** `GET /api/soc/events?severity=High&status=Open&limit=5`
* **Response (200 OK):**
```json
{
  "status": "success",
  "total": 3,
  "returned": 3,
  "events": [
    {
      "event_id": 1,
      "event_type": "Brute Force Login Attempt",
      "severity": "High",
      "description": "47 failed SSH login attempts detected from 185.220.101.42 on auth-gateway-01.",
      "event_status": "Open",
      "timestamp": "2026-11-23 19:00:00"
    }
  ]
}
```

* **Endpoint:** `GET /api/soc/stats`
* **Response (200 OK):**
```json
{
  "status": "success",
  "metrics": {
    "total_events": 11,
    "open_events": 4,
    "investigating_events": 3,
    "reviewed_events": 4,
    "high_critical_count": 6
  },
  "chart_data": {
    "severity_distribution": {
      "Critical": 3,
      "High": 4,
      "Medium": 3,
      "Low": 1
    }
  }
}
```

* **Endpoint:** `GET /api/soc/timeline?granularity=hour&limit=24` *(Time-series alert counts by `hour` or `day`)*
* **Response (200 OK):**
```json
{
  "status": "success",
  "granularity": "hour",
  "count": 1,
  "timeline": [
    {
      "bucket": "2026-11-26 18:00",
      "total": 11,
      "critical": 3,
      "high": 4,
      "medium": 3,
      "low": 1
    }
  ],
  "chart_data": {
    "labels": ["2026-11-26 18:00"],
    "datasets": {
      "total": [11],
      "critical": [3],
      "high": [4],
      "medium": [3],
      "low": [1]
    }
  }
}
```

* **Endpoint:** `PATCH /api/soc/events/1`
* **Request Body:**
```json
{
  "event_status": "Reviewed"
}
```
* **Response (200 OK):**
```json
{
  "status": "success",
  "event": {
    "event_id": 1,
    "event_status": "Reviewed"
  },
  "message": "Security event 1 status changed to 'Reviewed'."
}
```

* **Endpoint:** `POST /api/soc/events`
* **Request Body:**
```json
{
  "event_type": "Anomalous Outbound Beacon",
  "severity": "High",
  "description": "Outbound TCP session to 198.51.100.22 on port 4444.",
  "event_status": "Open"
}
```
* **Response (201 Created):**
```json
{
  "status": "success",
  "event_id": 12,
  "message": "Security event logged successfully."
}
```

---

#### 7. CTF Challenges Arena (PRD Feature 6)
* **Endpoint:** `GET /api/ctf/challenges`
* **Response (200 OK) — Plaintext Flags & Flag Hashes Stripped:**
```json
{
  "status": "success",
  "count": 4,
  "challenges": [
    {
      "challenge_id": 1,
      "challenge_title": "Phishing Header Analysis",
      "description": "Inspect SPF and Return-Path headers to identify the spoofed domain.",
      "difficulty": "Easy",
      "points": 100,
      "hint": "Compare From header against Return-Path.",
      "is_solved": false
    }
  ]
}
```

* **Endpoint:** `POST /api/ctf/submit` *(Rate-limited after 5 failed attempts/60s; prevents duplicate point awards when `already_solved: true`)*
* **Request Body:**
```json
{
  "challenge_id": 1,
  "flag": "FLAG{sp00f3d_r3turn_p4th}"
}
```
* **Response (200 OK):**
```json
{
  "status": "success",
  "correct": true,
  "points_awarded": 100,
  "challenge_title": "Phishing Header Analysis",
  "message": "Correct flag! 100 points awarded."
}
```

* **Endpoint:** `GET /api/ctf/stats`
* **Response (200 OK):**
```json
{
  "status": "success",
  "metrics": {
    "total_score": 100,
    "challenges_solved": 1,
    "total_challenges": 4,
    "completion_rate": 25.0
  }
}
```
# 1. (Optional) Install dependencies
pip install -r requirements.txt

# 2. Run the Sentinel server
python app.py
```
Open your browser and navigate to:
**[http://127.0.0.1:5000/](http://127.0.0.1:5000/)**

---

## 🧪 Automated System Verification

CyberFortress includes an automated test suite verifying all routes, APIs, and database transactions:
```bash
python test_platform.py
```
**Test Results:**
- 7 / 7 HTML Page Routes (200 OK)
- 10 / 10 REST API Endpoints
- 6 / 6 SQLite Database Tables
- **Total: 20 / 20 Platform Tests Passed**, plus **46 / 46 Backend Tests Passed**

---

## 📂 Project Directory Structure

```text
CyberFortress/
├── css/
│   └── style.css            # Global CSS variables, reset, components, layout, responsiveness
├── js/
│   ├── main.js              # Vanilla JS engine: mobile nav, system clock, entropy evaluator
│   ├── attack-defense.js    # Kill-chain progression & defense simulation controller
│   ├── soc-dashboard.js     # Legacy SOC helper script
│   └── ctf-challenges.js    # CTF puzzle renderer, Caesar cipher tool, flag validator
├── index.html               # Main landing portal linking all 6 modules
├── password-checker.html    # Feature 3: Password Security Checker & Entropy Evaluator
├── phishing-simulator.html  # Feature 1: Phishing Awareness Simulator & Email Triage
├── mfa-demo.html            # Feature 4: Multi-Factor Authentication step-by-step demo
├── attack-defense.html      # Feature 2: Attack & Defense Kill-Chain Simulator
├── soc-dashboard.html       # Feature 5: Mini SOC Incident Monitoring Dashboard
├── ctf-challenges.html      # Feature 6: CyberFortress CTF Challenges Arena
├── db.py                    # SQLite database manager used by the Flask app
├── schema.sql               # SQLite schema
├── routes/                  # Flask API blueprints
├── src/                     # React/TypeScript SOC and CTF source
├── dist/                    # Built SOC/CTF pages served by Flask
├── app.py                   # Python Flask application & REST API server
├── test_platform.py         # Automated end-to-end verification test suite
├── run_cyberfortress.bat    # Windows one-click launch script
├── cyberfortress.db         # SQLite database file
├── MEMBER1.MD               # Member 1 task delivery report
├── MEMBER2.MD               # Member 2 backend and database delivery report
├── MEMBER3.MD               # Member 3 SOC dashboard, CTF challenges & test report
├── PRD (2).txt              # Official Product Requirements Document
└── README.md                # Project documentation & execution guide
```
