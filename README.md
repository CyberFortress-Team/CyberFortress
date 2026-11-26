# CyberFortress Sentinel — Interactive Cybersecurity Platform

> **Category:** ICT / Cybersecurity Education  
> **Brand & Design:** Inspired by QueryTel Sentinel & Reference UI  
> **Platform:** React 19 + TypeScript + Vite + Tailwind CSS  

---

## 🚀 Running the Prototype Locally

The prototype server is running live at:
**[http://localhost:5173/](http://localhost:5173/)**

To run or rebuild manually:
```bash
# Start development server
npm run dev

# Build production bundle
npm run build

# Preview production build
npm run preview
```

---

## 🛡️ Prototype Feature Highlights

### 1. Sentinel Command Center Dashboard (Pixel-Matched to Reference UI)
- **Top Metric Status Ribbon:**
  - `Global Cyber Risk` (14 Low Threat) with circular progress meter
  - `MTTD` & `MTTR` (0 min)
  - `KILL CHAIN: NONE`
  - `DEBT: 0`
  - `IDENTITY RISK: LOW (0 fails)`
  - `AI SHIELD: ACTIVE`
  - `BLOCKED: 42,887` & `CASES: 0`
- **Secondary Stat Cards Row:**
  - `Security Events` (46,954, +12%)
  - `Critical Issues` (752, -2%)
  - `Warnings` (2,566, +5%)
  - `Normal Ops` (42,887, OK)
  - `IPS Attacks` (1,773, ACTIVE)
  - `Auth Failures` (34, MONITOR)
  - `App Control` (507, SCANNING)
- **Central Analytics Grid:**
  - **Threat Landscape:** Segmented Donut Chart showing 46.2k total events across Operational, Critical, and Warning thresholds
  - **Attack Vectors:** Vertical bar chart comparing IPS, SSL, DNS, Auth, and App incidents
  - **Top Egress Destinations:** Radial ring breakdown with 44.4k total events (AU, CA, DE, GB, IE, IN, NL, PK, SG, US)
  - **Most Active Firewall:** Magenta/pink frequency distribution chart peaking at 14.8k req/sec
  - **Infrastructure Health:** Real-time node monitors for Edge Gateway, DPI Inspection Cluster, Core Vault, and Standby Failover
- **Advanced Temporal Intelligence:**
  - Smooth multi-layer SVG wave area chart tracking 6-hour threat trends (4:00 to 10:00) with interactive hover crosshairs
- **Neural Awareness & L7 Inspection:**
  - Live AI quote card, 99.2% stable system entropy bar
  - Working `>_ CONSOLE` button opening an interactive diagnostic terminal
  - Working `AUDIT >` button opening a NIST SP 800-53 / ISO 27001 compliance audit modal

### 2. Featured Interactive Demo Module: Phishing Awareness Simulator (PRD Feature 1)
- **Simulated Corporate Inbox:**
  - 6 realistic scenarios: Urgent 365 Account Suspension, Legitimate GitHub CVE Advisory, CEO Gift Card BEC Scam, HR Benefits Phish, Google Workspace Sign-In, and DHL Package Delivery Trojan
- **Live Forensic Inspection:**
  - Header inspection (SPF, DKIM, Sender domain typosquatting)
  - Safe Link Sandbox: Hovering over action buttons reveals real hidden target URLs in real-time
- **Gamified Scoring:**
  - Classify as "Mark Legitimate" or "Report as Phishing"
  - Instant pedagogical feedback card with indicator breakdown and defensive takeaways
  - Confetti celebration, +50 XP reward, and live accuracy score updates that reflect on the Sentinel Dashboard!

### 3. Future Roadmap Modules ("Coming Soon")
- **Attack & Defense Simulator:** Interactive WAF mitigation toggle teaser
- **Password Security Checker:** Real-time client-side entropy strength meter teaser
- **MFA Demonstration Hub:** TOTP and FIDO2 authentication comparison preview
- **Mini SOC Console & Incident Response:** SIEM event logs and containment playbook
- **CTF Challenge Arena:** Flag submission sandbox with immediate feedback
- **Learning Center:** CIA Triad and verifiable academic certificate preview
- **Early Access Notification Form:** Working subscriber simulation for students and evaluators

### 4. Interactive AI Quick Copilot (Ctrl+K / ⌘K)
- Autonomous cybersecurity assistant with instant queries for threat analysis, phishing detection indicators, and kill chain definitions.

---

## 🎓 Recommended Presentation Flow for Your Teacher / Mam

1. **Start on Landing View:** Click "Landing View" in the top bar to show the cinematic hero with animated cyber fortress logo, "Defend the Digital World" headline, and the 6+1 modular architecture.
2. **Switch to Sentinel Dashboard:** Click "Explore CyberFortress Sentinel" to reveal the full-fledged SOC command center matching your reference UI.
3. **Showcase AI Copilot & Terminal:**
   - Click `QUICK COPILOT` (or press `Ctrl+K`) and select *"Explain the Threat Landscape donut chart"*.
   - Click `>_ CONSOLE` under Neural Awareness and type `status` or `scan` to demonstrate live CLI diagnostics.
   - Click `AUDIT >` to show the academic compliance report (Grade AAA).
4. **Demonstrate the Active Phishing Lab:**
   - Click "Launch Demo Lab" (or select Phishing Simulator from the left sidebar).
   - Select the urgent Microsoft email, hover over the action button to demonstrate the hidden typosquatted link `micros0ft-verify.net`.
   - Click **"Report as Phishing"** to trigger the confetti celebration, earn +50 XP, and show the pedagogical feedback card.
   - Return to the dashboard to show that the stats and learning score have updated in real time.
5. **Preview Upcoming Modules:** Click on "Attack & Defense" or "Password Checker" in the sidebar to demonstrate the planned architecture, interactive teaser sandboxes, and early-access roadmap for version 2.0.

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
# Run all 37 unit and integration tests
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

### SQLite Database Schema (5 Core Tables)
- `quiz_results`: Stores Phishing Simulator attempts, quiz scores, and timestamps.
- `security_events`: High-speed SOC incident log queue with severity classification (`Low`, `Medium`, `High`, `Critical`) and triage status (`Open`, `Investigating`, `Reviewed`).
- `ctf_challenges`: Cryptographic challenge descriptions, difficulty ratings, point values, and SHA-256 flag hashes.
- `ctf_scores`: Captures verified flag submissions and user scoreboard XP.
- `simulation_results`: Audit history of Attack & Defense scenario runs and defensive outcomes.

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
