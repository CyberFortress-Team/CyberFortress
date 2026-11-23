import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from config import Config
from db import close_db, init_db
from routes.health import health_bp

def create_app():
    app = Flask(__name__, static_folder='dist', template_folder='dist')
    app.config.from_object(Config)

    # Initialize SQLite database and baseline seed data
    init_db(app)
    app.teardown_appcontext(close_db)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    app.register_blueprint(health_bp)

    @app.after_request
    def set_security_headers(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        return response

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"status": "error", "message": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"status": "error", "message": "Internal server error"}), 500

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, 'index.html')

    return app

app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=app.config["PORT"], debug=app.config["DEBUG"])
