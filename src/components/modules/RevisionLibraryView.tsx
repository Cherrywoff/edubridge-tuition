import React, { useEffect, useState } from 'react';
import { Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteRevisionMaterial,
  getRevisionMaterials,
  saveRevisionMaterial,
} from '../../services/dataService';
import { RevisionCategory, RevisionMaterial } from '../../types';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  TimestampDisplay,
} from '../common/UI';

const REV_CATEGORIES: RevisionCategory[] = [
  'Formula',
  'Definition',
  'Important Question',
  'Key Concept',
  'Summary',
  'Exam Sheet',
];

export const RevisionLibraryView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [items, setItems] = useState<RevisionMaterial[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RevisionCategory>('Formula');
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<RevisionMaterial | null>(null);

  useEffect(() => {
    getRevisionMaterials().then(setItems);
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
  const chMap = new Map(chapters.map((c) => [c.id, c]));

  const filtered = items.filter((item) => {
    const mSub = subjectFilter === 'ALL' || item.subjectId === subjectFilter;
    const mCat = catFilter === 'ALL' || item.category === catFilter;
    const q = search.toLowerCase();
    const mQ = !q || item.title.toLowerCase().includes(q) || item.content.toLowerCase().includes(q);
    return mSub && mCat && mQ;
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await saveRevisionMaterial(role, { subjectId, chapterId, title, category, content, newFiles: files });
      setTitle('');
      setContent('');
      setFiles([]);
      setShowForm(false);
      await refreshAll();
      showToast('Revision material added.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Revision Library"
        subtitle="Quick-access formulas, definitions, important questions, and exam prep sheets (separate from full lesson notes)."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={16} /> Add Revision Material
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>New Quick Revision Card</h3>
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
              <label className="form-label">Revision Type</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value as RevisionCategory)}>
                {REV_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g., Chapter 10 Important Formulas" />
          </div>
          <div className="form-group">
            <label className="form-label">Quick Revision Content (Formulas / Definitions / Key Points)</label>
            <textarea className="textarea" rows={3} value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
          <FilePicker label="Attach Formula Sheet / PDF / Image (optional)" files={files} onChange={setFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Publish Revision Sheet</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
          <input className="input" style={{ paddingLeft: '2rem' }} placeholder="Quick search formulas, definitions, questions..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 190 }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="select" style={{ width: 190 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="ALL">All Types</option>
          {REV_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Sparkles size={36} />} title="No revision materials found" description="Short formulas, definitions, and exam prep sheets appear here." />
      ) : (
        <div className="grid-2">
          {filtered.map((item) => {
            const sub = subMap.get(item.subjectId);
            const ch = chMap.get(item.chapterId);
            return (
              <div key={item.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="violet">{item.category}</Badge>
                      <Badge variant="blue">{sub?.name}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}</Badge>}
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>{item.title}</h3>
                    <TimestampDisplay utcIso={item.updatedAt} role={role} />
                  </div>
                  {role === 'teacher' && (
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(item)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {item.content && (
                  <div style={{ marginTop: '0.65rem', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: 8, whiteSpace: 'pre-wrap', fontSize: '0.92rem' }}>
                    {item.content}
                  </div>
                )}
                <FileAttachmentList fileIds={item.fileIds} filesMap={filesMap} />
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Revision Material"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteRevisionMaterial(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Revision material deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
