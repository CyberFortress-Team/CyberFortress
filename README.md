# CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform

> **Project Type:** ICT Semester Project  
> **Academic Program:** BS Cybersecurity — First Semester  
> **Document Reference:** [PRD (2).txt](file:///C:/Users/DELL/Desktop/CyberFortress/CyberFortress/PRD%20(2).txt)  
> **Technology Stack:** HTML5, CSS3, Vanilla JavaScript, Python Flask, SQLite3, Chart.js  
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
| **Member 2** | Backend Developer & Database Manager | Backend server, database schema, simulation logic, and API validation | Flask Server (`app.py`), SQLite Database (`database.py`, `cyberfortress.db`), Attack & Defense Engine (`/api/attack-defense/simulate`), MFA Verification API |
| **Member 3** | SOC Dashboard, CTF & Integration Developer | Incident monitoring, data visualization, CTF challenges, and testing | Mini SOC Dashboard (`soc-dashboard.html`, Chart.js), CTF Arena (`ctf-challenges.html`), Caesar Cipher Tool, Test Suite (`test_platform.py`) |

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
- Live API verification against `/api/mfa/verify` and SOC telemetry dispatch.

### 5. Mini SOC Incident Monitoring Dashboard (`soc-dashboard.html`)
- Real-time SOC metrics ribbon (Total Events, High/Critical Alerts, Investigating, Reviewed).
- Interactive Chart.js visualizations:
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

Conforming strictly to **PRD Section 8**, the database `cyberfortress.db` contains 5 relational tables:
1. `quiz_results` — Stores phishing quiz scores, questions count, and timestamps.
2. `security_events` — Central SOC audit log capturing attacks, scans, and simulated telemetry.
3. `ctf_challenges` — Puzzle repository with difficulty, hints, points, and flags.
4. `ctf_scores` — Student progress, captured flags, and awarded points.
5. `simulation_results` — Audit trail of attack & defense scenarios and selected countermeasures.

---

## 🚀 How to Run CyberFortress

### Option 1: Quick Launch Script (Windows)
Double-click `run_cyberfortress.bat` in the project root folder.

### Option 2: Command Line (Python)
Ensure Python 3 is installed:
```bash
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
- 5 / 5 SQLite Database Tables
- **Total: 26 / 26 Tests Passed (100% Success)**

---

## 📂 Project Directory Structure

```text
CyberFortress/
├── css/
│   └── style.css            # Global CSS variables, reset, components, layout, responsiveness
├── js/
│   ├── main.js              # Vanilla JS engine: mobile nav, system clock, entropy evaluator
│   ├── attack-defense.js    # Kill-chain progression & defense simulation controller
│   ├── soc-dashboard.js     # Chart.js initialization & SOC incident filtering/triage
│   └── ctf-challenges.js    # CTF puzzle renderer, Caesar cipher tool, flag validator
├── index.html               # Main landing portal linking all 6 modules
├── password-checker.html    # Feature 3: Password Security Checker & Entropy Evaluator
├── phishing-simulator.html  # Feature 1: Phishing Awareness Simulator & Email Triage
├── mfa-demo.html            # Feature 4: Multi-Factor Authentication step-by-step demo
├── attack-defense.html      # Feature 2: Attack & Defense Kill-Chain Simulator
├── soc-dashboard.html       # Feature 5: Mini SOC Incident Monitoring Dashboard
├── ctf-challenges.html      # Feature 6: CyberFortress CTF Challenges Arena
├── database.py              # SQLite Database initializer & schema manager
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
