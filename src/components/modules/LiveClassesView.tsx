import React, { useEffect, useState } from 'react';
import { Edit3, ExternalLink, Plus, Video, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getMeetings, saveMeeting } from '../../services/dataService';
import { GoogleMeetSession } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, PageHeader, StatusBadge } from '../common/UI';

export const LiveClassesView: React.FC = () => {
  const { role, subjects, refreshAll, showToast, dataRevision } = useApp();
  const [meetings, setMeetings] = useState<GoogleMeetSession[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [startTime, setStartTime] = useState('17:30');
  const [endTime, setEndTime] = useState('18:30');
  const [meetUrl, setMeetUrl] = useState('https://meet.google.com/');
  const [subjectId, setSubjectId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [status, setStatus] = useState<GoogleMeetSession['status']>('Scheduled');

  useEffect(() => {
    getMeetings().then(setMeetings);
  }, [dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const todayStr = todayDateInTz(DUBAI_TZ);
  const todaysMeet = meetings.find((m) => m.date === todayStr && m.status !== 'Cancelled');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !meetUrl.trim()) return;
    try {
      await saveMeeting(role, {
        id: editId,
        title,
        date,
        startTime,
        endTime,
        meetUrl,
        subjectId,
        instructions,
        status,
      });
      setEditId(undefined);
      setTitle('');
      setInstructions('');
      setShowForm(false);
      await refreshAll();
      showToast('Google Meet session saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Live Classes (Google Meet)"
        subtitle="Daily Google Meet classroom links shared each morning. External video conferencing stays on Google Meet."
        actions={
          role === 'teacher' ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditId(undefined);
                setTitle('');
                setDate(todayStr);
                setMeetUrl('https://meet.google.com/');
                setStatus('Scheduled');
                setShowForm((v) => !v);
              }}
            >
              <Plus size={16} /> Share Google Meet Link
            </button>
          ) : undefined
        }
      />

      {todaysMeet && (
        <div
          className="card"
          style={{
            marginBottom: '1.25rem',
            background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
            color: '#fff',
            border: 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', marginBottom: 6 }}>
                TODAY&apos;S SESSION • {subMap.get(todaysMeet.subjectId)?.name}
              </span>
              <h2 style={{ margin: '0.2rem 0' }}>{todaysMeet.title}</h2>
              <p style={{ margin: 0, color: '#DBEAFE' }}>
                {formatShortDate(todaysMeet.date)} • {todaysMeet.startTime} – {todaysMeet.endTime} (Dubai Time)
                {todaysMeet.instructions ? ` • ${todaysMeet.instructions}` : ''}
              </p>
            </div>
            <a
              href={todaysMeet.meetUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-lg"
              style={{ background: '#fff', color: '#1E40AF', fontWeight: 800 }}
            >
              <Video size={20} /> Join Class on Google Meet <ExternalLink size={15} />
            </a>
          </div>
        </div>
      )}

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Edit / Replace Google Meet Session' : 'New Google Meet Session'}</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Meeting Title *</label>
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Daily Mathematics Tuition" />
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value as GoogleMeetSession['status'])}>
                <option value="Scheduled">Scheduled</option>
                <option value="Live">Live</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Start Time (Dubai GST)</label>
              <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">End Time (Dubai GST)</label>
              <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Google Meet URL *</label>
            <input type="url" className="input" required value={meetUrl} onChange={(e) => setMeetUrl(e.target.value)} placeholder="https://meet.google.com/xxx-yyyy-zzz" />
          </div>
          <div className="form-group">
            <label className="form-label">Additional Instructions</label>
            <input className="input" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Books, worksheets, or calculators needed..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Meeting</button>
          </div>
        </form>
      )}

      {meetings.length === 0 ? (
        <EmptyState icon={<Video size={36} />} title="No Google Meet sessions yet" description="Scheduled and past Google Meet classes appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {meetings.map((m) => (
            <div key={m.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                    <Badge variant="blue">{subMap.get(m.subjectId)?.name}</Badge>
                    <StatusBadge status={m.status} />
                  </div>
                  <h3 style={{ margin: '0 0 0.2rem' }}>{m.title}</h3>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {formatShortDate(m.date)} • {m.startTime} – {m.endTime} (Dubai)
                    {m.instructions && ` • ${m.instructions}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {m.status !== 'Cancelled' && (
                    <a href={m.meetUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                      <ExternalLink size={14} /> Join Meet
                    </a>
                  )}
                  {role === 'teacher' && (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditId(m.id);
                          setTitle(m.title);
                          setDate(m.date);
                          setStartTime(m.startTime);
                          setEndTime(m.endTime);
                          setMeetUrl(m.meetUrl);
                          setSubjectId(m.subjectId);
                          setInstructions(m.instructions);
                          setStatus(m.status);
                          setShowForm(true);
                        }}
                      >
                        <Edit3 size={14} /> Edit / Replace Link
                      </button>
                      {m.status !== 'Cancelled' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--rose)' }}
                          onClick={async () => {
                            await saveMeeting(role, { ...m, status: 'Cancelled' });
                            await refreshAll();
                            showToast('Meeting cancelled.', 'info');
                          }}
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
