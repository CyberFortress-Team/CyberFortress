from routes.health import health_bp
from routes.simulation import simulation_bp
from routes.mfa import mfa_bp
from routes.quiz import quiz_bp
from routes.password import password_bp
from routes.soc import soc_bp
from routes.ctf import ctf_bp

__all__ = [
    'health_bp',
    'simulation_bp',
    'mfa_bp',
    'quiz_bp',
    'password_bp',
    'soc_bp',
    'ctf_bp'
]
