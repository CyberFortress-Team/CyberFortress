from flask import Blueprint, jsonify, request
from db import get_db, log_security_event

quiz_bp = Blueprint('quiz', __name__, url_prefix='/api/quiz')

@quiz_bp.route('/submit', methods=['POST'])
def submit_quiz():
    """
    Records a completed Phishing Awareness Simulator quiz result into SQLite.
    Validates score range and emits educational audit logs.
    """
    data = request.get_json(silent=True) or {}
    quiz_type = data.get('quiz_type', 'phishing_awareness').strip()
    score = data.get('score')

    if score is None:
        return jsonify({'status': 'error', 'message': 'Missing score parameter.'}), 400

    try:
        score_val = int(score)
    except (ValueError, TypeError):
        return jsonify({'status': 'error', 'message': 'Score must be an integer between 0 and 100.'}), 400

    if not (0 <= score_val <= 100):
        return jsonify({'status': 'error', 'message': 'Score must be between 0 and 100.'}), 400

    db = get_db()
    cursor = db.execute(
        '''INSERT INTO quiz_results (quiz_type, score)
           VALUES (?, ?)''',
        (quiz_type, score_val)
    )
    db.commit()
    result_id = cursor.lastrowid

    # If user failed phishing detection, log an awareness alert
    if score_val < 60:
        log_security_event(
            'Phishing Awareness Training Alert',
            'Medium',
            f'User scored {score_val}% on Phishing Awareness Simulator. Remedial training recommended.',
            'Open'
        )

    return jsonify({
        'status': 'success',
        'result_id': result_id,
        'quiz_type': quiz_type,
        'score': score_val,
        'passed': score_val >= 70,
        'message': 'Quiz result successfully recorded in database.'
    }), 201

@quiz_bp.route('/results', methods=['GET'])
def get_quiz_results():
    """Returns past quiz attempts and aggregate performance statistics."""
    limit = request.args.get('limit', default=10, type=int)
    db = get_db()
    rows = db.execute(
        '''SELECT result_id, quiz_type, score, completion_date
           FROM quiz_results
           ORDER BY result_id DESC
           LIMIT ?''',
        (min(limit, 100),)
    ).fetchall()

    stats_row = db.execute(
        '''SELECT COUNT(*) as total_attempts, AVG(score) as avg_score, MAX(score) as best_score
           FROM quiz_results'''
    ).fetchone()

    return jsonify({
        'status': 'success',
        'statistics': {
            'total_attempts': stats_row['total_attempts'],
            'average_score': round(stats_row['avg_score'] or 0, 1),
            'best_score': stats_row['best_score'] or 0
        },
        'results': [dict(r) for r in rows]
    }), 200
