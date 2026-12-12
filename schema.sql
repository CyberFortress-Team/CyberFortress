PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS quiz_results (
    result_id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_type TEXT NOT NULL,
    score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
    completion_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security_events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    description TEXT NOT NULL,
    event_status TEXT NOT NULL DEFAULT 'Open' CHECK (event_status IN ('Open', 'Investigating', 'Reviewed')),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ctf_challenges (
    challenge_id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_title TEXT NOT NULL,
    description TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    points INTEGER NOT NULL,
    flag_hash TEXT NOT NULL,
    hint TEXT
);

CREATE TABLE IF NOT EXISTS ctf_scores (
    score_id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id INTEGER NOT NULL UNIQUE,
    score INTEGER NOT NULL,
    completion_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (challenge_id) REFERENCES ctf_challenges(challenge_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS simulation_results (
    simulation_id INTEGER PRIMARY KEY AUTOINCREMENT,
    scenario_type TEXT NOT NULL,
    selected_defense TEXT NOT NULL,
    simulation_outcome TEXT NOT NULL,
    completion_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ctf_arena_progress (
    challenge_key TEXT PRIMARY KEY,
    stage_id INTEGER NOT NULL,
    challenge_title TEXT NOT NULL,
    points INTEGER NOT NULL,
    solved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_security_events_severity ON security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_status ON security_events(event_status);
CREATE INDEX IF NOT EXISTS idx_ctf_scores_challenge ON ctf_scores(challenge_id);
