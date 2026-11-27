from flask import Blueprint, jsonify, request
from db import get_db

soc_bp = Blueprint('soc', __name__, url_prefix='/api/soc')

ALLOWED_SEVERITIES = {'Low', 'Medium', 'High', 'Critical'}
ALLOWED_STATUSES = {'Open', 'Investigating', 'Reviewed'}

@soc_bp.route('/events', methods=['GET'])
def get_security_events():
    """
    Returns security events from SQLite security_events table with filtering,
    searching, and pagination support.
    """
    severity = request.args.get('severity')
    status = request.args.get('status')
    search = request.args.get('search')
    limit = request.args.get('limit', default=50, type=int)
    offset = request.args.get('offset', default=0, type=int)

    query = 'SELECT event_id, event_type, severity, description, event_status, timestamp FROM security_events WHERE 1=1'
    params = []

    if severity:
        if severity not in ALLOWED_SEVERITIES:
            return jsonify({'status': 'error', 'message': f'Invalid severity. Choose from {ALLOWED_SEVERITIES}'}), 400
        query += ' AND severity = ?'
        params.append(severity)

    if status:
        if status not in ALLOWED_STATUSES:
            return jsonify({'status': 'error', 'message': f'Invalid status. Choose from {ALLOWED_STATUSES}'}), 400
        query += ' AND event_status = ?'
        params.append(status)

    if search:
        query += ' AND (event_type LIKE ? OR description LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%'])

    query += ' ORDER BY event_id DESC LIMIT ? OFFSET ?'
    params.extend([min(limit, 100), max(offset, 0)])

    db = get_db()
    rows = db.execute(query, params).fetchall()

    # Total count matching filters
    count_query = 'SELECT COUNT(*) FROM security_events WHERE 1=1'
    count_params = []
    if severity:
        count_query += ' AND severity = ?'
        count_params.append(severity)
    if status:
        count_query += ' AND event_status = ?'
        count_params.append(status)
    if search:
        count_query += ' AND (event_type LIKE ? OR description LIKE ?)'
        count_params.extend([f'%{search}%', f'%{search}%'])

    total_count = db.execute(count_query, count_params).fetchone()[0]

    return jsonify({
        'status': 'success',
        'total': total_count,
        'count': len(rows),
        'events': [dict(r) for r in rows]
    }), 200

@soc_bp.route('/stats', methods=['GET'])
def get_soc_stats():
    """
    Calculates aggregate metrics and Chart.js datasets for the Mini SOC Dashboard.
    """
    db = get_db()

    total_events = db.execute('SELECT COUNT(*) FROM security_events').fetchone()[0]

    # Severity counts
    sev_rows = db.execute(
        'SELECT severity, COUNT(*) as cnt FROM security_events GROUP BY severity'
    ).fetchall()
    sev_dict = {row['severity']: row['cnt'] for row in sev_rows}

    # Status counts
    stat_rows = db.execute(
        'SELECT event_status, COUNT(*) as cnt FROM security_events GROUP BY event_status'
    ).fetchall()
    status_dict = {row['event_status']: row['cnt'] for row in stat_rows}

    # Top event categories (for Chart.js donut/bar)
    cat_rows = db.execute(
        '''SELECT event_type, COUNT(*) as cnt
           FROM security_events
           GROUP BY event_type
           ORDER BY cnt DESC
           LIMIT 6'''
    ).fetchall()
    category_distribution = {row['event_type']: row['cnt'] for row in cat_rows}

    return jsonify({
        'status': 'success',
        'metrics': {
            'total_events': total_events,
            'critical_alerts': sev_dict.get('Critical', 0),
            'high_alerts': sev_dict.get('High', 0),
            'medium_alerts': sev_dict.get('Medium', 0),
            'low_alerts': sev_dict.get('Low', 0),
            'open_events': status_dict.get('Open', 0),
            'investigating_events': status_dict.get('Investigating', 0),
            'reviewed_events': status_dict.get('Reviewed', 0)
        },
        'chart_data': {
            'severity_distribution': {
                'labels': ['Critical', 'High', 'Medium', 'Low'],
                'data': [
                    sev_dict.get('Critical', 0),
                    sev_dict.get('High', 0),
                    sev_dict.get('Medium', 0),
                    sev_dict.get('Low', 0)
                ]
            },
            'category_distribution': {
                'labels': list(category_distribution.keys()),
                'data': list(category_distribution.values())
            }
        }
    }), 200

