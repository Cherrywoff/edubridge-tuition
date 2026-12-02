import React, { useEffect, useState } from 'react';
import { Edit3, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteEnrichmentLecture,
  getEnrichmentLectures,
  saveEnrichmentLecture,
} from '../../services/dataService';
import { EnrichmentLecture } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
} from '../common/UI';

export const EnrichmentView: React.FC = () => {
  const { role, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [lectures, setLectures] = useState<EnrichmentLecture[]>([]);
  const [catFilter, setCatFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [summary, setSummary] = useState('');
  const [keyTakeaways, setKeyTakeaways] = useState('');
  const [funActivity, setFunActivity] = useState('');
  const [resourceLinks, setResourceLinks] = useState('');
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [existingFileIds, setExistingFileIds] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<EnrichmentLecture | null>(null);

  useEffect(() => {
    getEnrichmentLectures().then(setLectures);
  }, [dataRevision]);

  if (!role) return null;

  const existingCategories = Array.from(new Set(lectures.map((l) => l.category).filter(Boolean)));
  const filtered = lectures.filter((l) => catFilter === 'ALL' || l.category === catFilter);

  const resetForm = () => {
    setEditId(undefined);
    setDate(todayDateInTz(DUBAI_TZ));
    setTitle('');
    setCategory('');
    setDurationMinutes('45');
    setSummary('');
    setKeyTakeaways('');
    setFunActivity('');
    setResourceLinks('');
    setTeacherRemarks('');
    setExistingFileIds([]);
    setNewFiles([]);
    setShowForm(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !category.trim()) {
      return showToast('Lecture title and topic heading are required.', 'error');
    }
    try {
      await saveEnrichmentLecture(role, {
        id: editId,
        date,
        title,
        category: category.trim(),
        durationMinutes: Number(durationMinutes),
        summary,
        keyTakeaways,
        funActivity,
        resourceLinks,
        teacherRemarks,
        newFiles,
        existingFileIds,
      });
      resetForm();
      await refreshAll();
      showToast('Extra & Life-Skills lecture saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Extra & Life-Skills Lectures"
        subtitle="Special out-of-syllabus sessions during class time — create your own topic headings whenever you teach one."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus size={16} /> Add Bonus Lecture
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Bonus Lecture' : 'Log Extra / Out-of-Syllabus Lecture'}</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Session Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Topic Heading *</label>
              <input
                className="input"
                required
                list="enrichment-topic-headings"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Type your topic heading..."
              />
              <datalist id="enrichment-topic-headings">
                {existingCategories.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input type="number" className="input" min={10} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Lecture Title *</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., How Credit Cards, Banks & Smart Saving Work" />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Session Summary</label>
              <textarea className="textarea" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Key Takeaways for Student</label>
              <textarea className="textarea" rows={2} value={keyTakeaways} onChange={(e) => setKeyTakeaways(e.target.value)} />
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Fun Activity / Mini-Challenge</label>
              <input className="input" value={funActivity} onChange={(e) => setFunActivity(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Optional Reference Link</label>
              <input className="input" value={resourceLinks} onChange={(e) => setResourceLinks(e.target.value)} placeholder="https://..." />
            </div>
            <div className="form-group">
              <label className="form-label">Teacher Remarks</label>
              <input className="input" value={teacherRemarks} onChange={(e) => setTeacherRemarks(e.target.value)} />
            </div>
          </div>

          <FilePicker label="Attach Slides, Infographics, or PDFs (optional)" files={newFiles} onChange={setNewFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Bonus Lecture</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button className={`btn btn-sm ${catFilter === 'ALL' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCatFilter('ALL')}>
          All Topics ({lectures.length})
        </button>
        {existingCategories.map((c) => (
          <button key={c} className={`btn btn-sm ${catFilter === c ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCatFilter(c)}>
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Lightbulb size={36} />} title="No bonus lectures yet" description="Special financial literacy, general knowledge, and fun out-of-syllabus sessions appear here." />
      ) : (
        <div className="grid-2">
          {filtered.map((lec) => (
            <div key={lec.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <Badge variant="violet">{lec.category}</Badge>
                    <Badge variant="blue">{formatShortDate(lec.date)}</Badge>
                    <Badge variant="slate">{lec.durationMinutes} mins</Badge>
                  </div>
                  <h3 style={{ margin: '0 0 0.3rem' }}>{lec.title}</h3>
                </div>
                {role === 'teacher' && (
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditId(lec.id);
                        setDate(lec.date);
                        setTitle(lec.title);
                        setCategory(lec.category);
                        setDurationMinutes(String(lec.durationMinutes));
                        setSummary(lec.summary);
                        setKeyTakeaways(lec.keyTakeaways);
                        setFunActivity(lec.funActivity);
                        setResourceLinks(lec.resourceLinks);
                        setTeacherRemarks(lec.teacherRemarks);
                        setExistingFileIds(lec.fileIds);
                        setNewFiles([]);
                        setShowForm(true);
                      }}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(lec)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>

              {lec.summary && <p style={{ margin: '0.45rem 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{lec.summary}</p>}
              {lec.keyTakeaways && (
                <div style={{ padding: '0.65rem 0.8rem', background: 'var(--bg-app)', borderRadius: 10, whiteSpace: 'pre-wrap', fontSize: '0.88rem', marginBottom: '0.5rem' }}>
                  <strong>Key Takeaways:</strong>{'\n'}
                  {lec.keyTakeaways}
                </div>
              )}
              {lec.funActivity && (
                <div style={{ padding: '0.5rem 0.75rem', background: 'var(--emerald-soft)', borderRadius: 8, fontSize: '0.86rem', marginBottom: '0.45rem' }}>
                  <strong>Fun Challenge:</strong> {lec.funActivity}
                </div>
              )}
              {lec.resourceLinks && (
                <div style={{ fontSize: '0.84rem', marginBottom: '0.4rem' }}>
                  <a href={lec.resourceLinks} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>
                    Explore Resource Link →
                  </a>
                </div>
              )}
              {lec.teacherRemarks && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  <strong>Teacher Note:</strong> {lec.teacherRemarks}
                </div>
              )}
              <FileAttachmentList fileIds={lec.fileIds} filesMap={filesMap} />
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Bonus Lecture"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteEnrichmentLecture(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Lecture deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
