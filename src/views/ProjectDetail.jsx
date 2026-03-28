import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { api } from '../api';
import { CATEGORIES, staleness, timeAgo, daysUntil } from '../utils';

const inputStyle = { borderBottom: '1px solid var(--border)', background: 'transparent', color: 'var(--fg)' };

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [showNote, setShowNote] = useState(false);
  const [showSleep, setShowSleep] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [noteForm, setNoteForm] = useState({ where_left: '', next_action: '', blockers: '' });
  const [sleepReason, setSleepReason] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pastePreview, setPastePreview] = useState(null);
  const [briefing, setBriefing] = useState(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const load = () => {
    api.getProject(id).then(setProject);
    api.getNotes(id).then(setNotes);
  };
  useEffect(load, [id]);

  if (!project) return <Layout><div className="text-center py-20 text-sm" style={{ color: 'var(--fg-muted)' }}>Loading...</div></Layout>;

  const cat = CATEGORIES[project.category] || CATEGORIES.work;
  const s = staleness(notes[0]?.created_at);
  const days = daysUntil(project.target_date);
  const remaining = project.estimated_hours ? Math.max(0, project.estimated_hours - (project.actual_hours || 0)) : null;
  const pace = remaining && days && days > 0 ? (remaining / days) : null;
  const progress = project.estimated_hours ? Math.min(100, ((project.actual_hours || 0) / project.estimated_hours) * 100) : null;

  const handleAddNote = async () => {
    await api.createNote(id, noteForm);
    setShowNote(false);
    setNoteForm({ where_left: '', next_action: '', blockers: '' });
    load();
  };

  const handleSleep = async () => {
    await api.updateProject(id, { status: 'sleeping', sleep_reason: sleepReason });
    setSleepReason('');
    setShowSleep(false);
    load();
  };

  const handleWake = async () => {
    await api.updateProject(id, { status: 'active', sleep_reason: null });
    load();
  };

  const handleArchive = async () => {
    await api.updateProject(id, { status: 'archived', archived_date: new Date().toISOString().split('T')[0] });
    load();
  };

  const handleBriefing = async () => {
    setBriefingLoading(true);
    setAiError('');
    try {
      const res = await api.getBriefing(id);
      setBriefing(res.briefing);
    } catch (e) {
      setAiError(e.message);
    }
    setBriefingLoading(false);
  };

  const handleParsePaste = async () => {
    setAiError('');
    try {
      const res = await api.parsePaste(id, pasteText);
      setPastePreview(res);
    } catch (e) {
      setAiError(e.message);
    }
  };

  const handleConfirmPaste = async () => {
    await api.createNote(id, {
      where_left: pastePreview.whereLeft,
      next_action: pastePreview.nextAction,
      blockers: pastePreview.blockers,
      source: 'llm-paste',
    });
    setShowPaste(false);
    setPasteText('');
    setPastePreview(null);
    load();
  };

  const handleStartWorking = async () => {
    const res = await api.startSession(id);
    navigate(`/session/${id}`, { state: { sessionId: res.id } });
  };

  const latestNote = notes[0];
  const olderNotes = notes.slice(1);

  const btnStyle = { border: '1px solid var(--border)', color: 'var(--fg-muted)' };

  return (
    <Layout>
      <button onClick={() => navigate(`/category/${project.category}`)} className="text-xs uppercase tracking-widest mb-6 inline-block transition-colors" style={{ color: 'var(--fg-muted)' }}>
        &larr; {cat.label}
      </button>

      {/* Header */}
      <div className="flex items-start gap-3 mb-2">
        <span className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: s.color }} />
        <h1 className="text-xl font-medium tracking-tight">{project.title}</h1>
      </div>
      {project.objective && <p className="text-sm mb-6 ml-5" style={{ color: 'var(--fg-muted)' }}>{project.objective}</p>}

      {/* Meta grid */}
      <div className="grid grid-cols-4 mb-6" style={{ gap: '1px', background: 'var(--border)', border: '1px solid var(--border)' }}>
        {[
          { label: 'Phase', value: project.phase || '--' },
          { label: 'Priority', value: project.priority },
          { label: 'Target', value: project.target_date || '--' },
          { label: 'Days left', value: days != null ? days : '--' },
        ].map((item, i) => (
          <div key={i} className="px-4 py-3" style={{ background: 'var(--bg-card)' }}>
            <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>{item.label}</div>
            <div className="text-sm font-medium mt-1 capitalize">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Goal badge */}
      {project.goal_name && (
        <div className="inline-block text-[11px] uppercase tracking-widest px-3 py-1 mb-6" style={{ border: `1px solid ${cat.color}`, color: cat.color }}>
          {project.goal_name}
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-4 mb-6" style={{ gap: '1px', background: 'var(--border)', border: '1px solid var(--border)' }}>
        {[
          { label: 'Logged', value: `${project.actual_hours || 0}h` },
          { label: 'Estimated', value: project.estimated_hours ? `${project.estimated_hours}h` : '--' },
          { label: 'Remaining', value: remaining != null ? `${remaining}h` : '--' },
          { label: 'Req. pace', value: pace != null ? `${pace.toFixed(1)}h/d` : '--', alert: pace && pace > 2 },
        ].map((item, i) => (
          <div key={i} className="px-4 py-3" style={{ background: 'var(--bg-card)' }}>
            <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>{item.label}</div>
            <div className={`text-sm font-medium mt-1 ${item.alert ? 'text-[#E24B4A]' : ''}`}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      {progress != null && (
        <div className="w-full h-[2px] mb-8" style={{ background: 'var(--border)' }}>
          <div className="h-[2px] transition-all" style={{ width: `${progress}%`, backgroundColor: cat.color }} />
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2 mb-8">
        {project.status === 'active' ? (
          <button onClick={() => setShowSleep(true)} className="px-3 py-1.5 text-xs uppercase tracking-wide transition-colors" style={btnStyle}>Sleep</button>
        ) : project.status === 'sleeping' ? (
          <button onClick={handleWake} className="px-3 py-1.5 text-xs uppercase tracking-wide transition-colors" style={btnStyle}>Wake</button>
        ) : null}
        <button onClick={() => setShowNote(true)} className="px-3 py-1.5 text-xs uppercase tracking-wide transition-colors" style={btnStyle}>+ Note</button>
        <button onClick={() => setShowPaste(true)} className="px-3 py-1.5 text-xs uppercase tracking-wide transition-colors" style={btnStyle}>Paste from LLM</button>
        <button onClick={handleStartWorking} className="px-4 py-1.5 text-xs uppercase tracking-wide font-medium transition-colors" style={{ border: `2px solid ${cat.color}`, color: cat.color }}>
          Start working
        </button>
      </div>

      {/* AI Briefing */}
      <div className="mb-8">
        <button onClick={handleBriefing} disabled={briefingLoading} className="px-3 py-1.5 text-xs uppercase tracking-wide transition-colors" style={{ border: '1px solid #CECBF6', color: '#3C3489' }}>
          {briefingLoading ? 'Generating...' : 'Ask Claude for briefing'}
        </button>
        {aiError && <div className="mt-2 text-xs text-[#E24B4A]">{aiError}</div>}
        {briefing && (
          <div className="mt-4 p-5 text-sm whitespace-pre-wrap" style={{ borderLeft: '2px solid #CECBF6', background: '#F7F7FE', color: '#3C3489' }}>
            {briefing}
          </div>
        )}
      </div>

      {/* Where you left off */}
      <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: 'var(--fg-muted)' }}>Where you left off</div>
      {latestNote ? (
        <div className="pl-5 py-4 mb-6" style={{ borderLeft: '2px solid #5DCAA5' }}>
          <div className="text-[11px] mb-2" style={{ color: 'var(--fg-muted)' }}>{timeAgo(latestNote.created_at)}</div>
          <p className="text-sm leading-relaxed mb-3">{latestNote.where_left}</p>
          {latestNote.next_action && (
            <div className="text-sm"><span className="text-[10px] uppercase tracking-widest mr-2" style={{ color: 'var(--fg-muted)' }}>Next</span>{latestNote.next_action}</div>
          )}
          {latestNote.blockers && (
            <div className="text-sm mt-1"><span className="text-[10px] uppercase tracking-widest text-[#E24B4A] mr-2">Blocked</span>{latestNote.blockers}</div>
          )}
        </div>
      ) : (
        <div className="text-sm mb-6" style={{ color: 'var(--fg-muted)' }}>No parking notes yet.</div>
      )}

      {/* Session log */}
      {olderNotes.length > 0 && (
        <>
          <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: 'var(--fg-muted)' }}>Session log</div>
          <div className="space-y-px mb-8">
            {olderNotes.map(n => (
              <div key={n.id} className="px-5 py-3" style={{ border: '1px solid var(--border)' }}>
                <div className="text-[11px] mb-1" style={{ color: 'var(--fg-muted)' }}>{timeAgo(n.created_at)}</div>
                <p className="text-sm">{n.where_left}</p>
                {n.next_action && <p className="text-xs mt-1" style={{ color: 'var(--fg-muted)' }}>Next: {n.next_action}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Footer actions */}
      <div className="flex gap-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
        <button onClick={handleArchive} className="text-xs uppercase tracking-wide transition-colors" style={{ color: 'var(--fg-muted)' }}>Archive</button>
      </div>

      {/* Note Modal */}
      <Modal open={showNote} onClose={() => setShowNote(false)} title="Parking Note">
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Where you left off *</label>
            <textarea className="w-full px-0 py-2 text-sm focus:outline-none h-24 resize-none" style={inputStyle} value={noteForm.where_left} onChange={e => setNoteForm({ ...noteForm, where_left: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Next action</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={noteForm.next_action} onChange={e => setNoteForm({ ...noteForm, next_action: e.target.value })} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Blockers</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={noteForm.blockers} onChange={e => setNoteForm({ ...noteForm, blockers: e.target.value })} />
          </div>
          <button onClick={handleAddNote} disabled={!noteForm.where_left} className="w-full py-2.5 text-sm uppercase tracking-wide font-medium disabled:opacity-30 transition-colors" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>Save</button>
        </div>
      </Modal>

      {/* Sleep Modal */}
      <Modal open={showSleep} onClose={() => setShowSleep(false)} title="Sleep Project">
        <div className="space-y-5">
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>Sleeping projects are paused and won't count toward your active total.</p>
          <div>
            <label className="block text-[11px] uppercase tracking-widest mb-1" style={{ color: 'var(--fg-muted)' }}>Reason</label>
            <input className="w-full px-0 py-2 text-sm focus:outline-none" style={inputStyle} value={sleepReason} onChange={e => setSleepReason(e.target.value)} placeholder="Waiting for feedback..." />
          </div>
          <button onClick={handleSleep} className="w-full py-2.5 text-sm uppercase tracking-wide font-medium transition-colors" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>Put to Sleep</button>
        </div>
      </Modal>

      {/* Paste from LLM Modal */}
      <Modal open={showPaste} onClose={() => { setShowPaste(false); setPastePreview(null); setPasteText(''); }} title="Paste from LLM">
        <div className="space-y-5">
          {!pastePreview ? (
            <>
              <textarea className="w-full px-3 py-2 text-sm focus:outline-none h-40 resize-none" style={{ border: '1px solid var(--border)', background: 'transparent', color: 'var(--fg)' }} placeholder="Paste your LLM conversation here..." value={pasteText} onChange={e => setPasteText(e.target.value)} />
              {aiError && <div className="text-xs text-[#E24B4A]">{aiError}</div>}
              <button onClick={handleParsePaste} disabled={!pasteText} className="w-full py-2.5 text-sm uppercase tracking-wide disabled:opacity-30 transition-colors" style={{ border: '1px solid #CECBF6', color: '#3C3489' }}>Extract parking note</button>
            </>
          ) : (
            <>
              <div className="p-4 text-sm space-y-2" style={{ borderLeft: '2px solid #CECBF6', background: '#F7F7FE' }}>
                <div><span className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Where left: </span><span style={{ color: '#3C3489' }}>{pastePreview.whereLeft}</span></div>
                <div><span className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Next action: </span><span style={{ color: '#3C3489' }}>{pastePreview.nextAction}</span></div>
                <div><span className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--fg-muted)' }}>Blockers: </span><span style={{ color: '#3C3489' }}>{pastePreview.blockers || 'None'}</span></div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setPastePreview(null)} className="flex-1 py-2 text-sm transition-colors" style={{ border: '1px solid var(--border)' }}>Back</button>
                <button onClick={handleConfirmPaste} className="flex-1 py-2 text-sm font-medium transition-colors" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>Confirm</button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </Layout>
  );
}
