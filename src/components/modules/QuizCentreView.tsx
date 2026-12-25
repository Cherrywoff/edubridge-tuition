import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Gamepad2,
  Lock,
  Play,
  Plus,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getQuizzes,
  launchStudentQuiz,
  QuizWithEligibility,
  saveDailyQuiz,
  submitBuiltInQuizAttempt,
} from '../../services/dataService';
import { DailyQuiz, QuizAttemptRecord } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, PageHeader, StatusBadge } from '../common/UI';

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, '0')}s`;
}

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
  const [externalUrl, setExternalUrl] = useState('');
  const [available, setAvailable] = useState(true);
  const [assignedToStudent, setAssignedToStudent] = useState(true);
  const [completionStatus, setCompletionStatus] = useState<DailyQuiz['completionStatus']>('Available');
  const [marksObtained, setMarksObtained] = useState('');
  const [maxMarks, setMaxMarks] = useState('10');
  const [teacherRemarks, setTeacherRemarks] = useState('');

  // Built-in interactive quiz runner state
  const [activeQuiz, setActiveQuiz] = useState<QuizWithEligibility | null>(null);
  const [isTeacherPreview, setIsTeacherPreview] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [qTimes, setQTimes] = useState<number[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [startedAtIso, setStartedAtIso] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const lastTickRef = useRef<number>(0);

  // Read-only Result & Mistakes Review modal
  const [reviewQuiz, setReviewQuiz] = useState<QuizWithEligibility | null>(null);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [privateRemarkDraft, setPrivateRemarkDraft] = useState('');
  const [savingRemark, setSavingRemark] = useState(false);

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

  // Live 1-second timer while an interactive quiz is active
  useEffect(() => {
    if (!activeQuiz) return;
    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - lastTickRef.current) / 1000));
      lastTickRef.current = now;
      setElapsedSec((s) => s + delta);
      setQTimes((prev) => {
        const copy = [...prev];
        copy[qIdx] = (copy[qIdx] ?? 0) + delta;
        return copy;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, qIdx]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const chMap = new Map(chapters.map((c) => [c.id, c]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await saveDailyQuiz(role, {
        id: editId,
        date,
        subjectId,
        chapterId,
        title,
        instructions,
        externalUrl: externalUrl.trim() || 'built-in',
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

  const handleOpenExternalQuiz = async (q: QuizWithEligibility) => {
    try {
      const url = await launchStudentQuiz(role, q.id);
      await refreshAll();
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const startBuiltInQuiz = (q: QuizWithEligibility, preview = false) => {
    const qs = q.questions ?? [];
    if (qs.length === 0) return;
    setActiveQuiz(q);
    setIsTeacherPreview(preview);
    setQIdx(0);
    setAnswers(Array(qs.length).fill(-1));
    setQTimes(Array(qs.length).fill(0));
    setElapsedSec(0);
    setStartedAtIso(new Date().toISOString());
  };

  const handleSubmitBuiltIn = async () => {
    if (!activeQuiz || submitting) return;
    const qs = activeQuiz.questions ?? [];
    const unanswered = answers.filter((a) => a === -1).length;
    if (unanswered > 0 && !window.confirm(`You have ${unanswered} unanswered question(s). Submit quiz now?`)) {
      return;
    }

    const attempt: QuizAttemptRecord = {
      startedAt: startedAtIso || new Date().toISOString(),
      submittedAt: new Date().toISOString(),
      totalTimeSeconds: Math.max(1, elapsedSec),
      answers,
      questionTimesSeconds: qTimes,
    };

    if (isTeacherPreview) {
      const previewScore = qs.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0);
      showToast(`Teacher Preview Score: ${previewScore} / ${qs.length} (not saved).`, 'info');
      setReviewQuiz({ ...activeQuiz, attempt, marksObtained: previewScore, maxMarks: qs.length });
      setActiveQuiz(null);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await submitBuiltInQuizAttempt(role, activeQuiz.id, attempt);
      await refreshAll();
      showToast(`Quiz submitted! Score: ${updated.marksObtained} / ${updated.maxMarks}`, 'success');
      setReviewQuiz({
        ...activeQuiz,
        ...updated,
      });
      setActiveQuiz(null);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Daily Quiz Centre"
        subtitle="In-app single-attempt daily quizzes with live timer, score & mistake review. Unlocks automatically when daily reward points are ≥ 4/5."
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
          <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Quiz Entry' : 'Assign Quiz'}</h3>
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
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., MSCS Lesson 4 Quiz" />
            </div>
            <div className="form-group">
              <label className="form-label">External Quiz URL (optional for built-in)</label>
              <input type="text" className="input" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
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
              <input type="number" className="input" min={0} step="0.5" value={marksObtained} onChange={(e) => setMarksObtained(e.target.value)} />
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
            const isBuiltIn = Boolean(q.questions && q.questions.length > 0);
            const hasAttempt = Boolean(q.attempt || (isBuiltIn && q.completionStatus === 'Completed'));

            return (
              <div key={q.id} className="card" style={{ borderColor: q.isUnlockedForStudent ? 'var(--emerald)' : 'var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="blue">{sub?.name}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}</Badge>}
                      {isBuiltIn && <Badge variant="violet">Built-In ({q.questions!.length}Q)</Badge>}
                      <Badge variant={q.isUnlockedForStudent ? 'green' : 'red'}>
                        {q.isUnlockedForStudent ? <><Unlock size={11} /> Unlocked ({rewardScore})</> : <><Lock size={11} /> Locked ({rewardScore})</>}
                      </Badge>
                      <StatusBadge status={q.completionStatus} />
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{q.title}</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Date: {formatShortDate(q.date)}
                      {q.attempt && (
                        <> • Time Taken: <strong>{formatDuration(q.attempt.totalTimeSeconds)}</strong></>
                      )}
                    </div>
                  </div>
                  {role === 'teacher' && !isBuiltIn && (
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
                    <strong>Quiz Score: {q.marksObtained} / {q.maxMarks} ({Math.round((q.marksObtained / q.maxMarks) * 100)}%)</strong>
                    {q.teacherRemarks && <div style={{ marginTop: 3 }}><strong>Teacher Remark:</strong> {q.teacherRemarks}</div>}
                    {role === 'teacher' && q.privateTeacherRemarks && (
                      <div style={{ marginTop: 3, color: 'var(--amber)' }}><strong>Private Note (Hidden from Student):</strong> {q.privateTeacherRemarks}</div>
                    )}
                  </div>
                )}

                <div style={{ marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {isBuiltIn ? (
                    hasAttempt ? (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setMistakesOnly(false);
                          setRemarkDraft(q.teacherRemarks ?? '');
                          setPrivateRemarkDraft(q.privateTeacherRemarks ?? '');
                          setReviewQuiz(q);
                        }}
                      >
                        <Eye size={15} /> {role === 'teacher' ? 'View Student Report & Remarks' : 'View Result & Mistakes'}
                      </button>
                    ) : role === 'teacher' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Badge variant="slate">Awaiting Student Attempt</Badge>
                        <button className="btn btn-outline btn-sm" onClick={() => startBuiltInQuiz(q, true)}>
                          <Play size={13} /> Teacher Preview Quiz
                        </button>
                      </div>
                    ) : q.isUnlockedForStudent ? (
                      <button className="btn btn-emerald" onClick={() => startBuiltInQuiz(q, false)}>
                        <Play size={15} /> Start Quiz ({q.questions!.length}Q • 1 Attempt Only)
                      </button>
                    ) : (
                      <div style={{ fontSize: '0.84rem', color: 'var(--rose)', fontWeight: 600 }}>
                        <Lock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Locked: Requires ≥ 4/5 daily reward points on {formatShortDate(q.date)} (current: {rewardScore}).
                      </div>
                    )
                  ) : q.externalUrl?.startsWith('http') ? (
                    q.isUnlockedForStudent ? (
                      <button className="btn btn-emerald" onClick={() => handleOpenExternalQuiz(q)}>
                        <ExternalLink size={15} /> Launch External Quiz
                      </button>
                    ) : (
                      <div style={{ fontSize: '0.84rem', color: 'var(--rose)', fontWeight: 600 }}>
                        <Lock size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Locked: Requires ≥ 4/5 daily reward points on {formatShortDate(q.date)} (current: {rewardScore}).
                      </div>
                    )
                  ) : (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      Quiz questions syncing — tap Refresh/Sync if needed.
                    </div>
                  )}

                  {role === 'teacher' && !isBuiltIn && !q.isUnlockedForStudent && q.externalUrl?.startsWith('http') && (
                    <button className="btn btn-outline btn-sm" onClick={() => handleOpenExternalQuiz(q)}>
                      <ExternalLink size={13} /> Teacher Preview Link
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Quiz Runner Modal */}
      {activeQuiz && activeQuiz.questions && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            background: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(4px)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
            overflowY: 'auto',
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 680, maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {isTeacherPreview ? 'Teacher Preview Mode' : 'Single Attempt — Answers Lock on Submit'}
                </div>
                <h3 style={{ margin: 0 }}>{activeQuiz.title}</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Badge variant="amber">
                  <Clock size={12} /> {formatDuration(elapsedSec)}
                </Badge>
                {isTeacherPreview && (
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveQuiz(null)}>
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: '1rem' }}>
              {activeQuiz.questions.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setQIdx(i)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: i === qIdx ? '2px solid var(--primary)' : '1px solid var(--border)',
                    background: answers[i] !== -1 ? 'var(--emerald-soft)' : 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            {(() => {
              const curr = activeQuiz.questions[qIdx];
              return (
                <div style={{ padding: '1rem', borderRadius: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Question {qIdx + 1} of {activeQuiz.questions.length} • Time on this Q: {qTimes[qIdx] ?? 0}s
                  </div>
                  <div style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.9rem' }}>{curr.question}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {curr.options.map((opt, optIdx) => {
                      const selected = answers[qIdx] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => {
                              const next = [...prev];
                              next[qIdx] = optIdx;
                              return next;
                            })
                          }
                          style={{
                            textAlign: 'left',
                            padding: '0.72rem 0.95rem',
                            borderRadius: 10,
                            border: selected ? '2px solid var(--primary)' : '1px solid var(--border)',
                            background: selected ? 'var(--primary-soft)' : 'var(--bg-card)',
                            color: 'var(--text-primary)',
                            fontWeight: selected ? 700 : 500,
                            cursor: 'pointer',
                          }}
                        >
                          <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={qIdx === 0}
                onClick={() => setQIdx((i) => Math.max(0, i - 1))}
              >
                Previous
              </button>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {qIdx < activeQuiz.questions.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setQIdx((i) => Math.min(activeQuiz.questions!.length - 1, i + 1))}
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-emerald"
                    disabled={submitting}
                    onClick={handleSubmitBuiltIn}
                  >
                    {submitting ? 'Submitting...' : 'Submit Quiz & Lock Attempt'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Read-Only Result & Mistakes Review Modal */}
      {reviewQuiz && reviewQuiz.questions && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 95,
            background: 'rgba(2, 6, 23, 0.85)',
            backdropFilter: 'blur(4px)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
            overflowY: 'auto',
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 760, maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0 }}>{reviewQuiz.title} — Result &amp; Mistake Review</h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Score: <strong>{reviewQuiz.marksObtained ?? 0} / {reviewQuiz.maxMarks}</strong>
                  {reviewQuiz.attempt && (
                    <> • Total Time: <strong>{formatDuration(reviewQuiz.attempt.totalTimeSeconds)}</strong></>
                  )}
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setReviewQuiz(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.9rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className={`btn btn-sm ${!mistakesOnly ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setMistakesOnly(false)}
              >
                All Questions ({reviewQuiz.questions.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mistakesOnly ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setMistakesOnly(true)}
              >
                Mistakes Only (
                {reviewQuiz.attempt
                  ? reviewQuiz.questions.filter((q, i) => reviewQuiz.attempt!.answers[i] !== q.correctIndex).length
                  : 0}
                )
              </button>
            </div>

            {role === 'student' && reviewQuiz.teacherRemarks && (
              <div style={{ marginBottom: '0.9rem', padding: '0.65rem 0.85rem', borderRadius: 10, background: 'var(--emerald-soft)', border: '1px solid var(--emerald)', fontSize: '0.88rem' }}>
                <strong>Teacher Remark:</strong> {reviewQuiz.teacherRemarks}
              </div>
            )}

            {role === 'teacher' && reviewQuiz.attempt && (
              <div
                style={{
                  marginBottom: '0.9rem',
                  padding: '0.75rem 0.9rem',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Remark for Student (Where he is still weak / What to revise)</label>
                  <input
                    className="input"
                    placeholder="Visible to student after you review..."
                    value={remarkDraft}
                    onChange={(e) => setRemarkDraft(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--amber)' }}>Private Teacher Note (Hidden from Student)</label>
                  <input
                    className="input"
                    placeholder="Internal teacher-only observation..."
                    value={privateRemarkDraft}
                    onChange={(e) => setPrivateRemarkDraft(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={savingRemark}
                    onClick={async () => {
                      setSavingRemark(true);
                      try {
                        await saveDailyQuiz(role, {
                          id: reviewQuiz.id,
                          date: reviewQuiz.date,
                          subjectId: reviewQuiz.subjectId,
                          chapterId: reviewQuiz.chapterId,
                          title: reviewQuiz.title,
                          instructions: reviewQuiz.instructions,
                          externalUrl: reviewQuiz.externalUrl,
                          available: reviewQuiz.available,
                          assignedToStudent: reviewQuiz.assignedToStudent,
                          completionStatus: reviewQuiz.completionStatus,
                          marksObtained: reviewQuiz.marksObtained,
                          maxMarks: reviewQuiz.maxMarks,
                          teacherRemarks: remarkDraft,
                          privateTeacherRemarks: privateRemarkDraft,
                          questions: reviewQuiz.questions,
                          attempt: reviewQuiz.attempt,
                        });
                        await refreshAll();
                        setReviewQuiz({ ...reviewQuiz, teacherRemarks: remarkDraft, privateTeacherRemarks: privateRemarkDraft });
                        showToast('Quiz remarks saved.', 'success');
                      } catch (err) {
                        showToast((err as Error).message, 'error');
                      } finally {
                        setSavingRemark(false);
                      }
                    }}
                  >
                    {savingRemark ? 'Saving...' : 'Save Remarks'}
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {reviewQuiz.questions.map((q, i) => {
                const chosen = reviewQuiz.attempt?.answers[i] ?? -1;
                const isCorrect = chosen === q.correctIndex;
                if (mistakesOnly && isCorrect) return null;
                const qSec = reviewQuiz.attempt?.questionTimesSeconds?.[i] ?? 0;

                return (
                  <div
                    key={q.id || i}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 10,
                      border: `1px solid ${isCorrect ? 'var(--emerald)' : 'var(--rose)'}`,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: '0.3rem' }}>
                      <strong style={{ fontSize: '0.9rem' }}>
                        {isCorrect ? <CheckCircle2 size={14} color="var(--emerald)" style={{ verticalAlign: 'middle', marginRight: 5 }} /> : <XCircle size={14} color="var(--rose)" style={{ verticalAlign: 'middle', marginRight: 5 }} />}
                        Q{i + 1}. {q.question}
                      </strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{qSec}s</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', marginLeft: '1.2rem' }}>
                      <div>
                        Your Answer:{' '}
                        <strong style={{ color: isCorrect ? 'var(--emerald)' : 'var(--rose)' }}>
                          {chosen >= 0 ? q.options[chosen] : 'Not Answered'}
                        </strong>
                      </div>
                      {!isCorrect && (
                        <div>
                          Correct Answer: <strong style={{ color: 'var(--emerald)' }}>{q.options[q.correctIndex]}</strong>
                        </div>
                      )}
                      {q.explanation && (
                        <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>{q.explanation}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
