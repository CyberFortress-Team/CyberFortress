import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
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

def create_app():
    app = Flask(__name__, static_folder='dist', template_folder='dist')
    app.config.from_object(Config)

    # Initialize SQLite database and baseline seed data
    init_db(app)
    app.teardown_appcontext(close_db)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    app.register_blueprint(health_bp)
    app.register_blueprint(simulation_bp)
    app.register_blueprint(mfa_bp)
    app.register_blueprint(quiz_bp)
    app.register_blueprint(password_bp)
    app.register_blueprint(soc_bp)
    app.register_blueprint(ctf_bp)

    @app.after_request
    def set_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        return response

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"status": "error", "message": getattr(error, 'description', "Bad request")}), 400

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"status": "error", "message": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"status": "error", "message": "Internal server error"}), 500

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/') or path == 'api':
            return jsonify({"status": "error", "message": "Endpoint not found"}), 404
        if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, 'index.html')

    return app

app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=app.config["PORT"], debug=app.config["DEBUG"])
