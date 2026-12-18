# CyberFortress — Technical Documentation

**Project:** CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform  
**Course:** Intro to Cyber Security Project, BS Cybersecurity — First Semester  
**Requirements source:** `PRD (2).txt`  
**Motto:** Learn. Simulate. Detect. Defend.

## 1. Overview

CyberFortress is an interactive cybersecurity learning platform. It teaches common threats through safe simulations, feedback, scoring, and a simulated Security Operations Center (SOC), rather than real attacks against external systems.

The six modules are:

1. Phishing Awareness Simulator
2. Attack & Defense Simulator
3. Password Security Checker
4. MFA Demonstration
5. Mini SOC Dashboard
6. CyberFortress CTF Challenges

## 2. Architecture

CyberFortress uses a three-layer architecture.

### Presentation layer

- Core pages use HTML, CSS, and vanilla JavaScript:
  - `index.html`
  - `phishing-simulator.html`
  - `attack-defense.html`
  - `password-checker.html`
  - `mfa-demo.html`
- The Mini SOC Dashboard and CTF Arena use React, TypeScript, and Tailwind CSS components in `src/`, built with Vite into `dist/`.
- Flask serves the core pages and the built SOC/CTF pages.

### Application layer

- Python Flask application in `app.py`.
- Modular route blueprints in `routes/`:
  - `health.py`
  - `simulation.py`
  - `mfa.py`
  - `quiz.py`
  - `password.py`
  - `soc.py`
  - `ctf.py`
  - `audit.py`
  - `rate_limit.py`
- Request validation, JSON error responses, security headers, rate limiting, and audit logging are handled in the backend.

### Data layer

- SQLite database managed by `db.py` and defined in `schema.sql`.
- The database file is created locally as `cyberfortress.db` and is not required to be committed.
- All SQL queries that accept user input use parameterized placeholders.

## 3. Database schema

| Table | Purpose |
|---|---|
| `quiz_results` | Phishing quiz attempts and scores |
| `security_events` | Simulated SOC alerts, severity, status, and timestamps |
| `ctf_challenges` | Seeded backend CTF challenges with SHA-256 flag hashes |
| `ctf_scores` | Completed backend CTF challenges and awarded points |
| `simulation_results` | Attack & Defense scenario outcomes |
| `ctf_arena_progress` | Solved React CTF Arena challenges and cumulative progress |

Passwords entered in the Password Security Checker are evaluated for strength and are not stored in SQLite. Backend CTF flags are stored as SHA-256 hashes, not plaintext.

## 4. API reference

### System

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Service and database health |
| GET | `/api/docs` | API summary |
| GET | `/api/docs/ui` | Browser API explorer |

### Phishing quiz

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/quiz/submit` | Record a phishing quiz score |
| GET | `/api/quiz/results` | Quiz attempts and statistics |

### Attack & Defense simulation

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/simulation/scenarios` | List simulated attack scenarios and defenses |
| POST | `/api/simulation/run` | Run a scenario with a selected defense |
| GET | `/api/simulation/history` | Previous simulation results |

### Password checker

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/password/check` | Evaluate a sample password without storing it |

### MFA demonstration

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/mfa/methods` | Authentication factors and MFA methods |
| GET | `/api/mfa/demo-credentials` | Classroom demonstration accounts |
| POST | `/api/mfa/login` | First factor: demonstration username/password |
| POST | `/api/mfa/verify` | Second factor: simulated one-time code |
| POST | `/api/mfa/compare` | Compare outcomes with and without MFA |

The MFA accounts and one-time codes are for classroom demonstration only. They are not production authentication.

### Mini SOC

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/soc/events` | List/filter simulated security events |
| POST | `/api/soc/events` | Add a simulated security event |
| PATCH | `/api/soc/events/<event_id>` | Update event status |
| GET | `/api/soc/stats` | SOC totals and chart-ready statistics |
| GET | `/api/soc/timeline` | Event counts over time |

### CTF

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/ctf/challenges` | Backend challenges without flag hashes |
| POST | `/api/ctf/submit` | Validate a backend challenge flag |
| GET | `/api/ctf/stats` | Backend CTF score and completion |
| GET | `/api/ctf/arena/progress` | React Arena solved challenges |
| POST | `/api/ctf/arena/solve` | Persist a solved React Arena challenge |
| DELETE | `/api/ctf/arena/progress` | Reset React Arena progress |

## 5. Security controls

- Parameterized SQLite queries to prevent SQL injection.
- JSON content-type and malformed-JSON validation for API writes.
- Maximum request size limit.
- Security response headers, including `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- Per-IP rate limiting on sensitive demonstration endpoints, including MFA and CTF submission.
- Security audit logging for selected errors and failed attempts.
- Zero-storage handling for passwords submitted to the password-checking API.
- SHA-256 hashing for backend CTF flags.
- Flask debug mode is disabled by default and can be enabled only through the `FLASK_DEBUG` environment variable.

All attacks, alerts, accounts, and events are simulated for education. CyberFortress must not be used to attack systems without authorization.

## 6. How to run

Install backend dependencies:

```powershell
pip install -r requirements.txt
```

Build the React SOC/CTF pages:

```powershell
npm install
npm run build
```

Start Flask:

```powershell
python app.py
```

Open:

```text
http://127.0.0.1:5000/
```

For frontend development, `npm run dev` starts the development workflow defined in `scripts/dev.mjs`.

## 7. Testing

Backend tests:

```powershell
python -m unittest tests/test_backend.py
```

Expected result: **46 tests, OK**.

Platform integration test:

```powershell
python test_platform.py
```

Expected result: **20/20 tests passed**.

Frontend checks:

```powershell
npx tsc --noEmit
npm run build
```

## 8. Team responsibilities

| Member | Responsibility |
|---|---|
| Member 1 | Frontend pages, layout, styling, Phishing Simulator and Password Checker interfaces |
| Member 2 | Flask backend, SQLite database, Attack & Defense logic, MFA logic, validation, and frontend-backend integration |
| Member 3 | Mini SOC Dashboard, CTF Arena, simulated events, visualization, integration, and testing |

## 9. Known limitations

- This is an educational simulation, not a production SOC, identity provider, or penetration-testing tool.
- MFA demonstration credentials and codes are intentionally visible for classroom use.
- The React CTF Arena is a client-side learning arena; its challenge data is educational and should not be treated as a secure competition platform.
- SOC events are simulated or generated by CyberFortress modules; the dashboard does not monitor a real network.
