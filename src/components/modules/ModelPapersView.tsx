import React, { useEffect, useState } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { addModelPaper, deleteModelPaper, getModelPapers } from '../../services/dataService';
import { ModelPaper } from '../../types';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  TimestampDisplay,
} from '../common/UI';

export const ModelPapersView: React.FC = () => {
  const { role, subjects, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [papers, setPapers] = useState<ModelPaper[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [showForm, setShowForm] = useState(false);

  const [examName, setExamName] = useState('__custom__');
  const [customExam, setCustomExam] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<ModelPaper | null>(null);

  useEffect(() => {
    getModelPapers().then(setPapers);
  }, [dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const allExamNames = Array.from(new Set(papers.map((p) => p.examName).filter(Boolean)));

  const filtered = papers.filter((p) => {
    const mExam = selectedExam === 'ALL' || p.examName === selectedExam;
    const mSub = selectedSubject === 'ALL' || p.subjectId === selectedSubject;
    return mExam && mSub;
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalExam = (allExamNames.length === 0 || examName === '__custom__') ? customExam.trim() : examName;
    if (!finalExam || !title.trim() || files.length === 0) {
      return showToast('Examination name, title, and at least one file are required.', 'error');
    }
    try {
      await addModelPaper(role, { examName: finalExam, subjectId, title, description, files });
      setTitle('');
      setCustomExam('');
      setDescription('');
      setFiles([]);
      setShowForm(false);
      await refreshAll();
      showToast('Model paper uploaded.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Examination Preparation (Model Papers)"
        subtitle="Subject-wise school model question papers organized under the examination headings you create."
        actions={
          <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
            <Plus size={16} /> Upload Model Paper
          </button>
        }
      />

      {showForm && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>Upload Examination Model Paper</h3>
          <div className="grid-3">
            {allExamNames.length > 0 && (
              <div className="form-group">
                <label className="form-label">Examination</label>
                <select className="select" value={examName} onChange={(e) => setExamName(e.target.value)}>
                  {allExamNames.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
                  <option value="__custom__">+ Create New Exam Heading...</option>
                </select>
              </div>
            )}
            {(allExamNames.length === 0 || examName === '__custom__') && (
              <div className="form-group">
                <label className="form-label">Examination Name *</label>
                <input className="input" value={customExam} onChange={(e) => setCustomExam(e.target.value)} placeholder="Create an exam heading..." required />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Paper Title *</label>
            <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., IHS Dubai PT2 Mathematics Sample Paper 2" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <FilePicker label="Upload Multiple Model Paper PDFs or Images" files={files} onChange={setFiles} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Model Paper</button>
          </div>
        </form>
      )}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button className={`btn btn-sm ${selectedExam === 'ALL' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelectedExam('ALL')}>
            All Exams
          </button>
          {allExamNames.map((ex) => (
            <button key={ex} className={`btn btn-sm ${selectedExam === ex ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelectedExam(ex)}>
              {ex}
            </button>
          ))}
        </div>
        <select className="select" style={{ width: 200, marginLeft: 'auto' }} value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<FolderKanban size={36} />} title="No model papers for this filter" description="Upload school model papers subject-by-subject under any examination." />
      ) : (
        <div className="grid-2">
          {filtered.map((p) => (
            <div key={p.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <Badge variant="violet">{p.examName}</Badge>
                    <Badge variant="blue">{subMap.get(p.subjectId)?.name}</Badge>
                  </div>
                  <h3 style={{ margin: '0 0 0.25rem' }}>{p.title}</h3>
                  <TimestampDisplay utcIso={p.uploadedAt} role={role} label={`Uploaded by ${p.uploadedBy}`} />
                </div>
                {(role === 'teacher' || p.uploadedBy === 'student') && (
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(p)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              {p.description && <p style={{ margin: '0.55rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{p.description}</p>}
              <FileAttachmentList fileIds={p.fileIds} filesMap={filesMap} />
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Model Paper"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteModelPaper(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Model paper deleted.', 'success');
          }
        }}
      />
    </div>
  );
};
