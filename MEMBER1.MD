# MEMBER 1 — Frontend Developer & UI Designer

**Project Name:** CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform  
**Academic Program:** BS Cybersecurity — First Semester (ICT Semester Project)  
**Source:** PRD (2).txt (Section 6: Member 1 Task Distribution, Section 3: Core Features 1 & 3, Section 7: UI Requirements)  
**Role:** Frontend Developer & UI Designer  
**Technology Stack:** HTML5, CSS3, Vanilla JavaScript (Zero external front-end framework dependencies)  
**Status:** Completed All Assigned Tasks & Deliverables  

---

## 1. Primary Responsibility
Website design, visual identity, responsive layouts, and frontend interactive modules using **HTML5, CSS3, and Vanilla JavaScript** (as defined in PRD Section 6).

---

## 2. Completed Assigned Tasks & PRD Requirements Mapping

### 1. [x] Design the CyberFortress Homepage (`index.html`)
- **PRD Section 6 (Task 1) & Section 7 (Main Pages):** Built the central landing experience and primary navigation gateway for all six platform modules, overhauled into a flagship enterprise cyber-defense command center (CrowdStrike / Palantir inspired).
- **Asymmetric 2-Column Command-Center Hero Layout (`55%` Left / `45%` Right, max-width: 1320px):**
  - **Left Column:**
    - Live system status pill: `● DEFENSE READINESS // SYSTEM OPERATIONAL`.
    - Executive Space Grotesk headline: *"Interactive Cyber Attack Detection, Simulation & Awareness Platform"* with tight tracking (`-0.03em`), line-height (`1.08`), and white-to-cyan metallic gradient.
    - Balanced subtitle explaining the educational mission and simulation safety.
    - **Tactile 3-Tier CTA Button Hierarchy:**
      - *Tier 1 Primary:* `Audit Password Security` with cyan-to-blue gradient, sharp specular top highlight, dark bold text (`#04070d`), and animated hover shimmer sweep (`@keyframes shimmer`).
      - *Tier 2 Secondary:* `Explore Phishing Lab` in smoked glass with a 1px cyan border.
      - *Tier 3 Ghost:* `Browse All 6 Modules` in clean muted slate.
    - **Glassmorphic Telemetry Strip:** 3-column status readout with sharp L-shaped cyan corner brackets (`ACTIVE MODULES: 06`, `ENCRYPTION SIM: AES-256 / TOTP`, `THREAT ENGINE: REAL-TIME`).
  - **Right Column (3D Isometric Cyber-Shield & Live Holographic Radar Visual):**
    - Multi-layered SVG + CSS holographic defense graphic in a tilted 3D glass card (`transform: perspective(1000px) rotateY(-8deg) rotateX(4deg)`).
    - Concentric rotating dashed radar rings (`@keyframes radarSpin`, `@keyframes radarSpinReverse`).
    - Rotating conic radar sweep beam and pulsing cyan radar nodes.
    - Central cryptographic holographic cyber-shield emblem with drop-shadow glow and hover pulse.
    - Floating frosted glass micro-cards (`AES-256 ACTIVE`, `0 THREATS DETECTED`, `ENTROPY: 99.8%`) powered by `@keyframes float`.
  - **Animated Perspective Cyber-Grid Floor:**
    - 3D perspective floor grid using CSS `perspective(500px) rotateX(60deg)` with an animated scanline sweep (`@keyframes scanlineSweep`) moving down the screen.
    - Layered volumetric spotlights (`#00f0ff` cyan and `#3b82f6` electric blue) providing depth behind the visual stage.
