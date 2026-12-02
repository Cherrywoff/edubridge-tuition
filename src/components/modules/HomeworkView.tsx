import React, { useEffect, useState } from 'react';
import { CheckCircle2, CheckSquare, Plus, Send, Trash2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  assignHomework,
  deleteHomework,
  getHomeworkList,
  markHomeworkInProgress,
  reviewHomework,
  submitHomework,
} from '../../services/dataService';
import { HomeworkAssignment, HomeworkStatus } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  StatusBadge,
  TimestampDisplay,
} from '../common/UI';

const ALL_STATUSES: HomeworkStatus[] = [
  'Assigned',
  'In Progress',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Late',
];

export const HomeworkView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [items, setItems] = useState<HomeworkAssignment[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [showAssign, setShowAssign] = useState(false);

  // Assign form
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [questionsText, setQuestionsText] = useState('');
  const [assignedDate, setAssignedDate] = useState(todayDateInTz(DUBAI_TZ));
  const [dueDate, setDueDate] = useState(`${todayDateInTz(DUBAI_TZ)}T18:00`);
  const [maxMarks, setMaxMarks] = useState('15');
  const [remarks, setRemarks] = useState('');
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);

  // Student submission drafts per hw id
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [submissionFiles, setSubmissionFiles] = useState<File[]>([]);

  // Teacher review drafts per hw id
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewMarks, setReviewMarks] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HomeworkAssignment | null>(null);

  useEffect(() => {
    if (role) getHomeworkList(role).then(setItems);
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

  const filtered = items.filter((h) => {
    const mStatus = statusFilter === 'ALL' || h.status === statusFilter;
    const mSub = subjectFilter === 'ALL' || h.subjectId === subjectFilter;
    return mStatus && mSub;
  });

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await assignHomework(role, {
        subjectId,
        chapterId,
        title,
        instructions,
        questionsText,
        assignedDate,
        dueDate: new Date(dueDate).toISOString(),
        maxMarks: Number(maxMarks),
        remarks,
        attachmentFiles,
      });
      setTitle('');
      setInstructions('');
      setQuestionsText('');
      setRemarks('');
      setAttachmentFiles([]);
      setShowAssign(false);
      await refreshAll();
      showToast('Homework assigned to student.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const openReview = (hw: HomeworkAssignment) => {
    setReviewingId(hw.id);
    setReviewMarks(hw.marksObtained !== null ? String(hw.marksObtained) : String(hw.maxMarks));
    setReviewFeedback(hw.teacherFeedback || '');
    setRejectionReason(hw.rejectionReason || '');
    setPrivateNote(hw.privateTeacherNote || '');
  };

  const handleDecision = async (hw: HomeworkAssignment, decision: 'Under Review' | 'Approved' | 'Rejected') => {
    try {
      await reviewHomework(role, hw.id, decision, {
        marksObtained: decision === 'Approved' ? Number(reviewMarks) : null,
        teacherFeedback: reviewFeedback,
        rejectionReason,
        privateTeacherNote: privateNote,
      });
      setReviewingId(null);
      await refreshAll();
      showToast(`Homework marked ${decision}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Daily Homework"
        subtitle="Assign daily questions, upload solved answer-sheet photos, grade, approve, or request resubmission."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowAssign((v) => !v)}>
              <Plus size={16} /> Assign Homework
            </button>
          ) : undefined
        }
      />

      {showAssign && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleAssign}>
          <h3 style={{ marginTop: 0 }}>Assign Daily Homework</h3>
          <div className="grid-3">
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
            <div className="form-group">
              <label className="form-label">Maximum Marks</label>
              <input type="number" className="input" min={1} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
            </div>
          </div>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Assignment Title *</label>
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Ex 4.3 Word Problems" />
            </div>
            <div className="form-group">
              <label className="form-label">Assignment Date</label>
              <input type="date" className="input" value={assignedDate} onChange={(e) => setAssignedDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Submission Deadline</label>
              <input type="datetime-local" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Instructions</label>
            <input className="input" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Solve on paper, show all steps..." />
          </div>
          <div className="form-group">
            <label className="form-label">Questions</label>
            <textarea className="textarea" rows={3} value={questionsText} onChange={(e) => setQuestionsText(e.target.value)} placeholder="1. Solve..." />
          </div>
          <div className="form-group">
            <label className="form-label">Additional Remarks</label>
            <input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
          <FilePicker label="Attach Worksheet PDF or Question Images (optional)" files={attachmentFiles} onChange={setAttachmentFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowAssign(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Assign Homework</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <select className="select" style={{ width: 200 }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="select" style={{ width: 200 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          {ALL_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<CheckSquare size={36} />} title="No homework assignments" description="Assigned homework and student submissions appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((hw) => {
            const sub = subMap.get(hw.subjectId);
            const ch = chMap.get(hw.chapterId);
            const canStudentSubmit = role === 'student' && ['Assigned', 'In Progress', 'Rejected'].includes(hw.status);

            return (
              <div key={hw.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="blue">{sub?.name ?? 'Subject'}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}</Badge>}
                      <StatusBadge status={hw.status} />
                      <Badge variant="violet">Max {hw.maxMarks} Marks</Badge>
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{hw.title}</h3>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Assigned: {formatShortDate(hw.assignedDate)} • Deadline: <TimestampDisplay utcIso={hw.dueDate} role={role} />
                    </div>
                  </div>
                  {role === 'teacher' && (
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => openReview(hw)}>
                        Review / Grade
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(hw)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {hw.instructions && <p style={{ margin: '0.6rem 0 0.35rem', fontSize: '0.9rem' }}><strong>Instructions:</strong> {hw.instructions}</p>}
                {hw.questionsText && (
                  <pre style={{ margin: '0.45rem 0', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: 8, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.9rem' }}>
                    {hw.questionsText}
                  </pre>
                )}
                {hw.remarks && <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Remarks: {hw.remarks}</div>}

                <FileAttachmentList fileIds={hw.attachmentFileIds} filesMap={filesMap} />

                {/* Submission Section */}
                {hw.submissionFileIds.length > 0 && (
                  <div style={{ marginTop: '0.85rem', padding: '0.75rem', background: 'var(--bg-app)', border: '1px solid var(--border)', borderRadius: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <strong>Student Answer Sheets</strong>
                      <TimestampDisplay utcIso={hw.submittedAt} role={role} label="Submitted" />
                    </div>
                    <FileAttachmentList fileIds={hw.submissionFileIds} filesMap={filesMap} />
                  </div>
                )}

                {hw.status === 'Approved' && (
                  <div style={{ marginTop: '0.75rem', padding: '0.7rem', background: 'var(--emerald-soft)', borderRadius: 8 }}>
                    <strong>Marks Awarded: {hw.marksObtained ?? 0} / {hw.maxMarks}</strong>
                    {hw.teacherFeedback && <div style={{ fontSize: '0.88rem', marginTop: 4 }}>Feedback: {hw.teacherFeedback}</div>}
                  </div>
                )}

                {hw.status === 'Rejected' && (
                  <div style={{ marginTop: '0.75rem', padding: '0.7rem', background: 'var(--rose-soft)', color: 'var(--rose)', borderRadius: 8 }}>
                    <strong>Resubmission Required (Rejected):</strong> {hw.rejectionReason}
                  </div>
                )}

                {role === 'teacher' && hw.privateTeacherNote && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.82rem', color: 'var(--rose)' }}>
                    <strong>Private Teacher Note (Hidden from Student):</strong> {hw.privateTeacherNote}
                  </div>
                )}

                {/* Student Action */}
                {canStudentSubmit && (
                  <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                    {submittingId === hw.id ? (
                      <div>
                        <FilePicker
                          accept="image/*,application/pdf"
                          multiple
                          allowCamera
                          label="Photograph or Upload Completed Answer Sheets"
                          files={submissionFiles}
                          onChange={setSubmissionFiles}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.6rem' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => { setSubmittingId(null); setSubmissionFiles([]); }}>
                            Cancel
                          </button>
                          <button
                            className="btn btn-emerald btn-sm"
                            onClick={async () => {
                              try {
                                await submitHomework(role, hw.id, submissionFiles);
                                setSubmittingId(null);
                                setSubmissionFiles([]);
                                await refreshAll();
                                showToast('Homework answer sheets submitted!', 'success');
                              } catch (err) {
                                showToast((err as Error).message, 'error');
                              }
                            }}
                          >
                            <Send size={14} /> {hw.status === 'Rejected' ? 'Resubmit Homework' : 'Submit Homework'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {hw.status === 'Assigned' && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              await markHomeworkInProgress(role, hw.id);
                              await refreshAll();
                              showToast('Marked In Progress.', 'info');
                            }}
                          >
                            Mark In Progress
                          </button>
                        )}
                        <button className="btn btn-primary" onClick={() => { setSubmittingId(hw.id); setSubmissionFiles([]); }}>
                          <Send size={15} /> {hw.status === 'Rejected' ? 'Upload Corrected Sheets & Resubmit' : 'Upload Answer Sheets & Submit'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Teacher Review Panel */}
                {role === 'teacher' && reviewingId === hw.id && (
                  <div style={{ marginTop: '0.85rem', padding: '0.9rem', background: 'var(--primary-soft)', border: '1px solid var(--primary)', borderRadius: 10 }}>
                    <h4 style={{ margin: '0 0 0.65rem' }}>Evaluate Submission</h4>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Marks Obtained (Max {hw.maxMarks})</label>
                        <input type="number" className="input" min={0} max={hw.maxMarks} value={reviewMarks} onChange={(e) => setReviewMarks(e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Student-Visible Feedback / Corrections</label>
                        <input className="input" value={reviewFeedback} onChange={(e) => setReviewFeedback(e.target.value)} placeholder="Great steps; check Q2 units..." />
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Rejection Explanation (Required only if rejecting)</label>
                        <input className="input" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Explain what must be corrected..." />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Private Teacher Note (Hidden from Student)</label>
                        <input className="input" value={privateNote} onChange={(e) => setPrivateNote(e.target.value)} placeholder="Private observation..." />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setReviewingId(null)}>Cancel</button>
                      <button className="btn btn-outline btn-sm" onClick={() => handleDecision(hw, 'Under Review')}>Mark Under Review</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDecision(hw, 'Rejected')}>
                        <XCircle size={14} /> Reject & Request Resubmission
                      </button>
                      <button className="btn btn-emerald btn-sm" onClick={() => handleDecision(hw, 'Approved')}>
                        <CheckCircle2 size={14} /> Approve & Award Marks
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Homework"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteHomework(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Homework deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
