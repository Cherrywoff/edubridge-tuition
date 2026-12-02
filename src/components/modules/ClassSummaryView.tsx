import React, { useEffect, useState } from 'react';
import { Plus, ScrollText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getClassSummaries, saveClassSummary } from '../../services/dataService';
import { ClassSummary } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, FileAttachmentList, FilePicker, PageHeader } from '../common/UI';

export const ClassSummaryView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [summaries, setSummaries] = useState<ClassSummary[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);

  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [meetingSummary, setMeetingSummary] = useState('');
  const [topicsDiscussed, setTopicsDiscussed] = useState('');
  const [importantQuestions, setImportantQuestions] = useState('');
  const [homeworkDiscussed, setHomeworkDiscussed] = useState('');
  const [conceptsToRevisit, setConceptsToRevisit] = useState('');
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    getClassSummaries().then(setSummaries);
  }, [dataRevision]);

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
  const filtered = summaries.filter((s) => subjectFilter === 'ALL' || s.subjectId === subjectFilter);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await saveClassSummary(role, {
        date,
        subjectId,
        chapterId,
        title,
        meetingSummary,
        topicsDiscussed,
        importantQuestions,
        homeworkDiscussed,
        conceptsToRevisit,
        teacherRemarks,
        files,
      });
      setTitle('');
      setMeetingSummary('');
      setTopicsDiscussed('');
      setImportantQuestions('');
      setHomeworkDiscussed('');
      setConceptsToRevisit('');
      setTeacherRemarks('');
      setFiles([]);
      setShowForm(false);
      await refreshAll();
      showToast('Class summary uploaded.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Class Summary"
        subtitle="Daily Google Meet summaries (manual Gemini summary PDFs, text, topics discussed & concepts to revisit)."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={16} /> Upload Class Summary
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>Post Daily Class Summary</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Class Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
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
          <div className="form-group">
            <label className="form-label">Summary Title *</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Gemini Summary — Arithmetic Progressions Intro" />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Meeting Summary</label>
              <textarea className="textarea" rows={2} value={meetingSummary} onChange={(e) => setMeetingSummary(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Topics Discussed</label>
              <textarea className="textarea" rows={2} value={topicsDiscussed} onChange={(e) => setTopicsDiscussed(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Important Questions</label>
              <textarea className="textarea" rows={2} value={importantQuestions} onChange={(e) => setImportantQuestions(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Homework Discussed</label>
              <textarea className="textarea" rows={2} value={homeworkDiscussed} onChange={(e) => setHomeworkDiscussed(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Concepts Requiring Further Explanation</label>
              <textarea className="textarea" rows={2} value={conceptsToRevisit} onChange={(e) => setConceptsToRevisit(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Additional Teacher Remarks</label>
              <textarea className="textarea" rows={2} value={teacherRemarks} onChange={(e) => setTeacherRemarks(e.target.value)} />
            </div>
          </div>
          <FilePicker accept="application/pdf,.txt,.doc,.docx,image/*" label="Attach Gemini Summary PDF / Document" files={files} onChange={setFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Class Summary</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Filter by Subject:</span>
        <select className="select" style={{ width: 220 }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<ScrollText size={36} />} title="No class summaries yet" description="Post-class summaries and Gemini meeting recaps will appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((s) => (
            <div key={s.id} className="card">
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                <Badge variant="blue">{subMap.get(s.subjectId)?.name ?? 'Subject'}</Badge>
                <Badge variant="slate">{formatShortDate(s.date)}</Badge>
              </div>
              <h3 style={{ margin: '0 0 0.5rem' }}>{s.title}</h3>
              <div className="grid-2" style={{ fontSize: '0.9rem' }}>
                {s.meetingSummary && <div><strong>Meeting Summary:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--text-secondary)' }}>{s.meetingSummary}</p></div>}
                {s.topicsDiscussed && <div><strong>Topics Discussed:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--text-secondary)' }}>{s.topicsDiscussed}</p></div>}
                {s.importantQuestions && <div><strong>Important Questions:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--text-secondary)' }}>{s.importantQuestions}</p></div>}
                {s.homeworkDiscussed && <div><strong>Homework Discussed:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--text-secondary)' }}>{s.homeworkDiscussed}</p></div>}
                {s.conceptsToRevisit && <div><strong>Concepts to Revisit:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--amber)' }}>{s.conceptsToRevisit}</p></div>}
                {s.teacherRemarks && <div><strong>Teacher Remarks:</strong><p style={{ margin: '0.2rem 0 0.6rem', color: 'var(--text-secondary)' }}>{s.teacherRemarks}</p></div>}
              </div>
              <FileAttachmentList fileIds={s.fileIds} filesMap={filesMap} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