- **Modern Bento-Grid Module Architecture (`.bento-grid`):**
  - Replaced uniform cards with a 12-column Bento Grid featuring varied spans:
    - *Card 1 (Phishing Simulator - Member 1 Lead):* `span 7` prominent threat analysis hub with domain heuristic chips.
    - *Card 2 (Password Security Checker - Member 1 Lead):* `span 5` entropy formula badge ($H = L \times \log_2(R)$) and client-side privacy guarantee.
    - *Card 3 (MFA Demo):* `span 4` TOTP 30s token cycle preview.
    - *Card 4 (Attack & Defense):* `span 4` MITRE ATT&CK kill-chain and mitigation switches.
    - *Card 5 (Mini SOC Dashboard):* `span 4` real-time IDS event triage and Chart.js streams.
    - *Card 6 (CTF Challenges Arena):* `span 12` flagship command center banner with 4 cyber challenge tracks (Cryptography, Log Forensics, Web Exploitation, Reverse Engineering).
  - Custom SVG cybersecurity icons housed inside glowing icon badges (`.bento-icon-badge`).
  - Interactive cursor spotlight effect: JavaScript `mousemove` tracker updating `--mouse-x` and `--mouse-y` CSS variables to illuminate card borders dynamically.
- **Interactive Password Audit Widget:** Quick client-side credential entropy preview demonstrating instantaneous security feedback.
- **Core Pedagogical Pillars:** Educational framework highlighting Hands-on Attack Analysis, Defense-in-Depth, and Zero-Storage Auditing.

---

### 2. [x] Create the Navigation Bar and Shared Website Layout
- **PRD Section 6 (Task 2) & Section 7 (UI Requirements):**
- **Floating Glassmorphic Navbar (`.navbar`):**
  - Sleek floating rounded-pill design (`margin: 1rem auto; max-width: 1320px; border-radius: 14px; background: rgba(10, 16, 30, 0.75); backdrop-filter: blur(20px); border: 1px solid rgba(255, 255, 255, 0.12);`).
  - Enforced single-line zero-wrapping navigation (`white-space: nowrap`) across all viewport widths.
  - CyberFortress brand identity with glowing shield SVG emblem and version tag (`SENTINEL v1.0`).
  - Fast-action call-to-action launch button (`Launch Checker`).
- **Mobile Navigation Drawer:**
  - Animated hamburger toggle button (`#navToggle`).
  - Sliding drawer with ARIA accessibility tags (`aria-expanded`, `aria-label`).
  - Keyboard `Escape` key and outside-click dismissal event listeners in `js/main.js`.
- **Shared Footer Component:**
  - Standardized project motto: *"Learn. Simulate. Detect. Defend."* (PRD Section 14).
  - Navigation quick links to all 6 modules.
  - Live UTC telemetry clock (`#systemClock` / `#footerClock`) updated every second.

---

### 3. [x] Develop the Phishing Awareness Simulator Interface (`phishing-simulator.html`)
- **PRD Section 3 (Feature 1) & Section 6 (Task 3):**
- **Simulated Webmail Client Interface:**
  - Realistic email viewer displaying sender display name, full sender address, subject line, timestamp, and rich HTML body.
- **4 Realistic Phishing & Legitimate Scenarios:**
  - *Scenario 1 (Microsoft 365 Account Suspension):* Typosquatting domain (`support@micros0ft-verify.net`), false urgency, deceptive URL.
  - *Scenario 2 (Urgent Unpaid Invoice):* Double-extension malicious payload attachment (`Invoice_98231.pdf.exe`).
  - *Scenario 3 (GitHub Security Advisory):* Legitimate communication from verified domain (`support@github.com`).
  - *Scenario 4 (CEO Gift Card BEC Scam):* Social engineering, executive impersonation, urgent request from personal Gmail.
- **Interactive Triage Actions:** Dual decision controls: `Report as Phishing Attempt` and `Mark as Legitimate Email`.
- **Educational Feedback Panel:** Dynamic explanations highlighting suspicious links, domain spoofing, psychological manipulation, and attachment risks.
- **Live Scoring & Progress Tracking:** Real-time awareness score counter (`Score: X / Y (%)`) and scenario navigation controls.
- **Backend Ready:** Integrates with Flask endpoint (`/api/phishing/submit`) for optional recording in the SQLite `quiz_results` table.

---