@soc_bp.route('/events/<int:event_id>', methods=['PATCH'])
def update_event_status(event_id: int):
    """
    Updates triage status for a security event (Open -> Investigating -> Reviewed).
    """
    data = request.get_json(silent=True) or {}
    new_status = data.get('event_status') or data.get('status')

    if not new_status or new_status not in ALLOWED_STATUSES:
        return jsonify({
            'status': 'error',
            'message': f'Invalid or missing event_status. Must be one of: {list(ALLOWED_STATUSES)}'
        }), 400

    db = get_db()
    cursor = db.execute(
        'UPDATE security_events SET event_status = ? WHERE event_id = ?',
        (new_status, event_id)
    )
    db.commit()

    if cursor.rowcount == 0:
        return jsonify({'status': 'error', 'message': f'Security event #{event_id} not found.'}), 404

    updated = db.execute(
        'SELECT event_id, event_type, severity, description, event_status, timestamp FROM security_events WHERE event_id = ?',
        (event_id,)
    ).fetchone()

    return jsonify({
        'status': 'success',
        'message': f'Event #{event_id} status updated to {new_status}.',
        'event': dict(updated)
    }), 200

@soc_bp.route('/events', methods=['POST'])
def create_security_event():
    """
    Creates a new security incident record with parameterized validation.
    """
    data = request.get_json(silent=True) or {}
    event_type = (data.get('event_type') or '').strip()
    severity = data.get('severity', 'Medium')
    description = (data.get('description') or '').strip()
    event_status = data.get('event_status', 'Open')

    if not event_type or not description:
        return jsonify({'status': 'error', 'message': 'event_type and description are required.'}), 400

    if severity not in ALLOWED_SEVERITIES:
        return jsonify({'status': 'error', 'message': f'severity must be one of: {list(ALLOWED_SEVERITIES)}'}), 400

    if event_status not in ALLOWED_STATUSES:
        return jsonify({'status': 'error', 'message': f'event_status must be one of: {list(ALLOWED_STATUSES)}'}), 400

    db = get_db()
    cursor = db.execute(
        '''INSERT INTO security_events (event_type, severity, description, event_status)
           VALUES (?, ?, ?, ?)''',
        (event_type, severity, description, event_status)
    )
    db.commit()

    return jsonify({
        'status': 'success',
        'event_id': cursor.lastrowid,
        'message': 'Security event successfully recorded.'
    }), 201


@soc_bp.route('/timeline', methods=['GET'])
def get_soc_timeline():
    """
    Returns time-series alert counts grouped by hour or day for Chart.js visualizations.
    """
    granularity = (request.args.get('granularity') or 'hour').strip().lower()
    limit = request.args.get('limit', default=24, type=int)

    time_formats = {
        'hour': '%Y-%m-%d %H:00',
        'day': '%Y-%m-%d'
    }
    if granularity not in time_formats:
        return jsonify({
            'status': 'error',
            'message': "Invalid granularity. Choose from 'hour' or 'day'."
        }), 400

    clamped_limit = max(1, min(limit, 168))
    fmt = time_formats[granularity]

    db = get_db()
    rows = db.execute(
        '''SELECT bucket, total, critical, high, medium, low
           FROM (
               SELECT
                   strftime(?, timestamp) AS bucket,
                   COUNT(*) AS total,
                   SUM(CASE WHEN severity = 'Critical' THEN 1 ELSE 0 END) AS critical,
                   SUM(CASE WHEN severity = 'High' THEN 1 ELSE 0 END) AS high,
                   SUM(CASE WHEN severity = 'Medium' THEN 1 ELSE 0 END) AS medium,
                   SUM(CASE WHEN severity = 'Low' THEN 1 ELSE 0 END) AS low
               FROM security_events
               GROUP BY bucket
               ORDER BY bucket DESC
               LIMIT ?
           )
           ORDER BY bucket ASC''',
        (fmt, clamped_limit)
    ).fetchall()

    timeline = [dict(row) for row in rows]
    return jsonify({
        'status': 'success',
        'granularity': granularity,
        'count': len(timeline),
        'timeline': timeline,
        'chart_data': {
            'labels': [item['bucket'] for item in timeline],
            'datasets': {
                'total': [item['total'] for item in timeline],
                'critical': [item['critical'] for item in timeline],
                'high': [item['high'] for item in timeline],
                'medium': [item['medium'] for item in timeline],
                'low': [item['low'] for item in timeline]
            }
        }
    }), 200
