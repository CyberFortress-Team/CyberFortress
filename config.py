import os

class Config:
    DEBUG = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    PORT = int(os.getenv("FLASK_PORT", 5000))
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 16384))
    CORS_ORIGINS = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    DATABASE_PATH = os.getenv(
        "DATABASE_PATH",
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "cyberfortress.db")
    )
    SECURITY_AUDIT_LOG_PATH = os.getenv(
        "SECURITY_AUDIT_LOG_PATH",
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs", "security_audit.log")
    )