### 4. [x] Develop the Password Security Checker Interface (`password-checker.html`)
- **PRD Section 3 (Feature 3) & Section 6 (Task 4):**
- **Credential Evaluation Field:**
  - Password input field with live character counter.
  - Show/hide password visibility toggle button with dynamic eye SVG icons.
- **Client-Side Entropy Calculation Engine:**
  - Shannon entropy formula: $H = L \times \log_2(R)$ where $R$ is character pool size (lowercase, uppercase, digits, symbols).
- **Dynamic 4-Tier Strength Indicator:**
  - Visual color states: `Weak` (rose), `Fair` (amber), `Good` (cyan), `Strong` (emerald).
- **GPU Brute-Force Crack Time Estimator:**
  - Real-time resistance calculations against simulated brute-force clusters (from *Instant / <1ms* to *Centuries / Billions of Years*).
- **Interactive Rule Checklist:**
  - Dynamic checkmarks verifying: 12+ characters, uppercase, lowercase, numbers, special symbols, and dictionary exclusion.
- **Preset Helpers:** One-click strong password generator and weak dictionary password test (`password123`).
- **Zero-Storage Privacy Compliance:** Explicit educational banner confirming 100% client-side execution; passwords are never sent to the server, stored in SQLite, or logged (strictly following PRD Section 3 & 8).

---

### 5. [x] Implement Frontend Interactions Using JavaScript (`js/main.js`)
- **PRD Section 6 (Task 5):**
- **Zero-Dependency Architecture:** Pure Vanilla JavaScript (ES6+) with zero bloated libraries or framework overhead.
- **Interactive Modules Implemented:**
  - Dynamic password entropy evaluation and real-time DOM updates.
  - Interactive email scenario triage, feedback rendering, and scoring logic.
  - Mobile drawer toggle with touch and keyboard event management.
  - Live UTC timestamp formatting and ticking telemetry clocks.
  - Cryptographically secure pseudo-random password generator (`crypto.getRandomValues`).
  - REST client fetch helpers for asynchronous communication with Flask backend routes.

---

### 6. [x] Make the Website Responsive
- **PRD Section 6 (Task 6) & Section 10 (Non-Functional Requirements):**
- **Fluid Layouts:** Built with CSS Flexbox and CSS Grid auto-fit/minmax patterns.
- **Standardized Breakpoints:**
  - Mobile handsets (`< 480px`)
  - Tablets / Smaller screens (`< 768px`)
  - Laptops and Desktops (`> 1024px`)
- **Touch Ergonomics:** Tap targets calibrated to &ge; 44px with comfortable padding and mobile-friendly input controls.
- **Cross-Browser Compatibility:** Validated on Chrome, Firefox, Edge, and Safari across mobile and desktop viewports.

---

### 7. [x] Maintain Consistent Colors, Typography, Icons, and Spacing (`CyberFortress/static/css/style.css`, `CyberFortress/css/style.css`)
- **PRD Section 6 (Task 7) & Linear / Vercel / Apple Dark Mode Visual Identity (`?v=elegant`):**
- **1. Calm, High-Taste Color Palette & Soft Borders:**
  - Deep midnight gradient background (`#060913` to `#0b1120`) paired with rich, muted slate-glass cards (`rgba(15, 23, 42, 0.55); backdrop-filter: blur(20px);`).
  - Softened card borders: `1px solid rgba(255, 255, 255, 0.08)` with a delicate top specular highlight (`border-top: 1px solid rgba(255, 255, 255, 0.16)`).
  - Subtle, low-opacity volumetric light spotlights (`opacity: 0.16` cyan and `opacity: 0.18` cobalt) providing elegant depth without distraction.
- **2. Generous Whitespace & Editorial Typography:**
  - Increased section vertical spacing (`padding: 5rem 0 6rem;`) and card internal padding (`padding: 2rem;`) giving all interfaces room to breathe.
  - Paired clean `Plus Jakarta Sans` and `Inter` body text (`#94a3b8`, `line-height: 1.65`) with crisp `Space Grotesk` display headlines (`#f8fafc`, `letter-spacing: -0.025em`).
