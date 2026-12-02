import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Plus, Presentation, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deletePresentation,
  getPresentations,
  savePresentation,
  togglePresentationPrivacy,
} from '../../services/dataService';
import { TeachingPresentation } from '../../types';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  TimestampDisplay,
} from '../common/UI';

export const PresentationsView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [items, setItems] = useState<TeachingPresentation[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);

  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<TeachingPresentation['format']>('HTML');
  const [isPrivate, setIsPrivate] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<TeachingPresentation | null>(null);

  useEffect(() => {
    if (role) getPresentations(role).then(setItems);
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
  const filtered = items.filter((p) => subjectFilter === 'ALL' || p.subjectId === subjectFilter);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || files.length === 0) {
      return showToast('Title and presentation file are required.', 'error');
    }
    try {
      await savePresentation(role, {
        subjectId,
        chapterId,
        title,
        description,
        format,
        file: files[0],
        isPrivateTeacherOnly: isPrivate,
      });
      setTitle('');
      setDescription('');
      setFiles([]);
      setIsPrivate(false);
      setShowForm(false);
      await refreshAll();
      showToast('Presentation saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Teaching Presentations"
        subtitle="PDF and sandboxed HTML presentations organized by subject and chapter. Private teacher decks are strictly hidden from students."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={16} /> Upload Presentation
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleUpload}>
          <h3 style={{ marginTop: 0 }}>Upload Teaching Presentation</h3>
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
              <label className="form-label">Format</label>
              <select className="select" value={format} onChange={(e) => setFormat(e.target.value as TeachingPresentation['format'])}>
                <option value="PDF">PDF Presentation</option>
                <option value="HTML">HTML Presentation (Sandboxed Preview)</option>
                <option value="Document">Teaching Document</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Presentation Title *</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.85rem', fontWeight: 600, color: 'var(--rose)' }}>
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            Private Teacher-Only Deck (never exposed to student account)
          </label>
          <FilePicker
            accept=".pdf,.html,.htm,.ppt,.pptx,.doc,.docx"
            multiple={false}
            allowCamera={false}
            label="Select PDF, HTML, or Document File"
            files={files}
            onChange={setFiles}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Presentation</button>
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
        <EmptyState icon={<Presentation size={36} />} title="No presentations available" description="Published teaching slides and interactive HTML decks appear here." />
      ) : (
        <div className="grid-2">
          {filtered.map((p) => {
            const sub = subMap.get(p.subjectId);
            const ch = chMap.get(p.chapterId);
            return (
              <div key={p.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="blue">{sub?.name}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}</Badge>}
                      <Badge variant="violet">{p.format}</Badge>
                      {p.isPrivateTeacherOnly && (
                        <Badge variant="red"><Lock size={11} /> Teacher Private</Badge>
                      )}
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{p.title}</h3>
                    <TimestampDisplay utcIso={p.createdAt} role={role} label="Uploaded" />
                  </div>
                  {role === 'teacher' && (
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          await togglePresentationPrivacy(role, p.id);
                          await refreshAll();
                          showToast('Visibility updated.', 'success');
                        }}
                        title={p.isPrivateTeacherOnly ? 'Publish to Student' : 'Make Teacher Private'}
                      >
                        {p.isPrivateTeacherOnly ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(p)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
                {p.description && <p style={{ margin: '0.55rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{p.description}</p>}
                <FileAttachmentList fileIds={[p.fileId]} filesMap={filesMap} />
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Presentation"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deletePresentation(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Presentation deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
