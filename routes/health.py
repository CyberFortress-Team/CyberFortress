import time
from flask import Blueprint, Response, current_app, jsonify
from db import get_db, get_db_diagnostics

health_bp = Blueprint('health', __name__)

OPENAPI_SPEC = {
    "openapi": "3.0.3",
    "info": {
        "title": "CyberFortress Sentinel API",
        "version": "1.0.0",
        "description": (
            "Interactive Cyber Attack Detection, Simulation & Awareness Platform REST API "
            "(PRD Sections 3, 5, 8, 10)."
        )
    },
    "servers": [
        {"url": "http://127.0.0.1:5000", "description": "Local Flask Development Server"}
    ],
    "paths": {
        "/api/health": {
            "get": {"tags": ["Core"], "summary": "Sentinel system health check", "responses": {"200": {"description": "Service online"}}}
        },
        "/api/docs": {
            "get": {"tags": ["Core"], "summary": "Structured OpenAPI 3.0 endpoint summary", "responses": {"200": {"description": "OpenAPI JSON document"}}}
        },
        "/api/docs/ui": {
            "get": {"tags": ["Core"], "summary": "Interactive dark-themed HTML API explorer powered by /api/docs", "responses": {"200": {"description": "HTML API tester UI"}}}
        },
        "/api/simulation/scenarios": {
            "get": {"tags": ["Feature 2: Attack & Defense"], "summary": "List predefined attack scenarios and defenses", "responses": {"200": {"description": "Scenarios returned"}}}
        },
        "/api/simulation/run": {
            "post": {"tags": ["Feature 2: Attack & Defense"], "summary": "Execute 5-stage attack simulation and log SOC event_id", "responses": {"200": {"description": "Simulation evaluated"}, "400": {"description": "Missing scenario_id"}, "404": {"description": "Unknown scenario"}}}
        },
        "/api/simulation/history": {
            "get": {"tags": ["Feature 2: Attack & Defense"], "summary": "Query simulation history records", "responses": {"200": {"description": "History list"}}}
        },
        "/api/mfa/methods": {
            "get": {"tags": ["Feature 4: MFA"], "summary": "List MFA methods, 3 factors, and demo accounts", "responses": {"200": {"description": "MFA taxonomy"}}}
        },
        "/api/mfa/demo-credentials": {
            "get": {"tags": ["Feature 4: MFA"], "summary": "Get educational demo credentials and factor comparison", "responses": {"200": {"description": "Demo accounts"}}}
        },
        "/api/mfa/login": {
            "post": {"tags": ["Feature 4: MFA"], "summary": "Step 1: Primary login (rate-limited: 5 failures/60s -> 429)", "responses": {"200": {"description": "OTP issued"}, "400": {"description": "Missing fields"}, "401": {"description": "Invalid credentials"}, "429": {"description": "Rate limit exceeded"}}}
        },
        "/api/mfa/verify": {
            "post": {"tags": ["Feature 4: MFA"], "summary": "Step 2: Verify 6-digit OTP (rate-limited: 5 failures/60s -> 429)", "responses": {"200": {"description": "Access granted"}, "400": {"description": "Missing or expired session"}, "401": {"description": "Invalid OTP"}, "429": {"description": "Rate limit exceeded"}}}
        },
        "/api/mfa/compare": {
            "post": {"tags": ["Feature 4: MFA"], "summary": "Compare Single-Factor vs MFA outcomes (phishing, credential stuffing, session hijacking)", "responses": {"200": {"description": "Comparison payload"}}}
        },
        "/api/quiz/submit": {
            "post": {"tags": ["Feature 1: Phishing Quiz"], "summary": "Record quiz score (0-100); scores < 60 log SOC event_id", "responses": {"201": {"description": "Quiz recorded"}, "400": {"description": "Invalid score"}}}
        },
        "/api/quiz/results": {
            "get": {"tags": ["Feature 1: Phishing Quiz"], "summary": "Retrieve quiz attempts and aggregate statistics", "responses": {"200": {"description": "Quiz stats"}}}
        },
        "/api/password/check": {
            "post": {"tags": ["Feature 3: Password Checker"], "summary": "Zero-Storage in-memory Shannon entropy & crack-time analyzer", "responses": {"200": {"description": "Strength metrics"}, "400": {"description": "Invalid input"}}}
        },
        "/api/soc/events": {
            "get": {"tags": ["Feature 5: Mini SOC"], "summary": "Filter and search SQLite security events", "responses": {"200": {"description": "Events returned"}, "400": {"description": "Invalid filter"}}},
            "post": {"tags": ["Feature 5: Mini SOC"], "summary": "Create a simulated security event", "responses": {"201": {"description": "Event created"}, "400": {"description": "Validation error"}}}
        },
        "/api/soc/stats": {
            "get": {"tags": ["Feature 5: Mini SOC"], "summary": "SOC metrics and Chart.js severity/category distributions", "responses": {"200": {"description": "Stats returned"}}}
        },
        "/api/soc/timeline": {
            "get": {"tags": ["Feature 5: Mini SOC"], "summary": "Time-series alert counts by hour or day for Chart.js", "responses": {"200": {"description": "Timeline returned"}, "400": {"description": "Invalid granularity"}}}
        },
        "/api/soc/events/{event_id}": {
            "patch": {"tags": ["Feature 5: Mini SOC"], "summary": "Update security event triage status (Open/Investigating/Reviewed)", "responses": {"200": {"description": "Status updated"}, "400": {"description": "Invalid status"}, "404": {"description": "Event not found"}}}
        },
        "/api/ctf/challenges": {
            "get": {"tags": ["Feature 6: CTF"], "summary": "List seeded CTF challenges with flag_hash stripped", "responses": {"200": {"description": "Challenges returned"}}}
        },
        "/api/ctf/submit": {
            "post": {"tags": ["Feature 6: CTF"], "summary": "Validate SHA-256 flag with duplicate-solve guard (rate-limited: 5 failures/60s -> 429)", "responses": {"200": {"description": "Flag verified"}, "400": {"description": "Incorrect flag"}, "404": {"description": "Challenge not found"}, "429": {"description": "Rate limit exceeded"}}}
        },
        "/api/ctf/stats": {
            "get": {"tags": ["Feature 6: CTF"], "summary": "Retrieve total CTF score and solved challenges", "responses": {"200": {"description": "CTF stats"}}}
        }
    }
}


