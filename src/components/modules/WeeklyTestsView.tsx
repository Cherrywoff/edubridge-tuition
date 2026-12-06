import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, Plus, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  evaluateWeeklyTest,
  getWeeklyTests,
  saveWeeklyTest,
  submitWeeklyTest,
} from '../../services/dataService';
import { WeeklyTest } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import {
  Badge,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  StatusBadge,
  TimestampDisplay,
} from '../common/UI';

export const WeeklyTestsView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [tests, setTests] = useState<WeeklyTest[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [testName, setTestName] = useState('');
  const [weekNumber, setWeekNumber] = useState('8');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [totalMarks, setTotalMarks] = useState('25');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [availableDate, setAvailableDate] = useState(todayDateInTz(DUBAI_TZ));
  const [dueDate, setDueDate] = useState(todayDateInTz(DUBAI_TZ));
  const [instructions, setInstructions] = useState('');
  const [qpFiles, setQpFiles] = useState<File[]>([]);

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [answerFiles, setAnswerFiles] = useState<File[]>([]);

  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [marks, setMarks] = useState('');
  const [remarks, setRemarks] = useState('');
  const [privateNote, setPrivateNote] = useState('');

  useEffect(() => {
    if (role) getWeeklyTests(role).then(setTests);
  }, [role, dataRevision]);

  useEffect(() => {
    if (selectedSubjectIds.length === 0 && subjects.length) {
      setSelectedSubjectIds([subjects[0].id]);
    }
  }, [subjects, selectedSubjectIds.length]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const chMap = new Map(chapters.map((c) => [c.id, c]));
  const subjectChapters = chapters.filter((c) => selectedSubjectIds.includes(c.subjectId));

  const toggleSubject = (sid: string, checked: boolean) => {
    setSelectedSubjectIds((prev) => {
      const next = checked ? Array.from(new Set([...prev, sid])) : prev.filter((id) => id !== sid);
      if (!checked) {
        setSelectedChapterIds((chPrev) =>
          chPrev.filter((cid) => chMap.get(cid)?.subjectId !== sid)
        );
      }
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName.trim()) return;
    if (selectedSubjectIds.length === 0) {
      showToast('Select at least one subject for the weekly test.', 'error');
      return;
    }
    try {
      await saveWeeklyTest(role, {
        testName,
        weekNumber: Number(weekNumber),
        subjectId: selectedSubjectIds[0],
        subjectIds: selectedSubjectIds,
        chapterIds: selectedChapterIds,
        totalMarks: Number(totalMarks),
        durationMinutes: Number(durationMinutes),
        availableDate,
        dueDate,
        instructions,
        status: 'Open',
        questionFiles: qpFiles,
      });
      setTestName('');
      setInstructions('');
      setQpFiles([]);
      setShowCreate(false);
      await refreshAll();
      showToast('Weekly test published.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Weekly Sunday Assessments"
        subtitle="Weekly tests with question papers, timed paper-based solving, answer sheet uploads, and permanent score history."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowCreate((v) => !v)}>
              <Plus size={16} /> Upload Weekly Test
            </button>
          ) : undefined
        }
      />

      {showCreate && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleCreate}>
          <h3 style={{ marginTop: 0 }}>Create Weekly Test</h3>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Test Name *</label>
              <input className="input" required value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="e.g., Sunday Weekly Test #8" />
            </div>
            <div className="form-group">
              <label className="form-label">Week Number</label>
              <input type="number" className="input" min={1} value={weekNumber} onChange={(e) => setWeekNumber(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Subjects Covered (select one or more) *</label>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', padding: '0.45rem 0' }}>
              {subjects.map((s) => (
                <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selectedSubjectIds.includes(s.id)}
                    onChange={(e) => toggleSubject(s.id, e.target.checked)}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </div>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Total Marks</label>
              <input type="number" className="input" min={1} value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (mins)</label>
              <input type="number" className="input" min={10} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Available Date</label>
              <input type="date" className="input" value={availableDate} onChange={(e) => setAvailableDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Submission Deadline</label>
              <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          {subjectChapters.length > 0 && (
            <div className="form-group">
              <label className="form-label">Chapters Covered</label>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {subjectChapters.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={selectedChapterIds.includes(c.id)}
                      onChange={(e) =>
                        setSelectedChapterIds((prev) =>
                          e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                        )
                      }
                    />
                    Ch {c.number}: {c.name} ({subMap.get(c.subjectId)?.name})
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Instructions</label>
            <textarea className="textarea" rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          </div>
          <FilePicker label="Upload Question Paper (PDF or Images)" files={qpFiles} onChange={setQpFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish Weekly Test</button>
          </div>
        </form>
      )}

      {tests.length === 0 ? (
        <EmptyState icon={<ClipboardList size={36} />} title="No weekly tests yet" description="Weekly Sunday tests will appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tests.map((t) => {
            const pct = t.marksObtained !== null && t.totalMarks > 0 ? ((t.marksObtained / t.totalMarks) * 100).toFixed(1) : null;
            return (
              <div key={t.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="violet">Week #{t.weekNumber}</Badge>
                      {(t.subjectIds && t.subjectIds.length > 0 ? t.subjectIds : [t.subjectId]).map((sid) => (
                        <Badge key={sid} variant="blue">{subMap.get(sid)?.name ?? sid}</Badge>
                      ))}
                      <StatusBadge status={t.status} />
                      <Badge variant="slate">{t.totalMarks} Marks • {t.durationMinutes} mins</Badge>
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{t.testName}</h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Available: {formatShortDate(t.availableDate)} • Due: {formatShortDate(t.dueDate)}
                      {t.chapterIds.length > 0 && ` • Chapters: ${t.chapterIds.map((id) => chMap.get(id)?.name).filter(Boolean).join(', ')}`}
                    </div>
                  </div>
                  {role === 'teacher' && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setEvaluatingId(t.id);
                        setMarks(t.marksObtained !== null ? String(t.marksObtained) : String(t.totalMarks));
                        setRemarks(t.teacherRemarks || '');
                        setPrivateNote(t.privateTeacherNote || '');
                      }}
                    >
                      Evaluate & Enter Marks
                    </button>
                  )}
                </div>

                {t.instructions && <p style={{ margin: '0.6rem 0', fontSize: '0.9rem' }}>{t.instructions}</p>}

                {t.questionPaperFileIds.length > 0 && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <strong style={{ fontSize: '0.85rem' }}>Question Paper:</strong>
                    <FileAttachmentList fileIds={t.questionPaperFileIds} filesMap={filesMap} />
                  </div>
                )}

                {t.submissionFileIds.length > 0 && (
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                      <strong>Student Answer Sheets</strong>
                      <TimestampDisplay utcIso={t.submittedAt} role={role} label="Submitted" />
                    </div>
                    <FileAttachmentList fileIds={t.submissionFileIds} filesMap={filesMap} />
                  </div>
                )}

                {t.status === 'Evaluated' && (
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--emerald-soft)', borderRadius: 10 }}>
                    <strong>Result: {t.marksObtained} / {t.totalMarks} ({pct}%)</strong>
                    {t.teacherRemarks && <div style={{ marginTop: 4, fontSize: '0.88rem' }}>Teacher Remarks: {t.teacherRemarks}</div>}
                  </div>
                )}

                {role === 'teacher' && t.privateTeacherNote && (
                  <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--rose)' }}>
                    <strong>Private Note:</strong> {t.privateTeacherNote}
                  </div>
                )}

                {role === 'student' && (t.status === 'Open' || t.status === 'Upcoming') && (
                  <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                    {submittingId === t.id ? (
                      <div>
                        <FilePicker label="Upload Solved Weekly Test Answer Sheets" files={answerFiles} onChange={setAnswerFiles} />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.6rem' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => { setSubmittingId(null); setAnswerFiles([]); }}>Cancel</button>
                          <button
                            className="btn btn-emerald btn-sm"
                            onClick={async () => {
                              try {
                                await submitWeeklyTest(role, t.id, answerFiles);
                                setSubmittingId(null);
                                setAnswerFiles([]);
                                await refreshAll();
                                showToast('Weekly test submitted!', 'success');
                              } catch (err) {
                                showToast((err as Error).message, 'error');
                              }
                            }}
                          >
                            <Send size={14} /> Submit Weekly Test
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button className="btn btn-primary" onClick={() => { setSubmittingId(t.id); setAnswerFiles([]); }}>
                        <Send size={15} /> Upload Answer Sheets
                      </button>
                    )}
                  </div>
                )}

                {role === 'teacher' && evaluatingId === t.id && (
                  <div style={{ marginTop: '0.85rem', padding: '0.9rem', background: 'var(--primary-soft)', border: '1px solid var(--primary)', borderRadius: 10 }}>
                    <h4 style={{ margin: '0 0 0.65rem' }}>Evaluate Weekly Test</h4>
                    <div className="grid-3">
                      <div className="form-group">
                        <label className="form-label">Marks Obtained (Max {t.totalMarks})</label>
                        <input type="number" className="input" min={0} max={t.totalMarks} value={marks} onChange={(e) => setMarks(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Feedback & Corrections</label>
                        <input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Private Teacher Note</label>
                        <input className="input" value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setEvaluatingId(null)}>Cancel</button>
                      <button
                        className="btn btn-emerald btn-sm"
                        onClick={async () => {
                          try {
                            await evaluateWeeklyTest(role, t.id, Number(marks), remarks, privateNote);
                            setEvaluatingId(null);
                            await refreshAll();
                            showToast('Weekly test evaluated and marks published.', 'success');
                          } catch (err) {
                            showToast((err as Error).message, 'error');
                          }
                        }}
                      >
                        <CheckCircle2 size={14} /> Approve Result
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
