import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  CheckCircle2,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  addTextbookPage,
  deleteTextbookPage,
  getTextbookPages,
  reorderTextbookPage,
  replaceTextbookPageImage,
  saveChapter,
  saveSubject,
} from '../../services/dataService';
import { TextbookPage } from '../../types';
import {
  Badge,
  ConfirmModal,
  EmptyState,
  FileAttachmentList,
  FilePicker,
  PageHeader,
  TimestampDisplay,
} from '../common/UI';

export const TextbookLibraryView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [pages, setPages] = useState<TextbookPage[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');

  // Multi-page add loop state (Add Page -> Save -> Add Another Page)
  const [addingPage, setAddingPage] = useState(false);
  const [pageFiles, setPageFiles] = useState<File[]>([]);
  const [pageNotes, setPageNotes] = useState('');
  const [lastSavedCount, setLastSavedCount] = useState(0);

  // Create subject / chapter modals
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subDesc, setSubDesc] = useState('');

  const [showNewChapter, setShowNewChapter] = useState(false);
  const [chNumber, setChNumber] = useState('1');
  const [chName, setChName] = useState('');
  const [chRequested, setChRequested] = useState(true);

  const [deletePage, setDeletePage] = useState<TextbookPage | null>(null);

  useEffect(() => {
    getTextbookPages().then(setPages);
  }, [dataRevision]);

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  const subjectChapters = chapters.filter((c) => c.subjectId === selectedSubjectId);

  useEffect(() => {
    if (subjectChapters.length > 0 && !subjectChapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId(subjectChapters[0].id);
    } else if (subjectChapters.length === 0) {
      setSelectedChapterId('');
    }
  }, [selectedSubjectId, subjectChapters, selectedChapterId]);

  if (!role) return null;

  const activeChapter = subjectChapters.find((c) => c.id === selectedChapterId);
  const chapterPages = pages
    .filter((p) => p.chapterId === selectedChapterId)
    .sort((a, b) => a.pageNumber - b.pageNumber);

  const handleSavePage = async (addAnother: boolean) => {
    if (!selectedSubjectId || !selectedChapterId) {
      return showToast('Select a subject and chapter first.', 'error');
    }
    if (pageFiles.length === 0) {
      return showToast('Capture or choose at least one page image or PDF.', 'error');
    }
    try {
      for (const file of pageFiles) {
        await addTextbookPage(role, {
          subjectId: selectedSubjectId,
          chapterId: selectedChapterId,
          file,
          notes: pageNotes,
        });
      }
      setLastSavedCount((c) => c + pageFiles.length);
      setPageFiles([]);
      setPageNotes('');
      setAddingPage(addAnother);
      await refreshAll();
      showToast(
        addAnother
          ? 'Page saved! Ready to capture/add the next page.'
          : 'Textbook page(s) saved in sequence.',
        'success'
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Digital Textbook Library"
        subtitle="Subject → Chapter → Individual Pages. Upload or capture pages one-by-one with no page limit."
        actions={
          <>
            {role === 'teacher' && (
              <button className="btn btn-outline" onClick={() => setShowNewSubject((v) => !v)}>
                <FolderPlus size={16} /> New Subject
              </button>
            )}
            <button className="btn btn-outline" onClick={() => setShowNewChapter((v) => !v)}>
              <Plus size={16} /> {role === 'teacher' ? 'Request / Add Chapter' : 'Create Chapter'}
            </button>
            <button
              className="btn btn-primary"
              disabled={!selectedChapterId}
              onClick={() => {
                setAddingPage(true);
                setLastSavedCount(0);
              }}
            >
              <Camera size={16} /> Add Page
            </button>
          </>
        }
      />

      {showNewSubject && role === 'teacher' && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>Create Subject</h3>
          <div className="grid-3">
            <input className="input" placeholder="Subject Name" value={subName} onChange={(e) => setSubName(e.target.value)} />
            <input className="input" placeholder="Code (e.g., ARABIC)" value={subCode} onChange={(e) => setSubCode(e.target.value)} />
            <input className="input" placeholder="Description" value={subDesc} onChange={(e) => setSubDesc(e.target.value)} />
          </div>
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline btn-sm" onClick={() => setShowNewSubject(false)}>Cancel</button>
            <button
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (!subName.trim()) return;
                const created = await saveSubject(role, { name: subName, code: subCode || subName.slice(0, 4), color: '#2563EB', description: subDesc });
                setSelectedSubjectId(created.id);
                setSubName('');
                setSubCode('');
                setSubDesc('');
                setShowNewSubject(false);
                await refreshAll();
                showToast('Subject created.', 'success');
              }}
            >
              Create Subject
            </button>
          </div>
        </div>
      )}

      {showNewChapter && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>{role === 'teacher' ? 'Create / Request Textbook Chapter' : 'Create Textbook Chapter'}</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Chapter Number</label>
              <input type="number" className="input" min={1} value={chNumber} onChange={(e) => setChNumber(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Chapter Name</label>
              <input className="input" placeholder="e.g., Triangles" value={chName} onChange={(e) => setChName(e.target.value)} />
            </div>
            {role === 'teacher' && (
              <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', paddingBottom: 8 }}>
                  <input type="checkbox" checked={chRequested} onChange={(e) => setChRequested(e.target.checked)} />
                  Notify student to upload pages
                </label>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline btn-sm" onClick={() => setShowNewChapter(false)}>Cancel</button>
            <button
              className="btn btn-primary btn-sm"
              onClick={async () => {
                if (!chName.trim() || !selectedSubjectId) return;
                const ch = await saveChapter(role, {
                  subjectId: selectedSubjectId,
                  number: Number(chNumber),
                  name: chName,
                  requestedByTeacher: role === 'teacher' ? chRequested : false,
                  textbookCompleted: false,
                  notesCompleted: false,
                });
                setSelectedChapterId(ch.id);
                setChName('');
                setShowNewChapter(false);
                await refreshAll();
                showToast('Chapter added.', 'success');
              }}
            >
              Save Chapter
            </button>
          </div>
        </div>
      )}

      {/* Subject Tabs & Chapter Selector */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
          {subjects.map((sub) => (
            <button
              key={sub.id}
              className={`btn btn-sm ${selectedSubjectId === sub.id ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSelectedSubjectId(sub.id)}
            >
              {sub.name}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px' }}>
            <label className="form-label">Select Chapter</label>
            <select className="select" value={selectedChapterId} onChange={(e) => setSelectedChapterId(e.target.value)}>
              {subjectChapters.length === 0 ? (
                <option value="">No chapters yet — create one above</option>
              ) : (
                subjectChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    Ch {c.number}: {c.name} {c.requestedByTeacher ? '(Requested by Teacher)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {activeChapter && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', paddingTop: 20, flexWrap: 'wrap' }}>
              <Badge variant={activeChapter.textbookCompleted ? 'green' : 'amber'}>
                {activeChapter.textbookCompleted ? 'Chapter Completed' : 'Upload In Progress'}
              </Badge>
              {activeChapter.requestedByTeacher && <Badge variant="blue">Teacher Requested</Badge>}
              <button
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  await saveChapter(role, {
                    ...activeChapter,
                    textbookCompleted: !activeChapter.textbookCompleted,
                  });
                  await refreshAll();
                  showToast('Chapter completion status updated.', 'success');
                }}
              >
                <CheckCircle2 size={14} /> {activeChapter.textbookCompleted ? 'Mark In Progress' : 'Mark Chapter Complete'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add Page Guided Workflow */}
      {addingPage && activeChapter && (
        <div className="card" style={{ marginBottom: '1.25rem', borderColor: 'var(--primary)', background: 'var(--primary-soft)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0 }}>
              Add Page to Chapter {activeChapter.number}: {activeChapter.name}
            </h3>
            {lastSavedCount > 0 && <Badge variant="green">{lastSavedCount} page(s) saved in this session</Badge>}
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Next page number will be assigned automatically (#{chapterPages.length + 1}). Capture a photo using your tablet camera or upload image / PDF files.
          </p>
          <FilePicker
            accept="image/*,application/pdf,.pdf"
            multiple
            allowCamera
            label="Capture Textbook Page Photo or Browse Images / PDFs"
            files={pageFiles}
            onChange={setPageFiles}
          />
          <div className="form-group" style={{ marginTop: '0.75rem' }}>
            <label className="form-label">Page Notes / Section Label (optional)</label>
            <input className="input" value={pageNotes} onChange={(e) => setPageNotes(e.target.value)} placeholder="e.g., Exercise 4.3 Word Problems" />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button className="btn btn-outline" onClick={() => setAddingPage(false)}>Done</button>
            <button className="btn btn-outline" onClick={() => handleSavePage(false)}>Save Page & Close</button>
            <button className="btn btn-primary" onClick={() => handleSavePage(true)}>
              <Plus size={15} /> Save & Add Another Page
            </button>
          </div>
        </div>
      )}

      {/* Pages Grid */}
      {chapterPages.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={36} />}
          title="No textbook pages uploaded for this chapter"
          description="Click 'Add Page' to photograph or upload pages one by one. Pages are automatically numbered and ordered."
          action={
            selectedChapterId ? (
              <button className="btn btn-primary" onClick={() => setAddingPage(true)}>
                <Camera size={16} /> Add First Page
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid-2">
          {chapterPages.map((pg, idx) => (
            <div key={pg.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Badge variant="blue">Page {pg.pageNumber}</Badge>
                  <strong style={{ fontSize: '0.94rem' }}>{pg.notes || pg.fileName}</strong>
                </div>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={idx === 0}
                    onClick={async () => {
                      await reorderTextbookPage(role, pg.chapterId, pg.id, 'up');
                      await refreshAll();
                    }}
                    title="Move Earlier"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={idx === chapterPages.length - 1}
                    onClick={async () => {
                      await reorderTextbookPage(role, pg.chapterId, pg.id, 'down');
                      await refreshAll();
                    }}
                    title="Move Later"
                  >
                    <ArrowDown size={14} />
                  </button>
                  {(role === 'teacher' || pg.uploadedBy === 'student') && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--rose)' }}
                      onClick={() => setDeletePage(pg)}
                      title="Delete Page"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              <TimestampDisplay utcIso={pg.uploadedAt} role={role} label="Uploaded" />

              <FileAttachmentList
                fileIds={[pg.fileId]}
                filesMap={filesMap}
                onReplaceFileId={async (_fid, nf) => {
                  try {
                    await replaceTextbookPageImage(role, pg.id, nf);
                    await refreshAll();
                    showToast(`Page ${pg.pageNumber} replaced.`, 'success');
                  } catch (err) {
                    showToast((err as Error).message, 'error');
                  }
                }}
              />
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletePage)}
        title="Delete Textbook Page"
        message={`Delete Page ${deletePage?.pageNumber} (${deletePage?.fileName})? Remaining pages will be renumbered automatically.`}
        confirmLabel="Delete Page"
        danger
        onCancel={() => setDeletePage(null)}
        onConfirm={async () => {
          if (deletePage) {
            try {
              await deleteTextbookPage(role, deletePage.id);
              setDeletePage(null);
              await refreshAll();
              showToast('Page deleted and sequence updated.', 'success');
            } catch (err) {
              showToast((err as Error).message, 'error');
            }
          }
        }}
      />
    </div>
  );
};
