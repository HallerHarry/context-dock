import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { api } from '../api';

const inputStyle = { borderBottom: '1px solid var(--border)', background: 'transparent', color: 'var(--fg)' };

export default function Session() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionId = useRef(location.state?.sessionId);
  const [project, setProject] = useState(null);
  const [latestNote, setLatestNote] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [showStop, setShowStop] = useState(false);
  const [form, setForm] = useState({ where_left: '', next_action: '', blockers: '' });
  const startTime = useRef(Date.now());

  useEffect(() => {
    api.getProject(id).then(setProject);
    api.getNotes(id).then(notes => setLatestNote(notes[0] || null));
  }, [id]);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStop = async () => {
    if (!form.where_left) return;
    if (sessionId.current) {
      await api.stopSession(sessionId.current);
    }
    await api.createNote(id, {
      where_left: form.where_left,
      next_action: form.next_action,
      blockers: form.blockers,
      source: 'session',
    });
    navigate(`/project/${id}`);
  };

  if (!project) return <Layout><div className="text-center py-20 text-sm" style={{ color: 'var(--fg-muted)' }}>Loading...</div></Layout>;

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="text-[11px] mb-3 uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Working on</div>
        <h1 className="text-2xl font-medium tracking-tight mb-1">{project.title}</h1>
        {project.objective && <p className="text-sm mb-10" style={{ color: 'var(--fg-muted)' }}>{project.objective}</p>}

        <div className="text-6xl font-light mb-10 tabular-nums tracking-tight" style={{ fontFamily: 'ui-monospace, monospace' }}>{formatTime(elapsed)}</div>

        {latestNote && (
          <div className="max-w-md w-full p-5 mb-10 text-left" style={{ border: '1px solid var(--border)' }}>
            <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--fg-muted)' }}>Last context</div>
            <p className="text-sm leading-relaxed">{latestNote.where_left}</p>
            {latestNote.next_action && <p className="text-xs mt-2" style={{ color: 'var(--fg-muted)' }}>Next: {latestNote.next_action}</p>}
          </div>
        )}

        <button
          onClick={() => setShowStop(true)}
          className="px-8 py-3 text-sm uppercase tracking-widest transition-colors"
          style={{ background: 'var(--fg)', color: 'var(--bg)' }}
        >
          Stop working
        </button>
      </div>

      <Modal open={showStop} onClose={() => setShowStop(false)} title="Park your context">
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Where you left off *</label>
            <textarea className="w-full px-0 py-2 text-sm focus:outline-none h-24 resize-none" style={inputStyle} value={form.where_left} onChange={e => setForm({ ...form, where_left: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Next action</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.next_action} onChange={e => setForm({ ...form, next_action: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Blockers</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={form.blockers} onChange={e => setForm({ ...form, blockers: e.target.value })} />
          </div>
          <button onClick={handleStop} disabled={!form.where_left} className="w-full py-2.5 text-sm uppercase tracking-wide font-medium disabled:opacity-30 transition-colors" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>
            Save & Stop
          </button>
        </div>
      </Modal>
    </Layout>
  );
}
