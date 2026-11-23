import hashlib
from flask import Blueprint, jsonify, request
from db import get_db, log_security_event

ctf_bp = Blueprint('ctf', __name__, url_prefix='/api/ctf')

def hash_flag(plain_flag: str) -> str:
    """Computes SHA-256 digest of normalized flag string."""
    return hashlib.sha256(plain_flag.strip().encode('utf-8')).hexdigest()

@ctf_bp.route('/challenges', methods=['GET'])
def get_challenges():
    """
    Returns available CTF challenges WITHOUT exposing flag hashes.
    Includes solved status for each challenge.
    """
    db = get_db()
    challenges = db.execute(
        '''SELECT challenge_id, challenge_title, description, difficulty, points, hint
           FROM ctf_challenges
           ORDER BY points ASC'''
    ).fetchall()

    solved_ids = {
        row['challenge_id']
        for row in db.execute('SELECT DISTINCT challenge_id FROM ctf_scores').fetchall()
    }

    result = []
    for c in challenges:
        c_dict = dict(c)
        c_dict['is_solved'] = c_dict['challenge_id'] in solved_ids
        result.append(c_dict)

    return jsonify({
        'status': 'success',
        'count': len(result),
        'challenges': result
    }), 200

@ctf_bp.route('/submit', methods=['POST'])
def submit_flag():
    """
    Validates a submitted CTF flag against the challenge's SHA-256 hash.
    Upon successful solve, records points in ctf_scores and emits a SOC audit event.
    """
    data = request.get_json(silent=True) or {}
    challenge_id = data.get('challenge_id')
    flag_input = (data.get('flag') or data.get('answer') or '').strip()

    if not challenge_id or not flag_input:
        return jsonify({
            'status': 'error',
            'message': 'Both challenge_id and flag are required.'
        }), 400

    db = get_db()
    challenge = db.execute(
        '''SELECT challenge_id, challenge_title, points, flag_hash
           FROM ctf_challenges
           WHERE challenge_id = ?''',
        (challenge_id,)
    ).fetchone()

    if not challenge:
        return jsonify({'status': 'error', 'message': f'Challenge #{challenge_id} not found.'}), 404

    # Hash submitted flag and verify
    submitted_hash = hash_flag(flag_input)

    if submitted_hash == challenge['flag_hash']:
        # Correct flag! Check if already solved
        already_solved = db.execute(
            'SELECT score_id FROM ctf_scores WHERE challenge_id = ?',
            (challenge_id,)
        ).fetchone() is not None

        points_awarded = 0
        if not already_solved:
            db.execute(
                'INSERT INTO ctf_scores (challenge_id, score) VALUES (?, ?)',
                (challenge_id, challenge['points'])
            )
            db.commit()
            points_awarded = challenge['points']

            # Cross-Feature Integration: Log flag capture to SOC dashboard
            log_security_event(
                'CTF Flag Captured',
                'Low',
                f'User solved CTF Challenge #{challenge_id} ("{challenge["challenge_title"]}") and earned {challenge["points"]} XP.',
                'Reviewed'
            )

        return jsonify({
            'status': 'success',
            'correct': True,
            'challenge_id': challenge_id,
            'challenge_title': challenge['challenge_title'],
            'points_awarded': points_awarded,
            'already_solved': already_solved,
            'message': f'Congratulations! Flag captured for "{challenge["challenge_title"]}".'
        }), 200
    else:
        return jsonify({
            'status': 'error',
            'correct': False,
            'challenge_id': challenge_id,
            'message': 'Incorrect flag. Check the cipher, headers, or logs and try again.'
        }), 400

@ctf_bp.route('/stats', methods=['GET'])
def get_ctf_stats():
    """
    Returns total score, solved challenges count, and leaderboard statistics.
    """
    db = get_db()
    total_challenges = db.execute('SELECT COUNT(*) FROM ctf_challenges').fetchone()[0]
    total_score_row = db.execute('SELECT COALESCE(SUM(score), 0) as total FROM ctf_scores').fetchone()
    total_score = total_score_row['total']

    solved_rows = db.execute(
        '''SELECT s.score_id, s.challenge_id, c.challenge_title, s.score, s.completion_date
           FROM ctf_scores s
           JOIN ctf_challenges c ON s.challenge_id = c.challenge_id
           ORDER BY s.score_id DESC'''
    ).fetchall()

    return jsonify({
        'status': 'success',
        'metrics': {
            'total_score': total_score,
            'challenges_solved': len(solved_rows),
            'total_challenges': total_challenges,
            'completion_rate_pct': round((len(solved_rows) / max(total_challenges, 1)) * 100, 1)
        },
        'completed_challenges': [dict(r) for r in solved_rows]
    }), 200
