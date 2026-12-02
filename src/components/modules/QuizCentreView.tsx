import React, { useEffect, useState } from 'react';
import { ExternalLink, Gamepad2, Lock, Plus, Unlock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getQuizzes,
  launchStudentQuiz,
  QuizWithEligibility,
  saveDailyQuiz,
} from '../../services/dataService';
import { DailyQuiz } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, PageHeader, StatusBadge } from '../common/UI';

export const QuizCentreView: React.FC = () => {
  const { role, subjects, chapters, refreshAll, showToast, dataRevision } = useApp();
  const [quizzes, setQuizzes] = useState<QuizWithEligibility[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [externalUrl, setExternalUrl] = useState('https://www.blooket.com/');
  const [available, setAvailable] = useState(true);
  const [assignedToStudent, setAssignedToStudent] = useState(true);
  const [completionStatus, setCompletionStatus] = useState<DailyQuiz['completionStatus']>('Available');
  const [marksObtained, setMarksObtained] = useState('');
  const [maxMarks, setMaxMarks] = useState('10');
  const [teacherRemarks, setTeacherRemarks] = useState('');

  useEffect(() => {
    if (role) getQuizzes(role).then(setQuizzes);
  }, [role, dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  const subjectChapters = chapters.filter((c) => c.subjectId === subjectId);
  useEffect(() => {
    if (subjectChapters.length && !subjectChapters.some((c) => c.id === chapterId)) {
      setChapterId(subjectChapters[0].id);
    }
  }, [subjectId, subjectChapters, chapterId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const chMap = new Map(chapters.map((c) => [c.id, c]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !externalUrl.trim()) return;
    try {
      await saveDailyQuiz(role, {
        id: editId,
        date,
        subjectId,
        chapterId,
        title,
        instructions,
        externalUrl,
        available,
        assignedToStudent,
        completionStatus,
        marksObtained: marksObtained !== '' ? Number(marksObtained) : null,
        maxMarks: Number(maxMarks) || 10,
        teacherRemarks,
      });
      setEditId(undefined);
      setTitle('');
      setInstructions('');
      setMarksObtained('');
      setTeacherRemarks('');
      setShowForm(false);
      await refreshAll();
      showToast('Quiz entry saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleOpenQuiz = async (q: QuizWithEligibility) => {
    try {
      const url = await launchStudentQuiz(role, q.id);
      await refreshAll();
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Daily Quiz Centre"
        subtitle="External Booklet / Blooket / Quizizz quizzes. Student access requires BOTH teacher assignment AND ≥ 4/5 daily reward points."
        actions={
          role === 'teacher' ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditId(undefined);
                setTitle('');
                setInstructions('');
                setMarksObtained('');
                setTeacherRemarks('');
                setShowForm((v) => !v);
              }}
            >
              <Plus size={16} /> Create / Assign Quiz
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Quiz Entry' : 'Assign External Quiz'}</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Assignment Date (matched to Reward Points)</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Chapter</label>
              <select className="select" value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
                {subjectChapters.map((c) => <option key={c.id} value={c.id}>Ch {c.number}: {c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Quiz Title *</label>
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Blooket Quadratic Rapid Fire" />
            </div>
            <div className="form-group">
              <label className="form-label">External Quiz URL *</label>
              <input type="url" className="input" required value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Instructions</label>
            <textarea className="textarea" rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          </div>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Completion Status</label>
              <select className="select" value={completionStatus} onChange={(e) => setCompletionStatus(e.target.value as DailyQuiz['completionStatus'])}>
                <option value="Available">Available</option>
                <option value="Opened">Opened</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Marks Obtained (optional)</label>
              <input type="number" className="input" min={0} value={marksObtained} onChange={(e) => setMarksObtained(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Marks</label>
              <input type="number" className="input" min={1} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Teacher Remarks</label>
              <input className="input" value={teacherRemarks} onChange={(e) => setTeacherRemarks(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1.25rem', marginBottom: '0.85rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} /> Quiz Available
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={assignedToStudent} onChange={(e) => setAssignedToStudent(e.target.checked)} /> Assigned to Eligible Student
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Quiz</button>
          </div>
        </form>
      )}

      {quizzes.length === 0 ? (
        <EmptyState icon={<Gamepad2 size={36} />} title="No quizzes assigned yet" description="Assigned daily quizzes appear here and unlock automatically when daily reward points are 4/5 or 5/5." />
      ) : (
        <div className="grid-2">
          {quizzes.map((q) => {
            const sub = subMap.get(q.subjectId);
            const ch = chMap.get(q.chapterId);
            const rewardScore = q.rewardForDate ? `${q.rewardForDate.totalPoints}/5` : 'Not Scored';
            return (
              <div key={q.id} className="card" style={{ borderColor: q.isUnlockedForStudent ? 'var(--emerald)' : 'var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="blue">{sub?.name}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}</Badge>}
                      <Badge variant={q.isUnlockedForStudent ? 'green' : 'red'}>
                        {q.isUnlockedForStudent ? <><Unlock size={11} /> Unlocked ({rewardScore})</> : <><Lock size={11} /> Locked ({rewardScore})</>}
                      </Badge>
                      <StatusBadge status={q.completionStatus} />
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{q.title}</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Date: {formatShortDate(q.date)}
                    </div>
                  </div>
                  {role === 'teacher' && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditId(q.id);
                        setDate(q.date);
                        setSubjectId(q.subjectId);
                        setChapterId(q.chapterId);
                        setTitle(q.title);
                        setInstructions(q.instructions);
                        setExternalUrl(q.externalUrl);
                        setAvailable(q.available);
                        setAssignedToStudent(q.assignedToStudent);
                        setCompletionStatus(q.completionStatus);
                        setMarksObtained(q.marksObtained !== null ? String(q.marksObtained) : '');
                        setMaxMarks(String(q.maxMarks));
                        setTeacherRemarks(q.teacherRemarks);
                        setShowForm(true);
                      }}
                    >
                      Edit / Enter Score
                    </button>
                  )}
                </div>

                {q.instructions && <p style={{ margin: '0.55rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{q.instructions}</p>}

                {q.marksObtained !== null && (
                  <div style={{ padding: '0.5rem 0.7rem', background: 'var(--emerald-soft)', borderRadius: 8, fontSize: '0.86rem', marginBottom: '0.6rem' }}>
                    <strong>Quiz Score: {q.marksObtained} / {q.maxMarks}</strong>
                    {q.teacherRemarks && <span> — {q.teacherRemarks}</span>}
                  </div>
                )}

                <div style={{ marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {q.isUnlockedForStudent ? (
                    <button className="btn btn-emerald" onClick={() => handleOpenQuiz(q)}>
                      <ExternalLink size={15} /> Launch Quiz in New Tab
                    </button>
                  ) : (
                    <div style={{ fontSize: '0.84rem', color: 'var(--rose)', fontWeight: 600 }}>
                      <Lock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Locked: Requires ≥ 4/5 daily reward points on {formatShortDate(q.date)} (current: {rewardScore}).
                    </div>
                  )}

                  {role === 'teacher' && !q.isUnlockedForStudent && (
                    <button className="btn btn-outline btn-sm" onClick={() => handleOpenQuiz(q)}>
                      <ExternalLink size={13} /> Teacher Preview Link
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
