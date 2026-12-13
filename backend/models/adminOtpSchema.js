function adminOtpSchema({ local = false } = {}) {
  return 'CREATE TABLE IF NOT EXISTS AdminOtps (' +
    'id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, code_hash TEXT NOT NULL,' +
    'purpose TEXT NOT NULL, destination TEXT, channel TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP,' +
    'expires_at TEXT NOT NULL, attempts INTEGER DEFAULT 0, consumed_at TEXT, ip TEXT' +
    (local ? '' : ', FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE') + ')';
}

module.exports = adminOtpSchema;
