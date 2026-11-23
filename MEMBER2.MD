# MEMBER 2 — Backend Developer & Database Manager

**Project Name:** CyberFortress  
**Source:** PRD (2).txt (Sections 6 & 9)  
**Role:** Backend Developer & Database Manager  

---

## 1. Primary Responsibility
Backend functionality and database integration.

---

## 2. Assigned Tasks (PRD Section 6)
1. Set up the Flask application.
2. Develop the backend routes.
3. Implement the Attack & Defense Simulator logic.
4. Implement the MFA Demonstration logic.
5. Create and configure the SQLite database.
6. Connect frontend forms to backend routes.
7. Implement answer validation.
8. Manage appropriate database records.
9. Handle errors and backend validation.

---

## 3. Technologies
- Python
- Flask
- SQLite
- JavaScript integration

---

## 4. Deliverables
- Flask backend.
- Database structure.
- Attack & Defense Simulator functionality.
- MFA Demonstration functionality.
- Backend validation.
- Database integration.

---

## 5. Phased Work Breakdown (Development Roadmap)

### Phase 1 — Project & Server Setup
* **Mapped Task:** Task 1 (Set up the Flask application)
* **Scope & Key Activities:**
  - Configure the Python environment and install required dependencies (`Flask`, etc.).
  - Establish the backend directory layout and organize route modules.
  - Initialize the Flask application instance, configure CORS, and configure port `5000`.
  - Implement server entry point (`app.py`) and a system health check endpoint (`GET /api/health`).
* **Phase Deliverable:** Operational Flask server skeleton running without errors.

---

### Phase 2 — Database Schema & Data Layer Setup
* **Mapped Tasks:** Task 5 (Create and configure the SQLite database), Task 8 (Manage appropriate database records)
* **Scope & Key Activities:**
  - Design and implement the SQLite database schema according to PRD Section 8.
  - Create the 5 core tables:
    1. `quiz_results` (Phishing Awareness quiz scores)
    2. `security_events` (Simulated SOC alerts and logs)
    3. `ctf_challenges` (Challenge metadata and flag hashes)
    4. `ctf_scores` (User CTF submissions and score tracking)
    5. `simulation_results` (Attack & Defense scenario outcomes)
  - Create database connection helpers with proper resource closing.
  - Seed initial baseline data for CTF challenges and sample SOC security events.
* **Phase Deliverables:** Initialized SQLite database (`schema.sql` / `db.py`) with complete tables and baseline seed data.

---

### Phase 3 — Core Feature & Simulation Logic Development
* **Mapped Tasks:** Task 3 (Implement Attack & Defense Simulator logic), Task 4 (Implement MFA Demonstration logic)
* **Scope & Key Activities:**
  - **Attack & Defense Simulator (Feature 2):**
    - Build state machine logic for 4 predefined attack scenarios:
      1. *Phishing Incident*
      2. *Weak Password Attack (Brute Force / Dictionary)*
      3. *Unauthorized Login Attempt*
      4. *Basic Network Intrusion Scenario*
    - Implement stage progression, evaluate selected defensive controls, and calculate final mitigation outcomes.
  - **MFA Demonstration (Feature 4):**
    - Implement simulated primary authentication check (demo credentials).
    - Implement secondary verification step with time-sensitive One-Time Password (OTP) generation and validation.
    - Provide comparative logic demonstrating account security with vs. without MFA.
* **Phase Deliverables:** Functional Python simulation logic for both Attack & Defense Simulator and MFA Demonstration.

---

### Phase 4 — Backend Routes & REST API Implementation
* **Mapped Tasks:** Task 2 (Develop backend routes), Task 7 (Implement answer validation), Task 8 (Manage database records)
* **Scope & Key Activities:**
  - Develop and test REST API endpoints:
    - `POST /api/simulation/run` — Run attack scenario and evaluate defenses.
    - `GET /api/simulation/history` — Fetch previous simulation records.
    - `POST /api/mfa/login` — Check primary credentials and initiate MFA challenge.
    - `POST /api/mfa/verify` — Validate submitted 6-digit OTP code.
    - `POST /api/quiz/submit` — Record Phishing Quiz submission and calculate score.
    - `GET /api/soc/events` & `GET /api/soc/stats` — Serve security events and stats for Member 3's Mini SOC Dashboard.
    - `POST /api/ctf/submit` — Validate submitted CTF flags against secure SHA-256 hashes and award points.
  - Implement database query handlers to persist simulation results, quiz scores, and CTF progress.
* **Phase Deliverables:** Complete set of working, documented RESTful API endpoints.

---

### Phase 5 — Cross-Member Integration & Data Pipeline
* **Mapped Tasks:** Task 6 (Connect frontend forms to backend routes), Task 8 (Manage database records)
* **Scope & Key Activities:**
  - **Member 1 Integration (Frontend):** Connect frontend forms, buttons, and simulation UI components to Flask endpoints via asynchronous `fetch` requests.
  - **Member 3 Integration (SOC & CTF):**
    - Automatically emit a new security event into `security_events` whenever an Attack & Defense simulation is executed, ensuring Member 3's Mini SOC Dashboard updates dynamically.
    - Connect Member 3's CTF challenge interface to the backend `/api/ctf/submit` validation route.
* **Phase Deliverable:** Fully integrated data flow connecting frontend UI, backend services, SQLite, and SOC dashboard.

---

### Phase 6 — Error Handling, Validation & Security Hardening
* **Mapped Tasks:** Task 9 (Handle errors and backend validation)
* **Scope & Key Activities:**
  - Implement comprehensive server-side input sanitization and payload validation.
  - Enforce parameterized SQL queries (`?`) across all database operations to eliminate SQL injection vulnerabilities.
  - Enforce the **Zero-Storage Policy** for the Password Security Checker (PRD Section 3.3 & Section 8): guarantee entered passwords are never saved to SQLite or exposed in logs.
  - Implement standardized JSON error handling for HTTP `400 Bad Request`, `404 Not Found`, and `500 Internal Server Error`.
* **Phase Deliverable:** Robust backend resilient against malformed inputs and common vulnerabilities.

---

### Phase 7 — Functional Testing, Documentation & Final Delivery
* **Mapped Scope:** PRD Section 9 (Roadmap), Section 10 (Non-Functional Requirements) & Section 12 (Success Criteria)
* **Scope & Key Activities:**
  - Execute end-to-end functional testing of all API routes, edge cases, and simulation flows.
  - Verify database transaction integrity and data consistency across all 5 tables.
  - Author backend API documentation, setup instructions, and database schemas for the project README.
  - Collaborate with Member 1 and Member 3 for the final integrated platform presentation and demonstration.
* **Phase Deliverables:** Thoroughly tested backend, complete API documentation, and presentation readiness.
