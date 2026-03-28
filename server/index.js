require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// --- AI setup ---
let anthropic = null;
try {
  if (process.env.ANTHROPIC_API_KEY) {
    const Anthropic = require('@anthropic-ai/sdk');
    anthropic = new Anthropic.default();
  }
} catch (e) {
  console.log('Anthropic SDK not available, AI features disabled');
}

// ==================== GOALS ====================
app.get('/api/goals', (req, res) => {
  const { category } = req.query;
  if (category) {
    res.json(db.prepare('SELECT * FROM goals WHERE category = ? ORDER BY name').all(category));
  } else {
    res.json(db.prepare('SELECT * FROM goals ORDER BY name').all());
  }
});

app.post('/api/goals', (req, res) => {
  const { name, category, description } = req.body;
  const result = db.prepare('INSERT INTO goals (name, category, description) VALUES (?, ?, ?)').run(name, category, description || null);
  res.json({ id: result.lastInsertRowid });
});

// ==================== PROJECTS ====================
app.get('/api/projects', (req, res) => {
  const { category, status } = req.query;
  let sql = `
    SELECT p.*, g.name as goal_name, g.category as category,
      (SELECT MAX(pn.created_at) FROM parking_notes pn WHERE pn.project_id = p.id) as last_note_at
    FROM projects p
    LEFT JOIN goals g ON p.goal_id = g.id
    WHERE 1=1
  `;
  const params = [];
  if (category) { sql += ' AND g.category = ?'; params.push(category); }
  if (status) { sql += ' AND p.status = ?'; params.push(status); }
  sql += ' ORDER BY p.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/projects/:id', (req, res) => {
  const project = db.prepare(`
    SELECT p.*, g.name as goal_name, g.category as category
    FROM projects p
    LEFT JOIN goals g ON p.goal_id = g.id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  res.json(project);
});

app.post('/api/projects', (req, res) => {
  const { goal_id, title, objective, phase, priority, estimated_hours, target_date } = req.body;
  const result = db.prepare(
    'INSERT INTO projects (goal_id, title, objective, phase, priority, estimated_hours, target_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(goal_id, title, objective || null, phase || null, priority || 'normal', estimated_hours || null, target_date || null);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/projects/:id', (req, res) => {
  const fields = req.body;
  const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
  const values = Object.values(fields);
  db.prepare(`UPDATE projects SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ==================== PARKING NOTES ====================
app.get('/api/projects/:id/notes', (req, res) => {
  res.json(db.prepare('SELECT * FROM parking_notes WHERE project_id = ? ORDER BY created_at DESC').all(req.params.id));
});

app.post('/api/projects/:id/notes', (req, res) => {
  const { where_left, next_action, blockers, source } = req.body;
  const result = db.prepare(
    'INSERT INTO parking_notes (project_id, where_left, next_action, blockers, source) VALUES (?, ?, ?, ?, ?)'
  ).run(req.params.id, where_left, next_action || null, blockers || null, source || 'manual');
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/notes/:id', (req, res) => {
  const { where_left, next_action, blockers } = req.body;
  db.prepare('UPDATE parking_notes SET where_left = ?, next_action = ?, blockers = ? WHERE id = ?')
    .run(where_left, next_action || null, blockers || null, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/notes/:id', (req, res) => {
  db.prepare('DELETE FROM parking_notes WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ==================== SESSIONS ====================
app.get('/api/projects/:id/sessions', (req, res) => {
  res.json(db.prepare('SELECT * FROM sessions WHERE project_id = ? ORDER BY started_at DESC').all(req.params.id));
});

app.post('/api/projects/:id/sessions/start', (req, res) => {
  const result = db.prepare('INSERT INTO sessions (project_id, started_at) VALUES (?, datetime(\'now\'))').run(req.params.id);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/sessions/:id/stop', (req, res) => {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(req.params.id);
  if (!session) return res.status(404).json({ error: 'Not found' });
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const start = new Date(session.started_at.replace(' ', 'T') + 'Z');
  const durationHours = (Date.now() - start.getTime()) / 3600000;
  db.prepare('UPDATE sessions SET ended_at = ?, duration_hours = ? WHERE id = ?').run(now, Math.round(durationHours * 100) / 100, req.params.id);
  db.prepare('UPDATE projects SET actual_hours = actual_hours + ? WHERE id = ?').run(Math.round(durationHours * 100) / 100, session.project_id);
  res.json({ ok: true, duration_hours: Math.round(durationHours * 100) / 100 });
});

// ==================== STATS ====================
app.get('/api/stats', (req, res) => {
  const active = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'active'").get().c;
  const sleeping = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'sleeping'").get().c;
  const categories = db.prepare(`
    SELECT g.category, COUNT(p.id) as count
    FROM projects p JOIN goals g ON p.goal_id = g.id
    WHERE p.status = 'active'
    GROUP BY g.category
  `).all();
  const counts = { work: 0, geist: 0, life: 0, health: 0 };
  categories.forEach(r => { counts[r.category] = r.count; });
  res.json({ active, sleeping, counts });
});

// ==================== AI ====================
app.post('/api/ai/briefing', async (req, res) => {
  if (!anthropic) return res.status(503).json({ error: 'AI features unavailable. Add ANTHROPIC_API_KEY to .env file.' });
  try {
    const { project_id } = req.body;
    const project = db.prepare('SELECT p.*, g.name as goal_name FROM projects p LEFT JOIN goals g ON p.goal_id = g.id WHERE p.id = ?').get(project_id);
    const notes = db.prepare('SELECT * FROM parking_notes WHERE project_id = ? ORDER BY created_at DESC LIMIT 5').all(project_id);

    const prompt = `You are a project briefing assistant. Given the following project and its recent parking notes, provide a concise briefing to help the user resume work. Include: current status summary, key context, suggested next steps, and any blockers to address.

Project: ${project.title}
Objective: ${project.objective || 'Not set'}
Phase: ${project.phase || 'Not set'}
Hours: ${project.actual_hours || 0}/${project.estimated_hours || '?'} estimated
Target: ${project.target_date || 'Not set'}

Recent parking notes (newest first):
${notes.map(n => `[${n.created_at}]
  Where left: ${n.where_left}
  Next action: ${n.next_action || 'None'}
  Blockers: ${n.blockers || 'None'}`).join('\n\n')}

Provide a brief, actionable briefing in 3-5 short paragraphs.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 600,
      messages: [{ role: 'user', content: prompt }],
    });
    res.json({ briefing: message.content[0].text });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/ai/parse-paste', async (req, res) => {
  if (!anthropic) return res.status(503).json({ error: 'AI features unavailable. Add ANTHROPIC_API_KEY to .env file.' });
  try {
    const { text } = req.body;
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 400,
      messages: [{ role: 'user', content: `Extract a parking note from this LLM conversation paste. Return ONLY valid JSON with these fields:
- whereLeft: string (summary of where work was left off)
- nextAction: string (the next concrete action to take)
- blockers: string (any blockers mentioned, or empty string)

Text to parse:
${text}` }],
    });
    const json = JSON.parse(message.content[0].text);
    res.json(json);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
