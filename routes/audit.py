import logging
from logging.handlers import RotatingFileHandler
import os
from flask import Flask, current_app, g, request
from routes.rate_limit import get_client_ip


def setup_security_audit_logger(app: Flask) -> logging.Logger:
    """Configure a RotatingFileHandler logger for security audit events."""
    logger = logging.getLogger('cyberfortress.security_audit')
    logger.setLevel(logging.INFO)
    logger.propagate = False

    for existing in list(logger.handlers):
        existing.close()
        logger.removeHandler(existing)

    log_path = app.config.get('SECURITY_AUDIT_LOG_PATH')
    if log_path:
        try:
            os.makedirs(os.path.dirname(os.path.abspath(log_path)), exist_ok=True)
            handler = RotatingFileHandler(
                log_path,
                maxBytes=1_048_576,
                backupCount=5,
                encoding='utf-8'
            )
            handler.setFormatter(logging.Formatter('%(asctime)s | %(levelname)s | %(message)s'))
            logger.addHandler(handler)
        except OSError:
            logger.addHandler(logging.NullHandler())
    else:
        logger.addHandler(logging.NullHandler())

    return logger


def log_security_audit(event: str, **fields) -> None:
    """Write a structured audit log entry while strictly redacting /api/password/check payloads."""
    logger = current_app.extensions.get('security_audit_logger') if current_app else None
    if logger is None:
        return

    ip_addr = fields.pop('ip', None) or get_client_ip()
    request_id = fields.pop('request_id', None) or getattr(g, 'request_id', 'none')
    path = fields.get('path') or (request.path if request else '')
    if path == '/api/password/check':
        fields.pop('payload', None)
        fields.pop('password', None)
        fields['payload_redacted'] = True

    parts = [f'request_id={request_id}', f'event={event}', f'ip={ip_addr}']
    for key, val in fields.items():
        if key in ('password', 'payload') and path == '/api/password/check':
            continue
        parts.append(f'{key}={val}')

    logger.warning(' '.join(parts))
    for handler in logger.handlers:
        handler.flush()