@health_bp.route('/api/health', methods=['GET'])
def health_check():
    start_time = current_app.extensions.get('start_time')
    uptime_seconds = round(time.monotonic() - start_time, 3) if start_time is not None else 0.0
    diag = get_db_diagnostics(get_db())
    return jsonify({
        "status": "online",
        "version": "1.0",
        "service": "CyberFortress Sentinel",
        "uptime_seconds": uptime_seconds,
        "database": diag
    }), 200


@health_bp.route('/api/docs', methods=['GET'])
def api_docs():
    """Returns a structured OpenAPI 3.0.3 JSON summary of CyberFortress endpoints."""
    return jsonify({
        **OPENAPI_SPEC,
        "endpoint_count": len(OPENAPI_SPEC["paths"])
    }), 200


DOCS_UI_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CyberFortress Sentinel — Interactive API Explorer</title>
  <style>
    :root {
      --bg: #050a14;
      --panel: #0b1324;
      --border: #1e293b;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --cyan: #22d3ee;
      --teal: #14b8a6;
      --emerald: #34d399;
      --amber: #fbbf24;
      --rose: #fb7185;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: radial-gradient(circle at top right, #0f172a 0%, var(--bg) 55%);
      color: var(--text);
      min-height: 100vh;
    }
    header {
      padding: 20px 28px;
      border-bottom: 1px solid var(--border);
      background: rgba(11, 19, 36, 0.9);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    header h1 { margin: 0; font-size: 20px; color: var(--cyan); letter-spacing: 0.4px; }
    header p { margin: 4px 0 0; font-size: 13px; color: var(--muted); }
    .badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid rgba(34, 211, 238, 0.35);
      background: rgba(34, 211, 238, 0.1);
      color: var(--cyan);
    }
    .layout {
      display: grid;
      grid-template-columns: 360px 1fr;
      gap: 20px;
      padding: 20px 28px;
      max-width: 1400px;
      margin: 0 auto;
    }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
    }
    .endpoint-list {
      max-height: 75vh;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .endpoint-btn {
      width: 100%;
      text-align: left;
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      color: var(--text);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .endpoint-btn:hover, .endpoint-btn.active {
      border-color: var(--cyan);
      background: rgba(34, 211, 238, 0.08);
    }
    .method {
      display: inline-block;
      font-family: ui-monospace, monospace;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 4px;
      margin-right: 6px;
    }
    .GET { background: rgba(52, 211, 153, 0.15); color: var(--emerald); }
    .POST { background: rgba(34, 211, 238, 0.15); color: var(--cyan); }
    .PATCH { background: rgba(251, 191, 36, 0.15); color: var(--amber); }
    .path { font-family: ui-monospace, monospace; font-size: 13px; }
    .summary { font-size: 12px; color: var(--muted); }
    label { display: block; font-size: 12px; color: var(--muted); margin: 12px 0 6px; font-family: ui-monospace, monospace; }
    input, textarea {
      width: 100%;
      background: #050a14;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      font-family: ui-monospace, monospace;
      font-size: 13px;
    }
    textarea { min-height: 140px; resize: vertical; }
    .run-btn {
      margin-top: 14px;
      background: linear-gradient(90deg, var(--teal), var(--cyan));
      color: #050a14;
      font-weight: 700;
      border: none;
      border-radius: 8px;
      padding: 10px 18px;
      cursor: pointer;
      font-size: 13px;
    }
    pre {
      background: #050a14;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      overflow-x: auto;
      font-family: ui-monospace, monospace;
      font-size: 12px;
      line-height: 1.5;
      color: #a5f3fc;
      min-height: 180px;
    }
    .meta-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-top: 14px; font-size: 12px; font-family: ui-monospace, monospace; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>CyberFortress Sentinel — API Explorer</h1>
      <p id="api-desc">Loading OpenAPI specification from /api/docs ...</p>
    </div>
    <span class="badge" id="endpoint-count">OpenAPI 3.0.3</span>
  </header>

  <main class="layout">
    <section class="card">
      <label style="margin-top:0;">AVAILABLE ENDPOINTS</label>
      <div class="endpoint-list" id="endpoint-list"></div>
    </section>

    <section class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <span class="method GET" id="selected-method">GET</span>
          <span class="path" id="selected-path">/api/health</span>
        </div>
        <span class="summary" id="selected-tag">Core</span>
      </div>
      <p class="summary" id="selected-summary" style="margin-top:8px;"></p>

      <label for="req-path">REQUEST URL PATH</label>
      <input id="req-path" value="/api/health" />

      <div id="body-group" style="display:none;">
        <label for="req-body">JSON REQUEST BODY</label>
        <textarea id="req-body">{}</textarea>
      </div>

      <button class="run-btn" id="send-btn">Execute Request</button>

      <div class="meta-row">
        <span id="resp-status" class="badge">Status: —</span>
        <span id="resp-time" class="badge">X-Response-Time-Ms: —</span>
      </div>

      <label>RESPONSE PAYLOAD</label>
      <pre id="resp-output">Click "Execute Request" to test an endpoint live.</pre>
    </section>
  </main>

  <script>
    const SAMPLE_BODIES = {
      '/api/simulation/run': { scenario_id: 'weak_password', defense_id: 'account_lockout' },
      '/api/mfa/login': { username: 'analyst', password: 'CyberFortress2026!' },
      '/api/mfa/verify': { session_id: '', otp_code: '' },
      '/api/mfa/compare': { attack_vector: 'session_hijacking' },
      '/api/quiz/submit': { quiz_type: 'phishing_awareness', score: 90 },
      '/api/password/check': { password: 'River!Cloud7-Mango-Security' },
      '/api/soc/events': { event_type: 'API Explorer Probe', severity: 'Low', description: 'Interactive test event.' },
      '/api/soc/events/{event_id}': { event_status: 'Reviewed' },
      '/api/ctf/submit': { challenge_id: 3, flag: 'FLAG{rot13_is_not_encryption}' }
    };

    let currentMethod = 'GET';

    function selectEndpoint(ep, btn) {
      document.querySelectorAll('.endpoint-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      currentMethod = ep.method;
      const methodEl = document.getElementById('selected-method');
      methodEl.textContent = ep.method;
      methodEl.className = 'method ' + ep.method;
      document.getElementById('selected-path').textContent = ep.path;
      document.getElementById('selected-tag').textContent = (ep.tags || []).join(', ');
      document.getElementById('selected-summary').textContent = ep.summary || '';
      document.getElementById('req-path').value = ep.path.replace('{event_id}', '1');

      const bodyGroup = document.getElementById('body-group');
      if (ep.method === 'GET') {
        bodyGroup.style.display = 'none';
      } else {
        bodyGroup.style.display = 'block';
        document.getElementById('req-body').value = JSON.stringify(SAMPLE_BODIES[ep.path] || {}, null, 2);
      }
    }

    async function loadSpec() {
      const res = await fetch('/api/docs');
      const spec = await res.json();
      document.getElementById('api-desc').textContent = spec.info.description;
      document.getElementById('endpoint-count').textContent = `${spec.openapi} • ${spec.endpoint_count} paths`;

      const list = document.getElementById('endpoint-list');
      list.innerHTML = '';
      const entries = [];
      for (const [path, ops] of Object.entries(spec.paths || {})) {
        for (const [method, meta] of Object.entries(ops)) {
          entries.push({ path, method: method.toUpperCase(), ...meta });
        }
      }
      entries.forEach((ep, idx) => {
        const btn = document.createElement('button');
        btn.className = 'endpoint-btn' + (idx === 0 ? ' active' : '');
        btn.innerHTML = `<div><span class="method ${ep.method}">${ep.method}</span><span class="path">${ep.path}</span></div><div class="summary">${ep.summary || ''}</div>`;
        btn.onclick = () => selectEndpoint(ep, btn);
        list.appendChild(btn);
      });
      if (entries.length > 0) selectEndpoint(entries[0], list.firstChild);
    }

    document.getElementById('send-btn').addEventListener('click', async () => {
      const path = document.getElementById('req-path').value.trim();
      const opts = { method: currentMethod, headers: {} };
      if (currentMethod !== 'GET') {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = document.getElementById('req-body').value;
      }
      const res = await fetch(path, opts);
      document.getElementById('resp-status').textContent = `Status: ${res.status}`;
      document.getElementById('resp-time').textContent = `X-Response-Time-Ms: ${res.headers.get('X-Response-Time-Ms') || '—'}`;
      const text = await res.text();
      try {
        document.getElementById('resp-output').textContent = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        document.getElementById('resp-output').textContent = text;
      }
    });

    loadSpec();
  </script>
</body>
</html>
"""


@health_bp.route('/api/docs/ui', methods=['GET'])
def api_docs_ui():
    """Serves a self-contained dark-themed HTML interactive API tester powered by /api/docs."""
    return Response(DOCS_UI_HTML, status=200, mimetype='text/html')
