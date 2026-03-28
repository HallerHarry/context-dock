import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { api } from '../api';
import { CATEGORIES, staleness } from '../utils';

const inputStyle = { borderBottom: '1px solid var(--border)', background: 'transparent', color: 'var(--fg)' };

export default function Category() {
  const { category } = useParams();
  const navigate = useNavigate();
  const cat = CATEGORIES[category];
  const [projects, setProjects] = useState([]);
  const [goals, setGoals] = useState([]);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: '', objective: '', goal_id: '', newGoalName: '', phase: '', priority: 'normal', estimated_hours: '', target_date: '' });

  const load = () => {
    api.getProjects({ category }).then(setProjects);
    api.getGoals(category).then(setGoals);
  };
  useEffect(load, [category]);

  const active = projects.filter(p => p.status === 'active');
  const sleeping = projects.filter(p => p.status === 'sleeping');
  const archived = projects.filter(p => p.status === 'archived');

  const goalGroups = {};
  active.forEach(p => {
    const gid = p.goal_id || 0;
    if (!goalGroups[gid]) goalGroups[gid] = { name: p.goal_name || 'Ungrouped', projects: [] };
    goalGroups[gid].projects.push(p);
  });
  const priorityOrder = { high: 0, normal: 1, low: 2 };
  Object.values(goalGroups).forEach(g => g.projects.sort((a, b) => (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1)));

  const handleCreate = async () => {
    let goalId = form.goal_id;
    if (form.goal_id === 'new' && form.newGoalName) {
      const res = await api.createGoal({ name: form.newGoalName, category });
      goalId = res.id;
    }
    await api.createProject({
      goal_id: goalId || null,
      title: form.title,
      objective: form.objective,
      phase: form.phase,
      priority: form.priority,
      estimated_hours: form.estimated_hours ? Number(form.estimated_hours) : null,
      target_date: form.target_date || null,
    });
    setShowNew(false);
    setForm({ title: '', objective: '', goal_id: '', newGoalName: '', phase: '', priority: 'normal', estimated_hours: '', target_date: '' });
    load();
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')} className="text-sm transition-colors" style={{ color: 'var(--fg-muted)' }}>&larr;</button>
          <h1 className="text-sm font-medium uppercase tracking-widest" style={{ color: cat.color, letterSpacing: '0.12em' }}>{cat.label}</h1>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="text-xs uppercase tracking-wide px-4 py-2 transition-colors"
          style={{ border: `1px solid ${cat.color}`, color: cat.color, letterSpacing: '0.05em' }}
        >
          + Project
        </button>
      </div>

      {Object.entries(goalGroups).map(([gid, group]) => (
        <div key={gid} className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-6 h-[2px]" style={{ backgroundColor: cat.color }} />
            <span className="text-xs font-medium uppercase tracking-widest" style={{ letterSpacing: '0.1em', color: 'var(--fg-muted)' }}>
              {group.name}
            </span>
            <span className="text-xs" style={{ color: 'var(--fg-muted)' }}>{group.projects.length}</span>
          </div>
          <div style={{ border: '1px solid var(--border)' }}>
            {group.projects.map((p, i) => {
              const s = staleness(p.last_note_at);
              return (
                <button
                  key={p.id}
                  onClick={() => navigate(`/project/${p.id}`)}
                  className={`w-full text-left px-5 py-4 flex items-center gap-4 transition-opacity hover:opacity-70 ${p.priority === 'low' ? 'opacity-50' : ''}`}
                  style={{
                    borderTop: i > 0 ? '1px solid var(--border-subtle)' : 'none',
                    borderLeft: p.priority === 'high' ? `2px solid ${cat.color}` : 'none',
                  }}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} title={s.label} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    {p.objective && <div className="text-xs truncate mt-0.5" style={{ color: 'var(--fg-muted)' }}>{p.objective}</div>}
                  </div>
                  <span className="text-[11px] shrink-0 uppercase tracking-wide" style={{ color: 'var(--fg-muted)' }}>{p.phase}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {sleeping.length > 0 && (
        <div className="mb-8">
          <div className="text-[11px] font-medium mb-3 uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Sleeping</div>
          <div style={{ border: '1px dashed var(--border)' }}>
            {sleeping.map((p, i) => (
              <button key={p.id} onClick={() => navigate(`/project/${p.id}`)} className="w-full text-left px-5 py-3 flex items-center gap-3 opacity-60 hover:opacity-100 transition-opacity"
                style={{ borderTop: i > 0 ? '1px solid var(--border-subtle)' : 'none' }}>
                <div className="flex-1">
                  <span className="text-sm">{p.title}</span>
                  {p.sleep_reason && <span className="ml-2 text-[11px] px-2 py-0.5" style={{ color: 'var(--fg-muted)', border: '1px solid var(--border)' }}>{p.sleep_reason}</span>}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {archived.length > 0 && (
        <div className="mb-8 opacity-40">
          <div className="text-[11px] font-medium mb-3 uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Archived</div>
          {archived.map(p => (
            <div key={p.id} className="px-5 py-2 text-xs" style={{ color: 'var(--fg-muted)' }}>
              {p.title} &middot; {p.actual_hours || 0}h &middot; {p.archived_date || ''}
            </div>
          ))}
        </div>
      )}

      {/* New Project Modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="New Project">
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Title</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Objective</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.objective} onChange={e => setForm({ ...form, objective: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-muted)' }}>Goal</label>
            <div className="space-y-1">
              {goals.map(g => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setForm({ ...form, goal_id: String(g.id) })}
                  className="w-full text-left px-3 py-2 text-sm transition-colors"
                  style={{
                    border: form.goal_id === String(g.id) ? '1px solid var(--fg)' : '1px solid var(--border)',
                    background: form.goal_id === String(g.id) ? 'var(--border-subtle)' : 'transparent',
                  }}
                >
                  {g.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setForm({ ...form, goal_id: 'new' })}
                className="w-full text-left px-3 py-2 text-sm transition-colors"
                style={{
                  border: form.goal_id === 'new' ? '1px solid var(--fg)' : '1px dashed var(--border)',
                  background: form.goal_id === 'new' ? 'var(--border-subtle)' : 'transparent',
                  color: form.goal_id === 'new' ? 'var(--fg)' : 'var(--fg-muted)',
                }}
              >
                + New goal
              </button>
            </div>
            {form.goal_id === 'new' && (
              <input
                className="w-full px-0 py-2 text-sm focus:outline-none mt-3"
                style={inputStyle}
                placeholder="Goal name"
                value={form.newGoalName}
                onChange={e => setForm({ ...form, newGoalName: e.target.value })}
                autoFocus
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Phase</label>
              <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })} placeholder="Planning, Methods..." />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Est. Hours</label>
              <input type="number" className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.estimated_hours} onChange={e => setForm({ ...form, estimated_hours: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-muted)' }}>Priority</label>
            <div className="flex gap-1">
              {['high', 'normal', 'low'].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm({ ...form, priority: p })}
                  className="flex-1 py-1.5 text-xs uppercase tracking-wide transition-colors"
                  style={{
                    border: '1px solid var(--border)',
                    background: form.priority === p ? 'var(--fg)' : 'transparent',
                    color: form.priority === p ? 'var(--bg)' : 'var(--fg-muted)',
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Target Date</label>
            <input type="date" className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.target_date} onChange={e => setForm({ ...form, target_date: e.target.value })} />
          </div>
          <button
            onClick={handleCreate}
            disabled={!form.title}
            className="w-full py-2.5 text-sm uppercase tracking-wide font-medium disabled:opacity-30 transition-colors"
            style={{ background: 'var(--fg)', color: 'var(--bg)' }}
          >
            Create
          </button>
        </div>
      </Modal>
    </Layout>
  );
}
