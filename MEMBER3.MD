# MEMBER 3 — SOC Dashboard, CTF & Integration Developer

**Project Name:** CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform  
**Academic Program:** BS Cybersecurity — First Semester (ICT Semester Project)  
**Source:** PRD (2).txt (Section 6)  
**Role:** SOC Dashboard, CTF & Integration Developer  
**Status:** Completed Mini SOC Dashboard, Chart.js Telemetry, CTF Arena & Automated Test Suite  

---

## 1. Primary Responsibility
Security monitoring, CTF challenge design, data visualization, and application integration testing using **HTML, CSS, JavaScript, Chart.js, SQLite, and Python**.

---

## 2. Completed Assigned Tasks & Deliverables

1. [x] **Mini SOC Incident Monitoring Dashboard (`soc-dashboard.html`, `js/soc-dashboard.js`):**
   - Real-time stats ribbon: Total Events, High/Critical Incidents, Investigating, Reviewed.
   - Security event log table with columns for Event ID, Timestamp, Type, Severity, Source IP, Target Service, Status, and Actions.
   - Interactive severity filter (Critical, High, Medium, Low) and status filter (Open, Investigating, Reviewed).
   - Incident investigation modal enabling analysts to triage alerts (`Open` -> `Investigating` -> `Reviewed`) in SQLite.
   - "Trigger Mock Alert" simulation button for live analyst training.

2. [x] **Chart.js Security Data Visualizations:**
   - **Severity Distribution Chart:** Interactive Doughnut chart color-coded by threat severity.
   - **Incident Category Timeline:** Horizontal bar chart displaying frequency distribution across attack vectors.

3. [x] **CyberFortress CTF Challenges Arena (`ctf-challenges.html`, `js/ctf-challenges.js`):**
   - 4 beginner-friendly Capture The Flag challenges:
     1. *Operation Spoofed Mail: Header Forensics* (100 PTS, Easy)
     2. *Entropy Vault: Password Complexity* (150 PTS, Easy)
     3. *Ancient Shift: Caesar Cipher Decoding* (200 PTS, Medium)
     4. *Log Forensics: SQL Injection Infiltration* (250 PTS, Hard)
   - Dynamic hint accordions and progressive score tracker.
   - Flag submission form with real-time feedback and SQLite progress recording.

4. [x] **Interactive Caesar Cipher Decoder Workbench:**
   - In-browser cryptography decryption utility with shift key slider (1-25).
   - Real-time ASCII character shifting enabling users to solve Challenge 3 on-screen.

5. [x] **Cross-Module Telemetry Integration:**
   - Phishing quiz completions, attack simulations, MFA failures, and CTF flag solves dispatch audit events to the Mini SOC.

6. [x] **End-to-End Automated Test Suite (`test_platform.py`):**
   - Comprehensive test suite covering 26 verification cases:
     - 7/7 HTML page routes (200 OK).
     - 10/10 REST API endpoints.
     - 5/5 SQLite database table schemas and data transactions.
   - Verification result: **26 / 26 Tests Passed (100% Success)**.

---

## 3. Technologies
- HTML5 / CSS3 / Vanilla JavaScript
- Chart.js (Interactive Data Visualization)
- Python Flask REST Integration
- SQLite3 Database
