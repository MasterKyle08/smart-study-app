const schema = [
  `CREATE TABLE IF NOT EXISTS RegentsQuizzes (
    id TEXT PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    title TEXT NOT NULL, description TEXT NOT NULL, course TEXT NOT NULL DEFAULT 'algebra-i',
    questions TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0,
    revision INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS RegentsAssignments (
    id TEXT PRIMARY KEY,
    tutor_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    title TEXT NOT NULL, questions TEXT NOT NULL, course TEXT NOT NULL DEFAULT 'algebra-i', source_quiz_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS RegentsAttempts (
    assignment_id TEXT PRIMARY KEY REFERENCES RegentsAssignments(id) ON DELETE CASCADE,
    responses TEXT NOT NULL, review TEXT NOT NULL DEFAULT '{}',
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  'CREATE INDEX IF NOT EXISTS regents_assignment_student ON RegentsAssignments(student_id, created_at DESC)',
  'CREATE INDEX IF NOT EXISTS regents_assignment_tutor ON RegentsAssignments(tutor_id, created_at DESC)',
  'CREATE INDEX IF NOT EXISTS regents_quiz_owner ON RegentsQuizzes(owner_id, updated_at DESC)',
  `CREATE TABLE IF NOT EXISTS RegentsLessonProgress (
    user_id INTEGER NOT NULL REFERENCES Users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL, check_id TEXT NOT NULL, completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, lesson_id, check_id)
  )`,
  `CREATE TABLE IF NOT EXISTS RegentsPublicAttempts (
    id TEXT PRIMARY KEY, browser TEXT NOT NULL, quiz_id TEXT NOT NULL,
    quiz TEXT NOT NULL, expires INTEGER NOT NULL, submitted_hash TEXT
  )`,
  'CREATE INDEX IF NOT EXISTS regents_public_expiry ON RegentsPublicAttempts(expires)',
  `CREATE TABLE IF NOT EXISTS RegentsHints (
    scope TEXT NOT NULL, attempt_id TEXT NOT NULL, question INTEGER NOT NULL,
    claim TEXT NOT NULL, expires INTEGER NOT NULL, reply TEXT,
    PRIMARY KEY (scope, attempt_id, question)
  )`,
  'CREATE INDEX IF NOT EXISTS regents_hint_expiry ON RegentsHints(expires)',
];

// Local tables belong to the private SQLite database. User identities are
// resolved through the application, since the shared Users table lives in Turso.
module.exports = { schema, localSchema: schema.map((sql) => sql.replaceAll(' REFERENCES Users(id) ON DELETE CASCADE', '')) };
