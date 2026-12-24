import React, { useEffect, useState } from 'react';
import { Newspaper, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  acknowledgeSchoolUpdate,
  createSchoolUpdate,
  deleteSchoolUpdate,
  getSchoolUpdates,
} from '../../services/dataService';
import { SchoolUpdate, SchoolUpdateCategory } from '../../types';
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

const CATEGORIES: SchoolUpdateCategory[] = [
  'Circular',
  'Notice',
  'Exam Announcement',
  'Exam Timetable',
  'Syllabus',
  'Other',
];

export const SchoolUpdatesView: React.FC = () => {
  const { role, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [items, setItems] = useState<SchoolUpdate[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SchoolUpdateCategory>('Circular');
  const [examAssociation, setExamAssociation] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<SchoolUpdate | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    getSchoolUpdates().then(setItems);
  }, [dataRevision]);

  if (!role) return null;

  const filtered = items.filter((item) => {
    const matchCat = categoryFilter === 'ALL' || item.category === categoryFilter;
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      (item.title ?? '').toLowerCase().includes(q) ||
      (item.description ?? '').toLowerCase().includes(q) ||
      (item.examAssociation ?? '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return showToast('Please enter a document title.', 'error');
    try {
      await createSchoolUpdate(role, { title, category, description, examAssociation, files });
      setTitle('');
      setDescription('');
      setExamAssociation('');
      setFiles([]);
      setShowForm(false);
      await refreshAll();
      showToast('School update uploaded and saved to IndexedDB.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="School Updates (IHS Dubai)"
        subtitle="Upload and organize school circulars, exam announcements, timetables, and syllabus documents."
        actions={
          <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
            <Plus size={16} /> {showForm ? 'Close Upload Form' : 'Upload School Update'}
          </button>
        }
      />

      {showForm && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSubmit}>
          <h3 style={{ marginTop: 0 }}>Upload Circular / Notice / Exam Document</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Document Title *</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., PT2 Timetable Circular" required />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value as SchoolUpdateCategory)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Examination Association (optional)</label>
              <input className="input" value={examAssociation} onChange={(e) => setExamAssociation(e.target.value)} placeholder="e.g., PT2, Half-Yearly, Annual" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description / Details</label>
            <textarea className="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Key dates or instructions mentioned in the notice..." />
          </div>
          <FilePicker label="Attach Circular Photos, Scans or PDFs" files={files} onChange={setFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save School Update</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
          <input className="input" style={{ paddingLeft: '2rem' }} placeholder="Search circulars, exams, descriptions..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 210 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Newspaper size={36} />} title="No school updates match your filter" description="Upload a school circular, notice, or exam timetable to share it." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {filtered.map((item) => (
            <div key={item.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <Badge variant="blue">{item.category}</Badge>
                    {item.examAssociation && <Badge variant="violet">{item.examAssociation}</Badge>}
                    <StatusBadge status={item.teacherStatus} />
                  </div>
                  <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.08rem' }}>{item.title}</h3>
                  <TimestampDisplay
                    utcIso={item.uploadedAt || (item as unknown as { createdAt?: string }).createdAt || new Date().toISOString()}
                    role={role}
                    label={`Uploaded by ${item.uploadedBy || 'teacher'}`}
                  />
                </div>
                {role === 'teacher' && (
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(item)}>
                    <Trash2 size={15} /> Delete
                  </button>
                )}
              </div>

              {item.description && <p style={{ margin: '0.65rem 0', color: 'var(--text-secondary)' }}>{item.description}</p>}

              <FileAttachmentList fileIds={item.fileIds} filesMap={filesMap} />

              {item.teacherNote && (
                <div style={{ marginTop: '0.75rem', padding: '0.55rem 0.75rem', background: 'var(--emerald-soft)', borderRadius: 8, fontSize: '0.86rem' }}>
                  <strong>Teacher Note:</strong> {item.teacherNote}
                </div>
              )}

              {role === 'teacher' && (
                <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 220px' }}
                    placeholder="Add acknowledgement remark..."
                    value={noteDrafts[item.id] ?? item.teacherNote ?? ''}
                    onChange={(e) => setNoteDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                  />
                  <button
                    className="btn btn-emerald btn-sm"
                    onClick={async () => {
                      await acknowledgeSchoolUpdate(role, item.id, 'Acknowledged', noteDrafts[item.id] ?? item.teacherNote);
                      await refreshAll();
                      showToast('Marked as Acknowledged.', 'success');
                    }}
                  >
                    Acknowledge
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await acknowledgeSchoolUpdate(role, item.id, 'Action Needed', noteDrafts[item.id] ?? item.teacherNote);
                      await refreshAll();
                      showToast('Marked Action Needed.', 'info');
                    }}
                  >
                    Action Needed
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete School Update"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteSchoolUpdate(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('School update deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
