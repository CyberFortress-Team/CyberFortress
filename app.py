"""
CyberFortress — Sentinel Server & API Engine
PRD Implementation:
- Flask Backend (Member 2)
- SQLite Database Integration (Member 2)
- SOC Telemetry & CTF Challenge Engine (Member 3)
- Static & Template Page Routing (Member 1)
"""

import os
import time
import uuid
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import BadRequest
from config import Config
from db import close_db, init_db
from routes import (
    health_bp,
    simulation_bp,
    mfa_bp,
    quiz_bp,
    password_bp,
    soc_bp,
    ctf_bp
)
from routes.audit import log_security_audit, setup_security_audit_logger


def create_app(config_class=Config):
    app = Flask(__name__, static_folder='dist', template_folder='dist')
    app.config.from_object(config_class)

    # Initialize SQLite database and baseline seed data
    init_db(app)
    app.teardown_appcontext(close_db)
    app.extensions['security_audit_logger'] = setup_security_audit_logger(app)
    app.extensions['start_time'] = time.monotonic()

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    app.register_blueprint(health_bp)
    app.register_blueprint(simulation_bp)
    app.register_blueprint(mfa_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(password_bp)
    app.register_blueprint(soc_bp)
    app.register_blueprint(ctf_bp)

    @app.before_request
    def prepare_request():
        g.request_start_time = time.perf_counter()
        incoming_id = request.headers.get('X-Request-ID', '').strip()
        try:
            g.request_id = str(uuid.UUID(incoming_id, version=4)) if incoming_id else str(uuid.uuid4())
        except ValueError:
            g.request_id = str(uuid.uuid4())
        if request.path.startswith('/api/') and request.url_rule is not None and request.method in ('POST', 'PUT', 'PATCH'):
            if not request.is_json:
                return jsonify({
                    "status": "error",
                    "message": "Unsupported Media Type: Content-Type must be application/json."
                }), 415
            raw_body = request.get_data(cache=True)
            if raw_body:
                try:
                    request.get_json(silent=False)
                except BadRequest:
                    return jsonify({
                        "status": "error",
                        "message": "Malformed JSON payload."
                    }), 400

    @app.after_request
    def set_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()'
        response.headers['X-Request-ID'] = getattr(g, 'request_id', str(uuid.uuid4()))
        if request.path.endswith(('.html', '.css', '.js')) or request.path == '/':
            response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        start_time = getattr(g, 'request_start_time', None)
        elapsed_ms = (time.perf_counter() - start_time) * 1000.0 if start_time is not None else 0.0
        response.headers['X-Response-Time-Ms'] = f"{elapsed_ms:.2f}"

        if response.status_code in (400, 404, 429, 500):
            log_security_audit(
                'http_error',
                status=response.status_code,
                method=request.method,
                path=request.path
            )
        return response

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"status": "error", "message": getattr(error, 'description', "Bad request")}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"status": "error", "message": "Endpoint not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"status": "error", "message": "Method not allowed"}), 405

    @app.errorhandler(413)
    def payload_too_large(error):
        return jsonify({
            "status": "error",
            "message": f"Payload too large. Maximum allowed size is {app.config['MAX_CONTENT_LENGTH']} bytes."
        }), 413

    @app.errorhandler(415)
    def unsupported_media_type(error):
        return jsonify({
            "status": "error",
            "message": "Unsupported Media Type: Content-Type must be application/json."
        }), 415

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"status": "error", "message": "Internal server error"}), 500

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/') or path == 'api':
            return jsonify({"status": "error", "message": "Endpoint not found"}), 404

        normalized = path.lstrip('/')
        if normalized == '':
            if os.path.isfile(os.path.join(app.static_folder, 'index.html')):
                return send_from_directory(app.static_folder, 'index.html')
            return send_from_directory(app.root_path, 'index.html')

        # 1. Serve Vite-built React pages & bundled assets from dist/
        dist_candidate = os.path.join(app.static_folder, normalized)
        if os.path.isfile(dist_candidate):
            return send_from_directory(app.static_folder, normalized)

        # 2. Serve Member 1 static HTML pages & assets (css/, js/, static/, public/) safely
        allowed_prefixes = ('css/', 'js/', 'static/', 'public/')
        is_root_html = '/' not in normalized and normalized.endswith('.html')
        if is_root_html or normalized.startswith(allowed_prefixes):
            root_candidate = os.path.join(app.root_path, normalized)
            if os.path.isfile(root_candidate):
                return send_from_directory(app.root_path, normalized)

        return jsonify({"status": "error", "message": "Endpoint not found"}), 404

    return app

_default_app = None

def __getattr__(name):
    if name == 'app':
        global _default_app
        if _default_app is None:
            _default_app = create_app()
        return _default_app
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=app.config["PORT"], debug=app.config["DEBUG"])
