const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'context-dock.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('work','geist','life','health')),
    description TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER REFERENCES goals(id),
    title TEXT NOT NULL,
    objective TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','sleeping','archived')),
    phase TEXT,
    priority TEXT DEFAULT 'normal' CHECK(priority IN ('high','normal','low')),
    estimated_hours REAL,
    actual_hours REAL DEFAULT 0,
    target_date TEXT,
    sleep_reason TEXT,
    archived_date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS parking_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    where_left TEXT NOT NULL,
    next_action TEXT,
    blockers TEXT,
    source TEXT DEFAULT 'manual',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_hours REAL
  );
`);

// Seed data if empty
const count = db.prepare('SELECT COUNT(*) as c FROM goals').get().c;
if (count === 0) {
  const insertGoal = db.prepare('INSERT INTO goals (name, category, description) VALUES (?, ?, ?)');
  const insertProject = db.prepare('INSERT INTO projects (goal_id, title, objective, status, phase, priority, estimated_hours, actual_hours, target_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertNote = db.prepare('INSERT INTO parking_notes (project_id, where_left, next_action, blockers, created_at) VALUES (?, ?, ?, ?, ?)');

  const seed = db.transaction(() => {
    // Goals
    insertGoal.run('Build AI-workforce research identity', 'work', 'Establish credibility in AI-workforce research');
    insertGoal.run('Effective teaching delivery', 'work', 'Deliver high-quality courses');
    insertGoal.run('Physical resilience', 'health', 'Maintain and improve physical health');
    insertGoal.run('Intellectual breadth', 'geist', 'Cultivate broad intellectual curiosity');

    // Projects
    insertProject.run(1, 'ICIS innovation paper', 'Get accepted at ICIS 2026 with innovation-AI paper', 'active', 'Results', 'high', 40, 28, '2026-05-01');
    insertProject.run(1, 'ICIS firm value paper', 'Investigate AI adoption effects on firm value', 'active', 'Methods', 'high', 45, 18, '2026-06-15');
    insertProject.run(2, 'AI for Business - Holzkern', 'Deliver engaging AI workshop for Holzkern team', 'active', 'Delivery', 'normal', 15, 10, '2026-04-20');
    insertProject.run(3, 'Half-marathon training', 'Complete a half-marathon in under 2 hours', 'active', 'Execution', 'normal', null, null, '2026-09-15');
    insertProject.run(4, 'Philosophy reading list', 'Read 12 philosophy books this year', 'sleeping', 'Planning', 'low', null, null, null);

    // Parking notes for ICIS innovation paper
    insertNote.run(1, 'Finished regression analysis on Model 3. R-squared improved to 0.42 after adding interaction terms. Need to check robustness with alternative DV.', 'Run robustness checks with patent_count as alternative DV', 'Waiting for updated firm-level data from Sarah', datetime(-1));
    insertNote.run(1, 'Drafted results section paragraphs 1-3. Tables formatted. Need to add Model 4 with industry fixed effects.', 'Add industry fixed effects to Model 4 and update tables', null, datetime(-4));
    insertNote.run(1, 'Literature review restructured around 3 themes: displacement, augmentation, creation. Added 8 new references from MISQ special issue.', 'Write transition paragraphs between lit review themes', null, datetime(-10));
  });

  seed();
}

function datetime(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().replace('T', ' ').substring(0, 19);
}

module.exports = db;
