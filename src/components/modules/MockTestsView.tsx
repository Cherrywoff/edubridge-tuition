import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Plus, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  evaluateMockTest,
  getMockTests,
  saveMockTest,
  submitMockTest,
} from '../../services/dataService';
import { MockTest, MockTestMode } from '../../types';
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

export const MockTestsView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [tests, setTests] = useState<MockTest[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  const [examName, setExamName] = useState('PT2');
  const [subjectId, setSubjectId] = useState('');
  const [chapterIds, setChapterIds] = useState<string[]>([]);
  const [mode, setMode] = useState<MockTestMode>('Live Google Meet');
  const [startDate, setStartDate] = useState(todayDateInTz(DUBAI_TZ));
  const [endDate, setEndDate] = useState(todayDateInTz(DUBAI_TZ));
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [maxMarks, setMaxMarks] = useState('40');
  const [instructions, setInstructions] = useState('');
  const [qpFiles, setQpFiles] = useState<File[]>([]);

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [answerFiles, setAnswerFiles] = useState<File[]>([]);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [marks, setMarks] = useState('');
  const [remarks, setRemarks] = useState('');
  const [privateNote, setPrivateNote] = useState('');

  useEffect(() => {
    if (role) getMockTests(role).then(setTests);
  }, [role, dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const subjectChapters = chapters.filter((c) => c.subjectId === subjectId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) return;
    try {
      await saveMockTest(role, {
        examName,
        subjectId,
        chapterIds,
        mode,
        startDate,
        endDate,
        durationMinutes: Number(durationMinutes),
        maxMarks: Number(maxMarks),
        instructions,
        status: 'Open',
        questionFiles: qpFiles,
      });
      setInstructions('');
      setQpFiles([]);
      setShowCreate(false);
      await refreshAll();
      showToast('Mock test created.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Mock Examinations"
        subtitle="Pre-exam mock tests conducted on Live Google Meet, as homework, or on scheduled dates."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowCreate((v) => !v)}>
              <Plus size={16} /> Create Mock Test
            </button>
          ) : undefined
        }
      />

      {showCreate && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleCreate}>
          <h3 style={{ marginTop: 0 }}>Schedule Mock Examination</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Examination Name *</label>
              <input className="input" required value={examName} onChange={(e) => setExamName(e.target.value)} placeholder="PT2, Half-Yearly, Annual..." />
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapterIds([]); }}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Conduct Mode</label>
              <select className="select" value={mode} onChange={(e) => setMode(e.target.value as MockTestMode)}>
                <option value="Live Google Meet">Live Google Meet</option>
                <option value="Homework">Assigned as Homework</option>
                <option value="Scheduled">Scheduled Date</option>
              </select>
            </div>
          </div>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Max Marks</label>
              <input type="number" className="input" min={1} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (mins)</label>
              <input type="number" className="input" min={15} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          {subjectChapters.length > 0 && (
            <div className="form-group">
              <label className="form-label">Chapters Included</label>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {subjectChapters.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={chapterIds.includes(c.id)}
                      onChange={(e) =>
                        setChapterIds((prev) =>
                          e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                        )
                      }
                    />
                    Ch {c.number}: {c.name}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Instructions</label>
            <textarea className="textarea" rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          </div>
          <FilePicker label="Upload Mock Test Question Paper" files={qpFiles} onChange={setQpFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish Mock Test</button>
          </div>
        </form>
      )}

      {tests.length === 0 ? (
        <EmptyState icon={<FileSpreadsheet size={36} />} title="No mock tests yet" description="Mock tests created before school exams appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tests.map((m) => (
            <div key={m.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <Badge variant="violet">{m.examName} Mock</Badge>
                    <Badge variant="blue">{subMap.get(m.subjectId)?.name}</Badge>
                    <Badge variant="slate">{m.mode}</Badge>
                    <StatusBadge status={m.status} />
                  </div>
                  <h3 style={{ margin: '0 0 0.25rem' }}>{m.examName} — {subMap.get(m.subjectId)?.name} ({m.maxMarks} Marks)</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Window: {formatShortDate(m.startDate)} to {formatShortDate(m.endDate)} • {m.durationMinutes} mins
                  </div>
                </div>
                {role === 'teacher' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEvaluatingId(m.id);
                      setMarks(m.marksObtained !== null ? String(m.marksObtained) : String(m.maxMarks));
                      setRemarks(m.teacherRemarks || '');
                      setPrivateNote(m.privateTeacherNote || '');
                    }}
                  >
                    Evaluate Mock Test
                  </button>
                )}
              </div>

              {m.instructions && <p style={{ margin: '0.55rem 0', fontSize: '0.9rem' }}>{m.instructions}</p>}
              <FileAttachmentList fileIds={m.questionPaperFileIds} filesMap={filesMap} />

              {m.submissionFileIds.length > 0 && (
                <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <strong>Submitted Answer Sheets</strong>
                    <TimestampDisplay utcIso={m.submittedAt} role={role} label="Submitted" />
                  </div>
                  <FileAttachmentList fileIds={m.submissionFileIds} filesMap={filesMap} />
                </div>
              )}

              {m.status === 'Evaluated' && (
                <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--emerald-soft)', borderRadius: 10 }}>
                  <strong>Score: {m.marksObtained} / {m.maxMarks} ({((m.marksObtained ?? 0) / m.maxMarks * 100).toFixed(1)}%)</strong>
                  {m.teacherRemarks && <div style={{ marginTop: 4, fontSize: '0.88rem' }}>Remarks: {m.teacherRemarks}</div>}
                </div>
              )}

              {role === 'teacher' && m.privateTeacherNote && (
                <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: 'var(--rose)' }}>
                  <strong>Private Note:</strong> {m.privateTeacherNote}
                </div>
              )}

              {role === 'student' && (m.status === 'Open' || m.status === 'Upcoming') && (
                <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                  {submittingId === m.id ? (
                    <div>
                      <FilePicker label="Upload Handwritten Mock Test Answer Sheets (Images / PDF)" files={answerFiles} onChange={setAnswerFiles} />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.6rem' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => { setSubmittingId(null); setAnswerFiles([]); }}>Cancel</button>
                        <button
                          className="btn btn-emerald btn-sm"
                          onClick={async () => {
                            try {
                              await submitMockTest(role, m.id, answerFiles);
                              setSubmittingId(null);
                              setAnswerFiles([]);
                              await refreshAll();
                              showToast('Mock test submitted!', 'success');
                            } catch (err) {
                              showToast((err as Error).message, 'error');
                            }
                          }}
                        >
                          <Send size={14} /> Submit Mock Test
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button className="btn btn-primary" onClick={() => { setSubmittingId(m.id); setAnswerFiles([]); }}>
                      <Send size={15} /> Submit Answer Sheets
                    </button>
                  )}
                </div>
              )}

              {role === 'teacher' && evaluatingId === m.id && (
                <div style={{ marginTop: '0.85rem', padding: '0.9rem', background: 'var(--primary-soft)', border: '1px solid var(--primary)', borderRadius: 10 }}>
                  <h4 style={{ margin: '0 0 0.65rem' }}>Record Mock Test Evaluation</h4>
                  <div className="grid-3">
                    <div className="form-group">
                      <label className="form-label">Marks Obtained (Max {m.maxMarks})</label>
                      <input type="number" className="input" min={0} max={m.maxMarks} value={marks} onChange={(e) => setMarks(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Feedback</label>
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
                          await evaluateMockTest(role, m.id, Number(marks), remarks, privateNote);
                          setEvaluatingId(null);
                          await refreshAll();
                          showToast('Mock test evaluated.', 'success');
                        } catch (err) {
                          showToast((err as Error).message, 'error');
                        }
                      }}
                    >
                      <CheckCircle2 size={14} /> Save Evaluation
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
