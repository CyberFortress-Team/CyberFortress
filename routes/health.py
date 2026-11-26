from flask import Blueprint, jsonify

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
    return jsonify({
        "status": "online",
        "version": "1.0",
        "service": "CyberFortress Sentinel"
    }), 200


@health_bp.route('/api/docs', methods=['GET'])
def api_docs():
    """Returns a structured OpenAPI 3.0.3 JSON summary of CyberFortress endpoints."""
    return jsonify({
        **OPENAPI_SPEC,
        "endpoint_count": len(OPENAPI_SPEC["paths"])
    }), 200
