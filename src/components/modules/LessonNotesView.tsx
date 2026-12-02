import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteLessonNote,
  getLessonNotes,
  saveChapter,
  saveLessonNote,
} from '../../services/dataService';
import { LessonNote } from '../../types';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  TimestampDisplay,
} from '../common/UI';

export const LessonNotesView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [published, setPublished] = useState(true);
  const [existingFileIds, setExistingFileIds] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<LessonNote | null>(null);

  useEffect(() => {
    if (role) getLessonNotes(role).then(setNotes);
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

  const filtered = notes.filter((n) => {
    const matchSub = subjectFilter === 'ALL' || n.subjectId === subjectFilter;
    const q = search.toLowerCase();
    const matchQ = !q || n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q);
    return matchSub && matchQ;
  });

  const startEdit = (n: LessonNote) => {
    setEditId(n.id);
    setSubjectId(n.subjectId);
    setChapterId(n.chapterId);
    setTitle(n.title);
    setDescription(n.description);
    setPublished(n.published);
    setExistingFileIds(n.fileIds);
    setNewFiles([]);
    setShowForm(true);
  };

  const resetForm = () => {
    setEditId(undefined);
    setTitle('');
    setDescription('');
    setPublished(true);
    setExistingFileIds([]);
    setNewFiles([]);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId || !chapterId) return showToast('Subject, chapter, and title are required.', 'error');
    try {
      await saveLessonNote(role, {
        id: editId,
        subjectId,
        chapterId,
        title,
        description,
        published,
        newFiles,
        existingFileIds,
      });
      resetForm();
      await refreshAll();
      showToast('Lesson notes saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Lesson Notes"
        subtitle="Subject → Chapter → Notes uploaded after teaching each chapter."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus size={16} /> Upload Lesson Notes
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSubmit}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Lesson Notes' : 'Upload New Lesson Notes'}</h3>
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
            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 8 }}>
                <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
                Published to Student
              </label>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes Title *</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g., Chapter 4 Complete Solved Notes" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <FilePicker
            accept="application/pdf,image/*,.doc,.docx,.txt"
            label="Upload PDF, Images, or Documents"
            files={newFiles}
            onChange={setNewFiles}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Notes</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
          <input className="input" style={{ paddingLeft: '2rem' }} placeholder="Search lesson notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 210 }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<FileText size={36} />} title="No lesson notes found" description="Lesson notes uploaded by the teacher appear here for study and download." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {filtered.map((n) => {
            const sub = subMap.get(n.subjectId);
            const ch = chMap.get(n.chapterId);
            return (
              <div key={n.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant="blue">{sub?.name ?? 'Subject'}</Badge>
                      {ch && <Badge variant="slate">Ch {ch.number}: {ch.name}</Badge>}
                      {ch?.notesCompleted && <Badge variant="green">Chapter Completed</Badge>}
                      {!n.published && <Badge variant="amber">Draft (Hidden from Student)</Badge>}
                    </div>
                    <h3 style={{ margin: '0 0 0.25rem' }}>{n.title}</h3>
                    <TimestampDisplay utcIso={n.updatedAt} role={role} label="Updated" />
                  </div>

                  {role === 'teacher' && (
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {ch && (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await saveChapter(role, { ...ch, notesCompleted: !ch.notesCompleted });
                            await refreshAll();
                            showToast('Chapter completion toggled.', 'success');
                          }}
                        >
                          <CheckCircle2 size={14} /> {ch.notesCompleted ? 'Reopen Ch' : 'Complete Ch'}
                        </button>
                      )}
                      <button className="btn btn-outline btn-sm" onClick={() => startEdit(n)}>
                        <Edit3 size={14} /> Edit
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(n)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {n.description && <p style={{ margin: '0.6rem 0', color: 'var(--text-secondary)' }}>{n.description}</p>}
                <FileAttachmentList fileIds={n.fileIds} filesMap={filesMap} />
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Lesson Notes"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteLessonNote(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Lesson notes deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
