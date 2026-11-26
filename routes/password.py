import math
import re
from flask import Blueprint, jsonify, request

password_bp = Blueprint('password', __name__, url_prefix='/api/password')

COMMON_PASSWORDS = {
    'password', '123456', '12345678', '123456789', 'qwerty', 'admin',
    'password123', 'welcome', 'login', 'football', 'monkey', 'letmein',
    'iloveyou', 'starwars', 'dragon', 'master', 'sunshine', 'princess',
    '123123', '111111', 'secret', 'default', 'cyberfortress', 'pass123'
}

@password_bp.route('/check', methods=['POST'])
def check_password_strength():
    """
    Zero-Storage Educational Password Security Analyzer.
    
    IMPORTANT: Complies strictly with PRD Section 3.3 & Section 8:
    Entered passwords are NEVER written to SQLite, NEVER cached,
    and NEVER output to server console logs.
    """
    data = request.get_json(silent=True) or {}
    password = data.get('password', '')

    if not isinstance(password, str):
        return jsonify({'status': 'error', 'message': 'Password must be a valid string.'}), 400

    length = len(password)
    has_lower = bool(re.search(r'[a-z]', password))
    has_upper = bool(re.search(r'[A-Z]', password))
    has_digits = bool(re.search(r'\d', password))
    has_special = bool(re.search(r'[^a-zA-Z0-9]', password))

    # Calculate character pool size
    pool = 0
    if has_lower:
        pool += 26
    if has_upper:
        pool += 26
    if has_digits:
        pool += 10
    if has_special:
        pool += 33

    pool = max(pool, 1)

    # Entropy in bits = length * log2(pool)
    entropy = round(length * math.log2(pool), 1) if length > 0 else 0

    is_common = password.lower().strip() in COMMON_PASSWORDS
    feedback = []
    suggestions = []

    # Feedback checks
    if length == 0:
        strength = 'Empty'
        crack_time = '0 seconds'
        suggestions.append('Enter a sample password to evaluate.')
    elif is_common:
        strength = 'Very Weak'
        crack_time = '< 1 millisecond (Instant Dictionary Match)'
        feedback.append('Found in known leaked password dictionary lists.')
        suggestions.append('Never use common words or standard patterns like "password123".')
    elif entropy < 28 or length < 8:
        strength = 'Very Weak'
        crack_time = '< 1 second (Automated Brute Force)'
        if length < 8:
            feedback.append(f'Password is too short ({length} characters).')
            suggestions.append('Increase length to at least 12-16 characters.')
        if pool < 36:
            feedback.append('Low character variety.')
            suggestions.append('Mix uppercase, lowercase, numbers, and special symbols.')
    elif entropy < 48:
        strength = 'Weak'
        crack_time = '~ 3 minutes to a few hours'
        if not has_upper:
            suggestions.append('Add uppercase letters (A-Z).')
        if not has_special:
            suggestions.append('Add special characters (!@#$%^&*).')
        if not has_digits:
            suggestions.append('Add numbers (0-9).')
    elif entropy < 65:
        strength = 'Moderate'
        crack_time = '~ 2 weeks to 6 months'
        if length < 14:
            suggestions.append('Consider using a 3-word or 4-word passphrase (e.g. River-Cloud7-Mango).')
    elif entropy < 80:
        strength = 'Strong'
        crack_time = '~ 45 to 500 years'
        feedback.append('Great character diversity and solid length.')
    else:
        strength = 'Very Strong'
        crack_time = 'Centuries (Computationally Infeasible with modern hardware)'
        feedback.append('Excellent entropy and length. Exceptional resilience against brute-force.')

    return jsonify({
        'status': 'success',
        'metrics': {
            'length': length,
            'entropy_bits': entropy,
            'character_pool': pool,
            'strength_level': strength,
            'estimated_crack_time': crack_time,
            'is_common_password': is_common
        },
        'criteria': {
            'has_lowercase': has_lower,
            'has_uppercase': has_upper,
            'has_digits': has_digits,
            'has_special': has_special,
            'meets_recommended_length': length >= 12
        },
        'compliance': {
            'zero_storage_policy': True,
            'persisted_to_disk': False,
            'logged_to_server': False,
            'evaluated_in_memory': True,
            'policy_standard': 'PRD (2).txt Sections 3.3 & 8'
        },
        'feedback': feedback,
        'suggestions': suggestions
    }), 200
