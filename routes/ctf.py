import hashlib
import re
import sqlite3
from flask import Blueprint, jsonify, request
from db import get_db, log_security_event
from routes.audit import log_security_audit
from routes.rate_limit import auth_rate_limiter, get_client_ip, rate_limit_response

ctf_bp = Blueprint('ctf', __name__, url_prefix='/api/ctf')

# React Arena challenge IDs are s<stage>-c<challenge>, stages/challenges 1-10.
ARENA_CHALLENGE_ID_RE = re.compile(r'^s(10|[1-9])-c(10|[1-9])$')
ARENA_MIN_POINTS = 100
ARENA_MAX_POINTS = 300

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
    Upon successful solve, records points in ctf_scores once per challenge
    and emits a SOC audit event.
    """
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('ctf_submit', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    data = request.get_json(silent=True) or {}
    raw_challenge_id = data.get('challenge_id')
    flag_input = (data.get('flag') or data.get('answer') or '').strip()

    if raw_challenge_id is None or not flag_input:
        return jsonify({
            'status': 'error',
            'message': 'Both challenge_id and flag are required.'
        }), 400

    try:
        challenge_id = int(raw_challenge_id)
    except (ValueError, TypeError):
        return jsonify({'status': 'error', 'message': 'challenge_id must be an integer.'}), 400

    db = get_db()
    challenge = db.execute(
        '''SELECT challenge_id, challenge_title, points, flag_hash
           FROM ctf_challenges
           WHERE challenge_id = ?''',
        (challenge_id,)
    ).fetchone()

    if not challenge:
        auth_rate_limiter.record_failure('ctf_submit', client_ip)
        return jsonify({'status': 'error', 'message': f'Challenge #{challenge_id} not found.'}), 404

    # Hash submitted flag and verify
    submitted_hash = hash_flag(flag_input)

    if submitted_hash == challenge['flag_hash']:
        # Correct flag! Award points strictly once per challenge_id
        already_solved = db.execute(
            'SELECT score_id FROM ctf_scores WHERE challenge_id = ?',
            (challenge_id,)
        ).fetchone() is not None

        points_awarded = 0
        if not already_solved:
            try:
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
            except sqlite3.IntegrityError:
                db.rollback()
                already_solved = True
                points_awarded = 0

        message = (
            f'Challenge "{challenge["challenge_title"]}" already solved. No duplicate points awarded.'
            if already_solved
            else f'Congratulations! Flag captured for "{challenge["challenge_title"]}".'
        )
        return jsonify({
            'status': 'success',
            'correct': True,
            'challenge_id': challenge_id,
            'challenge_title': challenge['challenge_title'],
            'points_awarded': points_awarded,
            'already_solved': already_solved,
            'message': message
        }), 200
    else:
        auth_rate_limiter.record_failure('ctf_submit', client_ip)
        log_security_audit('ctf_invalid_flag', challenge_id=challenge_id, path=request.path)
        log_security_event(
            'CTF Flag Attempt Failed',
            'Medium',
            f'Incorrect CTF flag submitted for Challenge #{challenge_id} ("{challenge["challenge_title"]}").',
            'Open'
        )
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


@ctf_bp.route('/arena/progress', methods=['GET'])
def get_arena_progress():
    """Returns all solved 10-stage CTF Arena challenges and cumulative score from SQLite."""
    db = get_db()
    rows = db.execute(
        '''SELECT challenge_key, stage_id, challenge_title, points, solved_at
           FROM ctf_arena_progress
           ORDER BY solved_at ASC'''
    ).fetchall()
    solved_ids = [r['challenge_key'] for r in rows]
    total_score = sum(r['points'] for r in rows)
    return jsonify({
        'status': 'success',
        'solved_ids': solved_ids,
        'total_score': total_score,
        'count': len(solved_ids),
    }), 200


@ctf_bp.route('/arena/solve', methods=['POST'])
def solve_arena_challenge():
    """Persists a solved 10-stage CTF Arena challenge in SQLite and emits a SOC event."""
    client_ip = get_client_ip()
    allowed, retry_after = auth_rate_limiter.check('ctf_arena_solve', client_ip)
    if not allowed:
        return rate_limit_response(retry_after)

    data = request.get_json(silent=True) or {}
    challenge_key = str(data.get('challenge_id') or '').strip()
    challenge_title = str(data.get('challenge_title') or '').strip()

    # bool is a subclass of int in Python, so reject it explicitly.
    if isinstance(data.get('stage_id'), bool) or isinstance(data.get('points'), bool):
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({'status': 'error', 'message': 'stage_id and points must be integers.'}), 400

    try:
        stage_id = int(data.get('stage_id', 1))
        points = int(data.get('points', 100))
    except (ValueError, TypeError):
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({'status': 'error', 'message': 'stage_id and points must be integers.'}), 400

    match = ARENA_CHALLENGE_ID_RE.fullmatch(challenge_key)
    if not match:
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({
            'status': 'error',
            'message': 'challenge_id must use the Arena format s<stage>-c<challenge>, with stage and challenge from 1 to 10.'
        }), 400

    if stage_id != int(match.group(1)):
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({'status': 'error', 'message': 'stage_id must match the stage in challenge_id.'}), 400

    if not challenge_title or len(challenge_title) > 120:
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({'status': 'error', 'message': 'challenge_title is required and must be 120 characters or fewer.'}), 400

    if not ARENA_MIN_POINTS <= points <= ARENA_MAX_POINTS:
        auth_rate_limiter.record_failure('ctf_arena_solve', client_ip)
        return jsonify({
            'status': 'error',
            'message': f'points must be between {ARENA_MIN_POINTS} and {ARENA_MAX_POINTS}.'
        }), 400

    db = get_db()
    existing = db.execute(
        'SELECT challenge_key FROM ctf_arena_progress WHERE challenge_key = ?',
        (challenge_key,)
    ).fetchone()

    already_solved = existing is not None
    if not already_solved:
        db.execute(
            '''INSERT INTO ctf_arena_progress (challenge_key, stage_id, challenge_title, points)
               VALUES (?, ?, ?, ?)''',
            (challenge_key, stage_id, challenge_title, points)
        )
        db.commit()
        log_security_event(
            'CTF Flag Captured',
            'Low',
            f'Stage {stage_id} CTF solved: "{challenge_title}" ({challenge_key}) +{points} XP.',
            'Reviewed'
        )

    rows = db.execute('SELECT challenge_key, points FROM ctf_arena_progress').fetchall()
    return jsonify({
        'status': 'success',
        'already_solved': already_solved,
        'solved_ids': [r['challenge_key'] for r in rows],
        'total_score': sum(r['points'] for r in rows),
    }), 200


@ctf_bp.route('/arena/progress', methods=['DELETE'])
def reset_arena_progress():
    """Clears 10-stage CTF Arena progress in SQLite when user explicitly resets."""
    db = get_db()
    db.execute('DELETE FROM ctf_arena_progress')
    db.commit()
    return jsonify({'status': 'success', 'solved_ids': [], 'total_score': 0}), 200
