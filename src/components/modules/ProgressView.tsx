import React, { useEffect, useState } from 'react';
import { Lock, Plus, TrendingUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDailyProgress, saveDailyProgress } from '../../services/dataService';
import { DailyProgressRecord } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, PageHeader, StatusBadge } from '../common/UI';

export const ProgressView: React.FC = () => {
  const { role, subjects, refreshAll, showToast, dataRevision } = useApp();
  const [records, setRecords] = useState<DailyProgressRecord[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [subjectId, setSubjectId] = useState('');
  const [chaptersCovered, setChaptersCovered] = useState('');
  const [topicsCompleted, setTopicsCompleted] = useState('');
  const [homeworkAssigned, setHomeworkAssigned] = useState('');
  const [homeworkCompletion, setHomeworkCompletion] = useState<DailyProgressRecord['homeworkCompletion']>('Completed');
  const [attentiveness, setAttentiveness] = useState(5);
  const [discipline, setDiscipline] = useState(5);
  const [behaviour, setBehaviour] = useState(5);
  const [participation, setParticipation] = useState(5);
  const [understanding, setUnderstanding] = useState(4);
  const [areasToImprove, setAreasToImprove] = useState('');
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [privateTeacherRemarks, setPrivateTeacherRemarks] = useState('');

  useEffect(() => {
    if (role) getDailyProgress(role).then(setRecords);
  }, [role, dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveDailyProgress(role, {
        date,
        durationMinutes: Number(durationMinutes),
        subjectId,
        chaptersCovered,
        topicsCompleted,
        homeworkAssigned,
        homeworkCompletion,
        attentiveness,
        discipline,
        behaviour,
        participation,
        understanding,
        areasToImprove,
        teacherRemarks,
        privateTeacherRemarks,
      });
      setChaptersCovered('');
      setTopicsCompleted('');
      setHomeworkAssigned('');
      setAreasToImprove('');
      setTeacherRemarks('');
      setPrivateTeacherRemarks('');
      setShowForm(false);
      await refreshAll();
      showToast('Daily progress logged.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Student Progress & Daily Class Performance"
        subtitle="Chronological log of topics covered, class ratings, and improvement areas. Private teacher remarks stay hidden from student."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={16} /> Log Daily Class Progress
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>Record Today&apos;s Class Progress</h3>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Class Duration (mins)</label>
              <input type="number" className="input" min={15} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Subject Taught</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Homework Completion</label>
              <select className="select" value={homeworkCompletion} onChange={(e) => setHomeworkCompletion(e.target.value as DailyProgressRecord['homeworkCompletion'])}>
                <option value="Completed">Completed</option>
                <option value="Partial">Partial</option>
                <option value="Not Done">Not Done</option>
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Chapters Covered *</label>
              <input className="input" required value={chaptersCovered} onChange={(e) => setChaptersCovered(e.target.value)} placeholder="e.g., Ch 5: Arithmetic Progressions" />
            </div>
            <div className="form-group">
              <label className="form-label">Topics Completed</label>
              <input className="input" value={topicsCompleted} onChange={(e) => setTopicsCompleted(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Homework Assigned</label>
              <input className="input" value={homeworkAssigned} onChange={(e) => setHomeworkAssigned(e.target.value)} />
            </div>
          </div>

          <div className="grid-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
            {[
              ['Attentiveness', attentiveness, setAttentiveness],
              ['Discipline', discipline, setDiscipline],
              ['Behaviour', behaviour, setBehaviour],
              ['Participation', participation, setParticipation],
              ['Concept Understanding', understanding, setUnderstanding],
            ].map(([label, val, setter]) => (
              <div key={label as string} className="form-group">
                <label className="form-label">{label as string} (1–5)</label>
                <select className="select" value={val as number} onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                </select>
              </div>
            ))}
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Areas Requiring Improvement</label>
              <textarea className="textarea" rows={2} value={areasToImprove} onChange={(e) => setAreasToImprove(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Student-Visible Teacher Remarks</label>
              <textarea className="textarea" rows={2} value={teacherRemarks} onChange={(e) => setTeacherRemarks(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ color: 'var(--rose)' }}>Private Teacher Remarks (Hidden from Student)</label>
              <textarea className="textarea" rows={2} value={privateTeacherRemarks} onChange={(e) => setPrivateTeacherRemarks(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Progress Record</button>
          </div>
        </form>
      )}

      {records.length === 0 ? (
        <EmptyState icon={<TrendingUp size={36} />} title="No class progress logs yet" description="Daily class logs and behaviour/understanding ratings will appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {records.map((r) => (
            <div key={r.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: '0.6rem' }}>
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong>{formatShortDate(r.date)}</strong>
                  <Badge variant="blue">{subMap.get(r.subjectId)?.name}</Badge>
                  <Badge variant="slate">{r.durationMinutes} mins</Badge>
                  <StatusBadge status={`HW: ${r.homeworkCompletion}`} />
                </div>
              </div>

              <div style={{ fontWeight: 700, marginBottom: 4 }}>{r.chaptersCovered}</div>
              {r.topicsCompleted && <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Topics: {r.topicsCompleted}</div>}
              {r.homeworkAssigned && <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Homework Assigned: {r.homeworkAssigned}</div>}

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.65rem 0' }}>
                <Badge variant="green">Attentiveness: {r.attentiveness}/5</Badge>
                <Badge variant="green">Discipline: {r.discipline}/5</Badge>
                <Badge variant="green">Behaviour: {r.behaviour}/5</Badge>
                <Badge variant="blue">Participation: {r.participation}/5</Badge>
                <Badge variant="violet">Understanding: {r.understanding}/5</Badge>
              </div>

              {r.areasToImprove && (
                <div style={{ padding: '0.5rem 0.7rem', background: 'var(--amber-soft)', borderRadius: 8, fontSize: '0.86rem', marginBottom: '0.4rem' }}>
                  <strong>Focus Area:</strong> {r.areasToImprove}
                </div>
              )}
              {r.teacherRemarks && (
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <strong>Teacher Feedback:</strong> {r.teacherRemarks}
                </div>
              )}
              {role === 'teacher' && r.privateTeacherRemarks && (
                <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--rose)' }}>
                  <Lock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  <strong>Private Teacher Observation (Never shown to student):</strong> {r.privateTeacherRemarks}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
