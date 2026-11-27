# MEMBER 2 — Backend Developer & Database Manager

**Project Name:** CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform  
**Academic Program:** BS Cybersecurity — First Semester (ICT Semester Project)  
**Source:** PRD (2).txt (Section 6)  
**Role:** Backend Developer & Database Manager  
**Status:** Completed Flask Backend Server, SQLite Database Integration & Simulation APIs  

---

## 1. Primary Responsibility
Backend functionality, REST API architecture, and database integration using **Python, Flask, and SQLite**.

---

## 2. Completed Assigned Tasks & Deliverables

1. [x] **Flask Application Architecture (`app.py`):**
   - Central application router serving all HTML pages and static assets without Vite/Node dependencies.
   - Clean route handlers: `/`, `/password-checker`, `/phishing-simulator`, `/mfa-demo`, `/attack-defense`, `/soc-dashboard`, `/ctf-challenges`.
   - JSON REST API endpoints with robust error handling and status codes.

2. [x] **SQLite Database Schema & Seeding (`database.py`, `cyberfortress.db`):**
   - Implemented all 5 PRD Section 8 database tables:
     - `quiz_results`: Storing quiz type, score, total questions, details, and completion timestamp.
     - `security_events`: SOC telemetry incident records with severity, type, source IP, target service, and investigation status.
     - `ctf_challenges`: Puzzle database with difficulty, category, points, hint, flag, and educational explanation.
     - `ctf_scores`: Gamified score tracking and solved flag records linked via foreign keys.
     - `simulation_results`: Audit logging for attack & defense executions with selected controls and outcomes.
   - Initial seed data for realistic security events and CTF challenges.

3. [x] **Attack & Defense Simulator Engine (`/api/attack-defense/simulate`):**
   - Real-time simulation processing for 4 attack vectors:
     - Weak password brute force (mitigated by Fail2ban rate limiting or MFA).
     - Phishing infiltration (mitigated by Secure Email Gateway filter).
     - Stolen credential login (mitigated by Multi-Factor Authentication).
     - Stealth SYN port scan (mitigated by Stateful Firewall).
   - Records simulation outcome into `simulation_results`.
   - Automatically dispatches cross-module security telemetry into `security_events` table for SOC analysts.

4. [x] **MFA Demonstration Logic (`/api/mfa/verify`):**
   - Validates OTP verification requests.
   - Generates audit trails in `security_events` (logging authentication success or suspicious unauthorized attempts).

5. [x] **Zero-Storage Password Security Checker API (`/api/check-password`):**
   - Calculates character pool, Shannon entropy bits, length checks, and common dictionary pattern rejection.
   - Returns crack time estimates and grading (`emerald`, `amber`, `danger`).
   - Strict privacy compliance: raw passwords are never persisted to SQLite or written to logs.

6. [x] **Backend Validation & Form Integration:**
   - Phishing quiz submission endpoint (`/api/phishing/submit`).
   - Incident triage status updater (`POST /api/soc/events/<id>/status`).
   - CTF flag validator (`POST /api/ctf/submit`).

---

## 3. Technologies
- Python 3
- Flask
- SQLite3
- JSON REST APIs