- **3. Tasteful Interactive Hover & Cursor Spotlight:**
  - Smooth hover elevation (`transform: translateY(-3px); transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);`) gently brightening borders to `rgba(56, 189, 248, 0.35)`.
  - Primary CTA buttons styled with refined cyan-to-indigo gradient (`linear-gradient(135deg, #0ea5e9 0%, #3b82f6 50%, #4f46e5 100%)`), rounded `10px` corners, crisp typography, and soft diffused ambient shadows (`box-shadow: 0 4px 14px rgba(37, 99, 235, 0.32)`).
  - Secondary buttons in dark slate glass with 10px rounded corners and subtle specular borders.
- **4. Polished Form Inputs & Custom Scrollbar:**
  - Form inputs (`.form-input`, `input`, `textarea`, `select`, `.otp-input-large`) styled with dark-slate backgrounds (`rgba(2, 6, 23, 0.6)`), comfortable padding (`0.85rem 1rem`), rounded `10px` corners, and smooth focus rings (`0 0 0 3px rgba(56, 189, 248, 0.18)`).
  - Minimal sleek dark custom scrollbar (`::-webkit-scrollbar`) with soft translucent pill thumb blending into the midnight canvas.
- **5. Clean Minimal Footer & Visual Balance:**
  - Minimal footer in dark slate glass (`rgba(6, 9, 19, 0.85)`) separated by a delicate `1px` gradient hairline divider pseudo-element (`linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.3), transparent)`).
  - Preserved all Flask route handlers, Jinja expressions (`{{ }}`, `{% %}`), and JavaScript functionality.

---

## 3. PRD Deliverables Fulfillment Table

| PRD Deliverable (Section 6) | File Implementation | Status | Technology Stack |
| :--- | :--- | :---: | :--- |
| **Homepage** | `index.html` | ✅ Complete | HTML5, CSS3, Vanilla JS |
| **Navigation System** | `navbar` component, mobile drawer, footer | ✅ Complete | HTML5, CSS3, `js/main.js` |
| **Phishing Simulator Frontend** | `phishing-simulator.html` | ✅ Complete | HTML5, CSS3, Interactive Triage JS |
| **Password Checker Frontend** | `password-checker.html` | ✅ Complete | HTML5, Entropy Engine, Zero-Storage |
| **Multi-Factor Authentication (MFA) Demo** | `mfa-demo.html` | ✅ Complete | HTML5, CSS3, TOTP Sim Engine |
| **Shared UI Components** | `css/style.css` (`?v=elegant`), component classes | ✅ Complete | CSS Custom Properties, Glassmorphism |
| **Responsive Website Design** | Across all pages & media queries | ✅ Complete | Responsive CSS Grid & Flexbox |

---

## 4. Technologies
- **HTML5:** Semantic document structure, accessibility attributes (ARIA), input types.
- **CSS3:** Custom properties (CSS variables), glassmorphism, transitions, animations, CSS Grid, Flexbox.
- **Vanilla JavaScript (ES6+):** Client-side DOM manipulation, event listeners, cryptographic entropy calculations, asynchronous fetch requests.

---

## 5. Team Integration & Shared Responsibilities

In compliance with **PRD Section 6 (Shared Responsibilities)**:
- **Member 2 Integration (Backend & Database):**
  - All form IDs and data models (`passwordInput`, `phishing-simulator`, `mfa-demo`) align seamlessly with Member 2's Flask routes (`/api/check-password`, `/api/phishing/submit`, `/api/mfa/verify`).
- **Member 3 Integration (Mini SOC Dashboard & CTF Arena):**
  - Standardized UI components (`.cyber-card`, `.badge`, `.btn`, typography tokens) are utilized across `soc-dashboard.html` and `ctf-challenges.html` for complete design cohesion.
- **Project Collaboration:**
  - Participated in requirements planning, Git/GitHub version control, cross-module testing, and project documentation.
