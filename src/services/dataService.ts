import {
  ActivityLog,
  AppNotification,
  Chapter,
  ChatMessage,
  ClassSummary,
  CustomAssessment,
  DailyProgressRecord,
  DailyQuiz,
  DailyReward,
  EnrichmentLecture,
  FeeRecord,
  GoogleMeetSession,
  HomeworkAssignment,
  LessonNote,
  MockTest,
  ModelPaper,
  ModuleKey,
  RevisionMaterial,
  SchoolUpdate,
  StoredFile,
  StudentPrivateProfile,
  Subject,
  TeachingPresentation,
  TextbookPage,
  TimetableSlot,
  UnifiedMarkEntry,
  UserRole,
  WeeklyTest,
} from '../types';
import { DUBAI_TZ, nowUtcIso, todayDateInTz } from '../utils/time';
import { deleteItem, getAll, getByKey, putItem } from './db';
import { assertTeacher, PermissionError, sanitizeForStudent } from './permissions';
import { compressImageIfNeeded } from './imageCompress';
import { uploadFileToCloud } from './cloudSync';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function logActivity(
  actorRole: UserRole,
  action: string,
  category: string,
  details: string
): Promise<void> {
  const entry: ActivityLog = {
    id: uid('log'),
    actorRole,
    actorName: actorRole === 'teacher' ? 'Teacher (India)' : 'Student (IHS Dubai)',
    action,
    category,
    details,
    timestampUtc: nowUtcIso(),
  };
  await putItem('activityLogs', entry);
}

async function notify(
  targetRole: UserRole,
  title: string,
  message: string,
  category: string,
  linkModule: ModuleKey
): Promise<void> {
  const item: AppNotification = {
    id: uid('notif'),
    targetRole,
    title,
    message,
    category,
    linkModule,
    createdAt: nowUtcIso(),
    read: false,
  };
  await putItem('notifications', item);
}

// Allowed file validation
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB per file

export async function saveUploadedFile(
  file: File | Blob,
  name: string,
  category: string,
  uploadedBy: UserRole
): Promise<StoredFile> {
  const processedFile = file instanceof File ? await compressImageIfNeeded(file) : file;
  const finalName = processedFile instanceof File ? processedFile.name : name;
  if (processedFile.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File "${finalName}" exceeds the 20 MB single-file limit.`);
  }
  const mimeType =
    processedFile.type ||
    (finalName.endsWith('.pdf') ? 'application/pdf' : finalName.endsWith('.html') ? 'text/html' : 'application/octet-stream');
  const record: StoredFile = {
    id: uid('file'),
    name: finalName,
    mimeType,
    size: processedFile.size,
    blob: processedFile,
    category,
    uploadedBy,
    createdAt: nowUtcIso(),
  };
  await putItem('files', record);
  await uploadFileToCloud(record);
  return record;
}

export async function replaceStoredFile(
  existingFileId: string,
  newFile: File,
  category: string,
  role: UserRole
): Promise<StoredFile> {
  const existing = await getByKey<StoredFile>('files', existingFileId);
  if (existing && existing.uploadedBy !== role && role !== 'teacher') {
    throw new PermissionError('You can only replace files you uploaded.');
  }
  const processed = await compressImageIfNeeded(newFile);
  const updated: StoredFile = {
    id: existingFileId,
    name: processed.name,
    mimeType: processed.type || 'application/octet-stream',
    size: processed.size,
    blob: processed,
    category,
    uploadedBy: role,
    createdAt: nowUtcIso(),
  };
  await putItem('files', updated);
  await uploadFileToCloud(updated);
  return updated;
}

export async function getStoredFile(fileId: string): Promise<StoredFile | undefined> {
  return getByKey<StoredFile>('files', fileId);
}

export async function getAllFilesMap(): Promise<Record<string, StoredFile>> {
  const files = await getAll<StoredFile>('files');
  const map: Record<string, StoredFile> = {};
  for (const f of files) {
    map[f.id] = f;
  }
  return map;
}

// ==================== SUBJECTS & CHAPTERS ====================

export async function getSubjects(): Promise<Subject[]> {
  return getAll<Subject>('subjects');
}

export async function saveSubject(role: UserRole, subject: Omit<Subject, 'id' | 'createdAt'> & { id?: string }): Promise<Subject> {
  assertTeacher(role, 'create or edit subjects');
  const item: Subject = {
    id: subject.id ?? uid('sub'),
    name: subject.name.trim(),
    code: subject.code.trim().toUpperCase(),
    color: subject.color || '#2563EB',
    description: subject.description.trim(),
    createdAt: nowUtcIso(),
  };
  await putItem('subjects', item);
  await logActivity(role, 'Saved Subject', 'Curriculum', `${item.name} (${item.code})`);
  return item;
}

export async function getChapters(): Promise<Chapter[]> {
  const list = await getAll<Chapter>('chapters');
  return list.sort((a, b) => a.number - b.number);
}

export async function saveChapter(
  role: UserRole,
  chapter: Omit<Chapter, 'id' | 'createdAt'> & { id?: string }
): Promise<Chapter> {
  const existing = chapter.id ? await getByKey<Chapter>('chapters', chapter.id) : undefined;
  const item: Chapter = {
    id: chapter.id ?? uid('ch'),
    subjectId: chapter.subjectId,
    number: Number(chapter.number) || 1,
    name: chapter.name.trim(),
    requestedByTeacher: role === 'teacher' ? chapter.requestedByTeacher : existing?.requestedByTeacher ?? false,
    textbookCompleted: chapter.textbookCompleted,
    notesCompleted: role === 'teacher' ? chapter.notesCompleted : existing?.notesCompleted ?? false,
    createdAt: existing?.createdAt ?? nowUtcIso(),
  };
  await putItem('chapters', item);
  await logActivity(role, existing ? 'Updated Chapter' : 'Created Chapter', 'Curriculum', `Ch ${item.number}: ${item.name}`);
  if (role === 'teacher' && item.requestedByTeacher && !existing?.requestedByTeacher) {
    await notify('student', 'Chapter Textbook Requested', `Teacher requested pages for Chapter ${item.number}: ${item.name}.`, 'Textbooks', 'textbooks');
  }
  return item;
}

// ==================== TEXTBOOK LIBRARY ====================

export async function getTextbookPages(): Promise<TextbookPage[]> {
  const pages = await getAll<TextbookPage>('textbookPages');
  return pages.sort((a, b) => a.pageNumber - b.pageNumber);
}

export async function addTextbookPage(
  role: UserRole,
  input: { subjectId: string; chapterId: string; file: File; notes: string }
): Promise<TextbookPage> {
  const all = await getTextbookPages();
  const chapterPages = all.filter((p) => p.chapterId === input.chapterId);
  const nextNum = chapterPages.length > 0 ? Math.max(...chapterPages.map((p) => p.pageNumber)) + 1 : 1;

  const stored = await saveUploadedFile(input.file, input.file.name, 'textbook', role);
  const page: TextbookPage = {
    id: uid('tbp'),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    pageNumber: nextNum,
    fileId: stored.id,
    fileName: stored.name,
    notes: input.notes.trim(),
    uploadedBy: role,
    uploadedAt: nowUtcIso(),
  };
  await putItem('textbookPages', page);
  await logActivity(role, 'Uploaded Textbook Page', 'Textbooks', `Page ${nextNum} (${stored.name})`);
  if (role === 'student') {
    await notify('teacher', 'New Textbook Page Uploaded', `Student uploaded Page ${nextNum} (${stored.name}).`, 'Textbooks', 'textbooks');
  }
  return page;
}

export async function reorderTextbookPage(
  _role: UserRole,
  chapterId: string,
  pageId: string,
  direction: 'up' | 'down'
): Promise<void> {
  const all = (await getTextbookPages()).filter((p) => p.chapterId === chapterId);
  const idx = all.findIndex((p) => p.id === pageId);
  if (idx === -1) return;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= all.length) return;

  const temp = all[idx].pageNumber;
  all[idx].pageNumber = all[swapIdx].pageNumber;
  all[swapIdx].pageNumber = temp;
  await putItem('textbookPages', all[idx]);
  await putItem('textbookPages', all[swapIdx]);
}

export async function replaceTextbookPageImage(
  role: UserRole,
  pageId: string,
  newFile: File
): Promise<void> {
  const page = await getByKey<TextbookPage>('textbookPages', pageId);
  if (!page) throw new Error('Textbook page not found.');
  const updatedFile = await replaceStoredFile(page.fileId, newFile, 'textbook', role);
  await putItem('textbookPages', {
    ...page,
    fileName: updatedFile.name,
    uploadedAt: nowUtcIso(),
  });
  await logActivity(role, 'Replaced Textbook Page', 'Textbooks', `Page ${page.pageNumber} replaced with ${updatedFile.name}`);
}

export async function deleteTextbookPage(role: UserRole, pageId: string): Promise<void> {
  const page = await getByKey<TextbookPage>('textbookPages', pageId);
  if (!page) return;
  if (role !== 'teacher' && page.uploadedBy !== 'student') {
    throw new PermissionError('Cannot delete pages uploaded by teacher.');
  }
  await deleteItem('textbookPages', pageId);
  await deleteItem('files', page.fileId);

  // Re-number remaining pages sequentially
  const remaining = (await getTextbookPages()).filter((p) => p.chapterId === page.chapterId);
  for (let i = 0; i < remaining.length; i++) {
    if (remaining[i].pageNumber !== i + 1) {
      await putItem('textbookPages', { ...remaining[i], pageNumber: i + 1 });
    }
  }
  await logActivity(role, 'Deleted Textbook Page', 'Textbooks', `Removed Page ${page.pageNumber} (${page.fileName})`);
}

// ==================== SCHOOL UPDATES ====================

export async function getSchoolUpdates(): Promise<SchoolUpdate[]> {
  const list = await getAll<SchoolUpdate>('schoolUpdates');
  return list.sort((a, b) =>
    (b.uploadedAt ?? (b as unknown as { createdAt?: string }).createdAt ?? '').localeCompare(
      a.uploadedAt ?? (a as unknown as { createdAt?: string }).createdAt ?? ''
    )
  );
}

export async function createSchoolUpdate(
  role: UserRole,
  input: {
    title: string;
    category: SchoolUpdate['category'];
    description: string;
    examAssociation: string;
    files: File[];
  }
): Promise<SchoolUpdate> {
  const fileIds: string[] = [];
  for (const f of input.files) {
    const saved = await saveUploadedFile(f, f.name, 'school-update', role);
    fileIds.push(saved.id);
  }
  const record: SchoolUpdate = {
    id: uid('su'),
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    examAssociation: input.examAssociation.trim(),
    fileIds,
    uploadedBy: role,
    uploadedAt: nowUtcIso(),
    teacherStatus: role === 'teacher' ? 'Acknowledged' : 'Pending Review',
    teacherNote: '',
  };
  await putItem('schoolUpdates', record);
  await logActivity(role, 'Uploaded School Update', 'School Updates', `${record.category}: ${record.title}`);
  if (role === 'student') {
    await notify('teacher', 'New School Circular / Notice', `Student uploaded "${record.title}" (${record.category}).`, 'School Updates', 'school-updates');
  } else {
    await notify('student', 'School Update Added', `Teacher posted "${record.title}".`, 'School Updates', 'school-updates');
  }
  return record;
}

export async function acknowledgeSchoolUpdate(
  role: UserRole,
  id: string,
  status: SchoolUpdate['teacherStatus'],
  teacherNote: string
): Promise<void> {
  assertTeacher(role, 'acknowledge or organize school updates');
  const existing = await getByKey<SchoolUpdate>('schoolUpdates', id);
  if (!existing) throw new Error('School update not found');
  await putItem('schoolUpdates', { ...existing, teacherStatus: status, teacherNote: teacherNote.trim() });
  await logActivity(role, 'Updated School Notice Status', 'School Updates', `${existing.title} -> ${status}`);
}

export async function deleteSchoolUpdate(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete school updates');
  await deleteItem('schoolUpdates', id);
  await logActivity(role, 'Deleted School Update', 'School Updates', `Deleted ID ${id}`);
}

// ==================== LESSON NOTES ====================

export async function getLessonNotes(role: UserRole): Promise<LessonNote[]> {
  const all = await getAll<LessonNote>('lessonNotes');
  const filtered = role === 'teacher' ? all : all.filter((n) => n.published);
  return filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveLessonNote(
  role: UserRole,
  input: {
    id?: string;
    subjectId: string;
    chapterId: string;
    title: string;
    description: string;
    published: boolean;
    newFiles: File[];
    existingFileIds?: string[];
  }
): Promise<LessonNote> {
  assertTeacher(role, 'create or edit lesson notes');
  const existing = input.id ? await getByKey<LessonNote>('lessonNotes', input.id) : undefined;
  const fileIds = [...(input.existingFileIds ?? existing?.fileIds ?? [])];
  for (const f of input.newFiles) {
    const saved = await saveUploadedFile(f, f.name, 'lesson-notes', role);
    fileIds.push(saved.id);
  }
  const now = nowUtcIso();
  const note: LessonNote = {
    id: input.id ?? uid('ln'),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    description: input.description.trim(),
    fileIds,
    published: input.published,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('lessonNotes', note);
  await logActivity(role, existing ? 'Updated Lesson Notes' : 'Uploaded Lesson Notes', 'Lesson Notes', note.title);
  if (note.published) {
    await notify('student', 'New Lesson Notes Published', `"${note.title}" is ready to study.`, 'Lesson Notes', 'lesson-notes');
  }
  return note;
}

export async function deleteLessonNote(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete lesson notes');
  await deleteItem('lessonNotes', id);
  await logActivity(role, 'Deleted Lesson Notes', 'Lesson Notes', `Deleted ID ${id}`);
}

// ==================== REVISION LIBRARY ====================

export async function getRevisionMaterials(): Promise<RevisionMaterial[]> {
  const list = await getAll<RevisionMaterial>('revisionNotes');
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveRevisionMaterial(
  role: UserRole,
  input: {
    id?: string;
    subjectId: string;
    chapterId: string;
    title: string;
    category: RevisionMaterial['category'];
    content: string;
    newFiles: File[];
    existingFileIds?: string[];
  }
): Promise<RevisionMaterial> {
  assertTeacher(role, 'manage revision library');
  const existing = input.id ? await getByKey<RevisionMaterial>('revisionNotes', input.id) : undefined;
  const fileIds = [...(input.existingFileIds ?? existing?.fileIds ?? [])];
  for (const f of input.newFiles) {
    const saved = await saveUploadedFile(f, f.name, 'revision', role);
    fileIds.push(saved.id);
  }
  const now = nowUtcIso();
  const item: RevisionMaterial = {
    id: input.id ?? uid('rev'),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    category: input.category,
    content: input.content.trim(),
    fileIds,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('revisionNotes', item);
  await logActivity(role, 'Saved Revision Material', 'Revision Library', `${item.category}: ${item.title}`);
  await notify('student', 'Revision Material Published', `New ${item.category}: "${item.title}".`, 'Revision Library', 'revision-library');
  return item;
}

export async function deleteRevisionMaterial(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete revision material');
  await deleteItem('revisionNotes', id);
  await logActivity(role, 'Deleted Revision Material', 'Revision Library', `Deleted ID ${id}`);
}

// ==================== DAILY HOMEWORK ====================

export async function getHomeworkList(role: UserRole): Promise<HomeworkAssignment[]> {
  const list = await getAll<HomeworkAssignment>('homework');
  const sorted = list.sort((a, b) => b.assignedDate.localeCompare(a.assignedDate));
  if (role === 'student') {
    return sorted.map((h) => sanitizeForStudent(h, ['privateTeacherNote'])) as HomeworkAssignment[];
  }
  return sorted;
}

export async function assignHomework(
  role: UserRole,
  input: {
    id?: string;
    subjectId: string;
    chapterId: string;
    title: string;
    instructions: string;
    questionsText: string;
    assignedDate: string;
    dueDate: string;
    maxMarks: number;
    remarks: string;
    attachmentFiles: File[];
  }
): Promise<HomeworkAssignment> {
  assertTeacher(role, 'assign or edit homework');
  const existing = input.id ? await getByKey<HomeworkAssignment>('homework', input.id) : undefined;
  const attachmentFileIds = [...(existing?.attachmentFileIds ?? [])];
  for (const f of input.attachmentFiles) {
    const saved = await saveUploadedFile(f, f.name, 'homework-attachment', role);
    attachmentFileIds.push(saved.id);
  }

  const record: HomeworkAssignment = {
    id: input.id ?? uid('hw'),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    questionsText: input.questionsText.trim(),
    attachmentFileIds,
    assignedDate: input.assignedDate,
    dueDate: input.dueDate,
    maxMarks: Number(input.maxMarks) || 10,
    remarks: input.remarks.trim(),
    status: existing?.status ?? 'Assigned',
    submissionFileIds: existing?.submissionFileIds ?? [],
    submittedAt: existing?.submittedAt ?? null,
    marksObtained: existing?.marksObtained ?? null,
    teacherFeedback: existing?.teacherFeedback ?? '',
    rejectionReason: existing?.rejectionReason ?? '',
    privateTeacherNote: existing?.privateTeacherNote ?? '',
    reviewedAt: existing?.reviewedAt ?? null,
  };
  await putItem('homework', record);
  await logActivity(role, existing ? 'Updated Homework' : 'Assigned Homework', 'Homework', record.title);
  if (!existing) {
    await notify('student', 'New Daily Homework Assigned', `"${record.title}" (Max ${record.maxMarks} marks).`, 'Homework', 'homework');
  }
  return record;
}

export async function markHomeworkInProgress(role: UserRole, homeworkId: string): Promise<void> {
  const hw = await getByKey<HomeworkAssignment>('homework', homeworkId);
  if (!hw) throw new Error('Homework not found');
  if (hw.status === 'Assigned' || hw.status === 'Rejected') {
    await putItem('homework', { ...hw, status: 'In Progress' });
    await logActivity(role, 'Started Homework', 'Homework', hw.title);
  }
}

export async function submitHomework(
  role: UserRole,
  homeworkId: string,
  answerFiles: File[]
): Promise<HomeworkAssignment> {
  if (answerFiles.length === 0) {
    throw new Error('Please attach at least one answer sheet image or PDF.');
  }
  const hw = await getByKey<HomeworkAssignment>('homework', homeworkId);
  if (!hw) throw new Error('Homework not found');
  if (hw.status === 'Approved') {
    throw new Error('Approved homework cannot be overwritten.');
  }

  const fileIds: string[] = [];
  for (const f of answerFiles) {
    const saved = await saveUploadedFile(f, f.name, 'homework-submission', role);
    fileIds.push(saved.id);
  }

  const submittedAt = nowUtcIso();
  const isLate = hw.dueDate ? new Date(submittedAt) > new Date(hw.dueDate) : false;

  const updated: HomeworkAssignment = {
    ...hw,
    submissionFileIds: fileIds,
    submittedAt,
    status: isLate ? 'Late' : 'Submitted',
    rejectionReason: '',
  };
  await putItem('homework', updated);
  await logActivity(role, hw.status === 'Rejected' ? 'Resubmitted Homework' : 'Submitted Homework', 'Homework', `${hw.title} (${fileIds.length} file(s))`);
  await notify('teacher', 'Homework Submitted', `Student submitted "${hw.title}" (${isLate ? 'Late' : 'On Time'}).`, 'Homework', 'homework');
  return updated;
}

export async function reviewHomework(
  role: UserRole,
  homeworkId: string,
  decision: 'Under Review' | 'Approved' | 'Rejected',
  payload: {
    marksObtained: number | null;
    teacherFeedback: string;
    rejectionReason: string;
    privateTeacherNote: string;
  }
): Promise<HomeworkAssignment> {
  assertTeacher(role, 'approve, reject, or grade homework');
  const hw = await getByKey<HomeworkAssignment>('homework', homeworkId);
  if (!hw) throw new Error('Homework not found');
  if (decision === 'Rejected' && !payload.rejectionReason.trim()) {
    throw new Error('A rejected submission must include a teacher explanation.');
  }
  if (decision === 'Approved' && payload.marksObtained !== null) {
    if (payload.marksObtained < 0 || payload.marksObtained > hw.maxMarks) {
      throw new Error(`Marks must be between 0 and ${hw.maxMarks}.`);
    }
  }

  const updated: HomeworkAssignment = {
    ...hw,
    status: decision,
    marksObtained: decision === 'Rejected' ? null : payload.marksObtained,
    teacherFeedback: payload.teacherFeedback.trim(),
    rejectionReason: decision === 'Rejected' ? payload.rejectionReason.trim() : '',
    privateTeacherNote: payload.privateTeacherNote.trim(),
    reviewedAt: nowUtcIso(),
  };
  await putItem('homework', updated);
  await logActivity(role, `Homework ${decision}`, 'Homework', `${hw.title}${updated.marksObtained !== null ? ` (${updated.marksObtained}/${hw.maxMarks})` : ''}`);
  await notify(
    'student',
    `Homework ${decision}`,
    decision === 'Rejected'
      ? `"${hw.title}" needs resubmission: ${updated.rejectionReason}`
      : `"${hw.title}" was marked ${decision}${updated.marksObtained !== null ? ` (${updated.marksObtained}/${hw.maxMarks})` : ''}.`,
    'Homework',
    'homework'
  );
  return updated;
}

export async function deleteHomework(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete homework');
  await deleteItem('homework', id);
  await logActivity(role, 'Deleted Homework', 'Homework', `Deleted ID ${id}`);
}

// ==================== WEEKLY TESTS ====================

export async function getWeeklyTests(role: UserRole): Promise<WeeklyTest[]> {
  const list = await getAll<WeeklyTest>('weeklyTests');
  const sorted = list.sort((a, b) => b.weekNumber - a.weekNumber);
  if (role === 'student') {
    return sorted.map((t) => sanitizeForStudent(t, ['privateTeacherNote'])) as WeeklyTest[];
  }
  return sorted;
}

export async function saveWeeklyTest(
  role: UserRole,
  input: {
    id?: string;
    testName: string;
    weekNumber: number;
    subjectId: string;
    subjectIds?: string[];
    chapterIds: string[];
    totalMarks: number;
    durationMinutes: number;
    availableDate: string;
    dueDate: string;
    instructions: string;
    status: WeeklyTest['status'];
    questionFiles: File[];
  }
): Promise<WeeklyTest> {
  assertTeacher(role, 'create or update weekly tests');
  const existing = input.id ? await getByKey<WeeklyTest>('weeklyTests', input.id) : undefined;
  const qpIds = [...(existing?.questionPaperFileIds ?? [])];
  for (const f of input.questionFiles) {
    const saved = await saveUploadedFile(f, f.name, 'weekly-test', role);
    qpIds.push(saved.id);
  }
  const resolvedSubjectIds = Array.from(
    new Set((input.subjectIds && input.subjectIds.length > 0 ? input.subjectIds : [input.subjectId]).filter(Boolean))
  );
  const test: WeeklyTest = {
    id: input.id ?? uid('wt'),
    testName: input.testName.trim(),
    weekNumber: Number(input.weekNumber) || 1,
    subjectId: resolvedSubjectIds[0] ?? input.subjectId,
    subjectIds: resolvedSubjectIds,
    chapterIds: input.chapterIds,
    questionPaperFileIds: qpIds,
    totalMarks: Number(input.totalMarks) || 25,
    durationMinutes: Number(input.durationMinutes) || 45,
    availableDate: input.availableDate,
    dueDate: input.dueDate,
    instructions: input.instructions.trim(),
    status: input.status,
    submissionFileIds: existing?.submissionFileIds ?? [],
    submittedAt: existing?.submittedAt ?? null,
    marksObtained: existing?.marksObtained ?? null,
    teacherRemarks: existing?.teacherRemarks ?? '',
    privateTeacherNote: existing?.privateTeacherNote ?? '',
    evaluatedAt: existing?.evaluatedAt ?? null,
  };
  await putItem('weeklyTests', test);
  await logActivity(role, existing ? 'Updated Weekly Test' : 'Uploaded Weekly Test', 'Weekly Tests', `Week ${test.weekNumber}: ${test.testName}`);
  if (!existing) {
    await notify('student', 'New Weekly Test Uploaded', `Week ${test.weekNumber}: "${test.testName}" (${test.totalMarks} marks).`, 'Weekly Tests', 'weekly-tests');
  }
  return test;
}

export async function submitWeeklyTest(role: UserRole, testId: string, answerFiles: File[]): Promise<void> {
  if (answerFiles.length === 0) throw new Error('Please upload at least one answer sheet.');
  const test = await getByKey<WeeklyTest>('weeklyTests', testId);
  if (!test) throw new Error('Weekly test not found');
  const fileIds: string[] = [];
  for (const f of answerFiles) {
    const saved = await saveUploadedFile(f, f.name, 'weekly-test-submission', role);
    fileIds.push(saved.id);
  }
  await putItem('weeklyTests', {
    ...test,
    submissionFileIds: fileIds,
    submittedAt: nowUtcIso(),
    status: 'Submitted',
  });
  await logActivity(role, 'Submitted Weekly Test', 'Weekly Tests', `${test.testName} (${fileIds.length} file(s))`);
  await notify('teacher', 'Weekly Test Submitted', `Student submitted "${test.testName}" for evaluation.`, 'Weekly Tests', 'weekly-tests');
}

export async function evaluateWeeklyTest(
  role: UserRole,
  testId: string,
  marksObtained: number,
  teacherRemarks: string,
  privateTeacherNote: string
): Promise<void> {
  assertTeacher(role, 'evaluate weekly tests or enter marks');
  const test = await getByKey<WeeklyTest>('weeklyTests', testId);
  if (!test) throw new Error('Weekly test not found');
  if (marksObtained < 0 || marksObtained > test.totalMarks) {
    throw new Error(`Marks must be between 0 and ${test.totalMarks}.`);
  }
  await putItem('weeklyTests', {
    ...test,
    marksObtained,
    teacherRemarks: teacherRemarks.trim(),
    privateTeacherNote: privateTeacherNote.trim(),
    status: 'Evaluated',
    evaluatedAt: nowUtcIso(),
  });
  await logActivity(role, 'Evaluated Weekly Test', 'Weekly Tests', `${test.testName}: ${marksObtained}/${test.totalMarks}`);
  await notify('student', 'Weekly Test Marks Published', `"${test.testName}": ${marksObtained}/${test.totalMarks}.`, 'Weekly Tests', 'weekly-tests');
}

// ==================== MODEL PAPERS ====================

export async function getModelPapers(): Promise<ModelPaper[]> {
  const list = await getAll<ModelPaper>('modelPapers');
  return list.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function addModelPaper(
  role: UserRole,
  input: { examName: string; subjectId: string; title: string; description: string; files: File[] }
): Promise<ModelPaper> {
  const fileIds: string[] = [];
  for (const f of input.files) {
    const saved = await saveUploadedFile(f, f.name, 'model-paper', role);
    fileIds.push(saved.id);
  }
  const item: ModelPaper = {
    id: uid('mp'),
    examName: input.examName.trim(),
    subjectId: input.subjectId,
    title: input.title.trim(),
    description: input.description.trim(),
    fileIds,
    uploadedBy: role,
    uploadedAt: nowUtcIso(),
  };
  await putItem('modelPapers', item);
  await logActivity(role, 'Uploaded Model Paper', 'Model Papers', `${item.examName} - ${item.title}`);
  if (role === 'student') {
    await notify('teacher', 'School Model Paper Uploaded', `Student uploaded ${item.examName} model paper: "${item.title}".`, 'Model Papers', 'model-papers');
  }
  return item;
}

export async function deleteModelPaper(role: UserRole, id: string): Promise<void> {
  const item = await getByKey<ModelPaper>('modelPapers', id);
  if (!item) return;
  if (role !== 'teacher' && item.uploadedBy !== 'student') {
    throw new PermissionError('Students cannot delete teacher-uploaded model papers.');
  }
  await deleteItem('modelPapers', id);
  await logActivity(role, 'Deleted Model Paper', 'Model Papers', item.title);
}

// ==================== MOCK TESTS ====================

export async function getMockTests(role: UserRole): Promise<MockTest[]> {
  const list = await getAll<MockTest>('mockTests');
  const sorted = list.sort((a, b) => b.startDate.localeCompare(a.startDate));
  if (role === 'student') {
    return sorted.map((m) => sanitizeForStudent(m, ['privateTeacherNote'])) as MockTest[];
  }
  return sorted;
}

export async function saveMockTest(
  role: UserRole,
  input: {
    id?: string;
    examName: string;
    subjectId: string;
    chapterIds: string[];
    mode: MockTest['mode'];
    startDate: string;
    endDate: string;
    durationMinutes: number;
    maxMarks: number;
    instructions: string;
    status: MockTest['status'];
    questionFiles: File[];
  }
): Promise<MockTest> {
  assertTeacher(role, 'create or edit mock tests');
  const existing = input.id ? await getByKey<MockTest>('mockTests', input.id) : undefined;
  const qpIds = [...(existing?.questionPaperFileIds ?? [])];
  for (const f of input.questionFiles) {
    const saved = await saveUploadedFile(f, f.name, 'mock-test', role);
    qpIds.push(saved.id);
  }
  const item: MockTest = {
    id: input.id ?? uid('mt'),
    examName: input.examName.trim(),
    subjectId: input.subjectId,
    chapterIds: input.chapterIds,
    mode: input.mode,
    startDate: input.startDate,
    endDate: input.endDate,
    durationMinutes: Number(input.durationMinutes) || 60,
    maxMarks: Number(input.maxMarks) || 40,
    instructions: input.instructions.trim(),
    questionPaperFileIds: qpIds,
    status: input.status,
    submissionFileIds: existing?.submissionFileIds ?? [],
    submittedAt: existing?.submittedAt ?? null,
    marksObtained: existing?.marksObtained ?? null,
    teacherRemarks: existing?.teacherRemarks ?? '',
    privateTeacherNote: existing?.privateTeacherNote ?? '',
    evaluatedAt: existing?.evaluatedAt ?? null,
  };
  await putItem('mockTests', item);
  await logActivity(role, 'Saved Mock Test', 'Mock Tests', `${item.examName} (${item.mode})`);
  if (!existing) {
    await notify('student', 'New Mock Test Scheduled', `${item.examName} (${item.mode}) — ${item.maxMarks} marks.`, 'Mock Tests', 'mock-tests');
  }
  return item;
}

export async function submitMockTest(role: UserRole, testId: string, answerFiles: File[]): Promise<void> {
  if (answerFiles.length === 0) throw new Error('Please upload at least one answer sheet.');
  const test = await getByKey<MockTest>('mockTests', testId);
  if (!test) throw new Error('Mock test not found');
  const fileIds: string[] = [];
  for (const f of answerFiles) {
    const saved = await saveUploadedFile(f, f.name, 'mock-test-submission', role);
    fileIds.push(saved.id);
  }
  await putItem('mockTests', {
    ...test,
    submissionFileIds: fileIds,
    submittedAt: nowUtcIso(),
    status: 'Submitted',
  });
  await logActivity(role, 'Submitted Mock Test', 'Mock Tests', test.examName);
  await notify('teacher', 'Mock Test Submitted', `Student submitted mock test "${test.examName}".`, 'Mock Tests', 'mock-tests');
}

export async function evaluateMockTest(
  role: UserRole,
  testId: string,
  marksObtained: number,
  teacherRemarks: string,
  privateTeacherNote: string
): Promise<void> {
  assertTeacher(role, 'evaluate mock tests');
  const test = await getByKey<MockTest>('mockTests', testId);
  if (!test) throw new Error('Mock test not found');
  if (marksObtained < 0 || marksObtained > test.maxMarks) {
    throw new Error(`Marks must be between 0 and ${test.maxMarks}.`);
  }
  await putItem('mockTests', {
    ...test,
    marksObtained,
    teacherRemarks: teacherRemarks.trim(),
    privateTeacherNote: privateTeacherNote.trim(),
    status: 'Evaluated',
    evaluatedAt: nowUtcIso(),
  });
  await logActivity(role, 'Evaluated Mock Test', 'Mock Tests', `${test.examName}: ${marksObtained}/${test.maxMarks}`);
  await notify('student', 'Mock Test Evaluated', `"${test.examName}": ${marksObtained}/${test.maxMarks}.`, 'Mock Tests', 'mock-tests');
}

// ==================== CLASS SUMMARIES ====================

export async function getClassSummaries(): Promise<ClassSummary[]> {
  const list = await getAll<ClassSummary>('classSummaries');
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveClassSummary(
  role: UserRole,
  input: Omit<ClassSummary, 'id' | 'createdAt' | 'fileIds'> & { id?: string; files: File[] }
): Promise<ClassSummary> {
  assertTeacher(role, 'upload class summaries');
  const existing = input.id ? await getByKey<ClassSummary>('classSummaries', input.id) : undefined;
  const fileIds = [...(existing?.fileIds ?? [])];
  for (const f of input.files) {
    const saved = await saveUploadedFile(f, f.name, 'class-summary', role);
    fileIds.push(saved.id);
  }
  const item: ClassSummary = {
    id: input.id ?? uid('cs'),
    date: input.date,
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    meetingSummary: input.meetingSummary.trim(),
    topicsDiscussed: input.topicsDiscussed.trim(),
    importantQuestions: input.importantQuestions.trim(),
    homeworkDiscussed: input.homeworkDiscussed.trim(),
    conceptsToRevisit: input.conceptsToRevisit.trim(),
    teacherRemarks: input.teacherRemarks.trim(),
    fileIds,
    createdAt: existing?.createdAt ?? nowUtcIso(),
  };
  await putItem('classSummaries', item);
  await logActivity(role, 'Uploaded Class Summary', 'Class Summary', `${item.date}: ${item.title}`);
  await notify('student', 'Class Summary Uploaded', `Summary available for "${item.title}".`, 'Class Summary', 'class-summaries');
  return item;
}

// ==================== REWARD POINTS & DAILY QUIZ ELIGIBILITY ====================

export async function getRewards(role: UserRole): Promise<DailyReward[]> {
  const list = await getAll<DailyReward>('rewards');
  const sorted = list.sort((a, b) => b.date.localeCompare(a.date));
  if (role === 'student') {
    return sorted.map((r) => sanitizeForStudent(r, ['privateRemarks'])) as DailyReward[];
  }
  return sorted;
}

export async function saveDailyReward(
  role: UserRole,
  input: {
    id?: string;
    date: string;
    subjectId: string;
    homeworkPoints: number;
    disciplinePoints: number;
    participationPoints: number;
    reasons: { homework: string; discipline: string; participation: string };
    privateRemarks: string;
  }
): Promise<DailyReward> {
  assertTeacher(role, 'award or modify reward points');
  const hw = Math.max(0, Math.min(2, Math.round(input.homeworkPoints)));
  const disc = Math.max(0, Math.min(2, Math.round(input.disciplinePoints)));
  const part = Math.max(0, Math.min(1, Math.round(input.participationPoints)));
  const totalPoints = hw + disc + part;
  const quizEligible = totalPoints >= 4; // STRICT RULE: >= 4 out of 5

  const existing = input.id
    ? await getByKey<DailyReward>('rewards', input.id)
    : (await getAll<DailyReward>('rewards')).find((r) => r.date === input.date);

  const now = nowUtcIso();
  const record: DailyReward = {
    id: existing?.id ?? uid('rew'),
    date: input.date,
    subjectId: input.subjectId,
    homeworkPoints: hw,
    disciplinePoints: disc,
    participationPoints: part,
    totalPoints,
    quizEligible,
    reasons: {
      homework: input.reasons.homework.trim(),
      discipline: input.reasons.discipline.trim(),
      participation: input.reasons.participation.trim(),
    },
    privateRemarks: input.privateRemarks.trim(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('rewards', record);
  await logActivity(
    role,
    existing ? 'Updated Reward Points' : 'Awarded Reward Points',
    'Rewards',
    `${record.date}: ${totalPoints}/5 (${quizEligible ? 'Quiz Unlocked' : 'Quiz Locked'})`
  );
  await notify(
    'student',
    `Daily Reward Points: ${totalPoints}/5`,
    quizEligible
      ? `You scored ${totalPoints}/5 on ${record.date} and unlocked the Daily Quiz!`
      : `You scored ${totalPoints}/5 on ${record.date}. At least 4/5 is required to unlock the Daily Quiz.`,
    'Rewards',
    'rewards'
  );
  return record;
}

// ==================== DAILY QUIZ CENTRE ====================

export interface QuizWithEligibility extends DailyQuiz {
  rewardForDate: DailyReward | null;
  isUnlockedForStudent: boolean;
}

export async function getQuizzes(role: UserRole): Promise<QuizWithEligibility[]> {
  const [quizzes, rewards] = await Promise.all([
    getAll<DailyQuiz>('quizzes'),
    getRewards(role),
  ]);
  const sorted = quizzes.sort((a, b) => b.date.localeCompare(a.date));
  return sorted.map((q) => {
    const rewardForDate = rewards.find((r) => r.date === q.date) ?? null;
    const isUnlockedForStudent = Boolean(
      q.available &&
        q.assignedToStudent &&
        rewardForDate &&
        rewardForDate.totalPoints >= 4 &&
        rewardForDate.quizEligible
    );
    return {
      ...q,
      rewardForDate,
      isUnlockedForStudent,
    };
  });
}

export async function saveDailyQuiz(
  role: UserRole,
  input: Omit<DailyQuiz, 'id' | 'createdAt'> & { id?: string }
): Promise<DailyQuiz> {
  assertTeacher(role, 'create or assign daily quizzes');
  const existing = input.id ? await getByKey<DailyQuiz>('quizzes', input.id) : undefined;
  const quiz: DailyQuiz = {
    id: input.id ?? uid('qz'),
    date: input.date,
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    externalUrl: input.externalUrl.trim(),
    available: input.available,
    assignedToStudent: input.assignedToStudent,
    completionStatus: input.completionStatus,
    marksObtained: input.marksObtained,
    maxMarks: Number(input.maxMarks) || 10,
    teacherRemarks: input.teacherRemarks.trim(),
    privateTeacherRemarks: input.privateTeacherRemarks !== undefined ? input.privateTeacherRemarks.trim() : existing?.privateTeacherRemarks,
    questions: input.questions ?? existing?.questions,
    attempt: input.attempt !== undefined ? input.attempt : existing?.attempt,
    createdAt: existing?.createdAt ?? nowUtcIso(),
  };
  await putItem('quizzes', quiz);
  await logActivity(role, existing ? 'Updated Quiz' : 'Assigned Quiz', 'Quiz Centre', `${quiz.date}: ${quiz.title}`);
  if (quiz.assignedToStudent && quiz.available) {
    await notify('student', 'Daily Quiz Assigned', `"${quiz.title}" for ${quiz.date} (requires 4/5 reward points).`, 'Quiz Centre', 'quizzes');
  }
  return quiz;
}

export async function launchStudentQuiz(role: UserRole, quizId: string): Promise<string> {
  const quizzes = await getQuizzes(role);
  const target = quizzes.find((q) => q.id === quizId);
  if (!target) throw new Error('Quiz not found.');

  if (role === 'student' && !target.isUnlockedForStudent) {
    throw new PermissionError(
      'Quiz locked: Student must be assigned the quiz AND have at least 4 out of 5 reward points for that date.'
    );
  }

  if (target.completionStatus === 'Available') {
    await putItem('quizzes', {
      id: target.id,
      date: target.date,
      subjectId: target.subjectId,
      chapterId: target.chapterId,
      title: target.title,
      instructions: target.instructions,
      externalUrl: target.externalUrl,
      available: target.available,
      assignedToStudent: target.assignedToStudent,
      completionStatus: 'Opened',
      marksObtained: target.marksObtained,
      maxMarks: target.maxMarks,
      teacherRemarks: target.teacherRemarks,
      questions: target.questions,
      attempt: target.attempt,
      createdAt: target.createdAt,
    } as DailyQuiz);
  }
  await logActivity(role, 'Opened Daily Quiz', 'Quiz Centre', target.title);
  return target.externalUrl;
}

export async function submitBuiltInQuizAttempt(
  role: UserRole,
  quizId: string,
  attempt: NonNullable<DailyQuiz['attempt']>
): Promise<DailyQuiz> {
  const quizzes = await getQuizzes(role);
  const target = quizzes.find((q) => q.id === quizId);
  if (!target) throw new Error('Quiz not found.');
  if (role === 'student' && !target.isUnlockedForStudent) {
    throw new PermissionError('Quiz locked: Requires at least 4/5 daily reward points for that date.');
  }
  if (target.attempt || target.completionStatus === 'Completed') {
    throw new Error('This quiz has already been attempted and locked (single attempt only).');
  }
  const qs = target.questions ?? [];
  if (qs.length === 0) {
    throw new Error('This quiz does not contain built-in questions.');
  }

  let correctCount = 0;
  for (let i = 0; i < qs.length; i++) {
    if (attempt.answers[i] === qs[i].correctIndex) correctCount++;
  }
  const maxMarks = target.maxMarks || qs.length;
  const score = Math.round(((correctCount / qs.length) * maxMarks) * 10) / 10;

  const updated: DailyQuiz = {
    id: target.id,
    date: target.date,
    subjectId: target.subjectId,
    chapterId: target.chapterId,
    title: target.title,
    instructions: target.instructions,
    externalUrl: target.externalUrl,
    available: target.available,
    assignedToStudent: target.assignedToStudent,
    completionStatus: 'Completed',
    marksObtained: score,
    maxMarks,
    teacherRemarks: target.teacherRemarks,
    questions: qs,
    attempt,
    createdAt: target.createdAt,
  };
  await putItem('quizzes', updated);
  await logActivity(role, 'Completed Built-In Quiz', 'Quiz Centre', `${target.title} — ${score}/${maxMarks} in ${attempt.totalTimeSeconds}s`);
  if (role === 'student') {
    const mins = Math.floor(attempt.totalTimeSeconds / 60);
    const secs = attempt.totalTimeSeconds % 60;
    await notify(
      'teacher',
      'Daily Quiz Completed',
      `Rudra completed "${target.title}": ${score}/${maxMarks} in ${mins}m ${secs}s.`,
      'Quiz Centre',
      'quizzes'
    );
  }
  return updated;
}

// ==================== GOOGLE MEET SESSIONS ====================

export async function getMeetings(): Promise<GoogleMeetSession[]> {
  const list = await getAll<GoogleMeetSession>('meetings');
  return list.sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`));
}

export async function saveMeeting(
  role: UserRole,
  input: Omit<GoogleMeetSession, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<GoogleMeetSession> {
  assertTeacher(role, 'manage Google Meet classes');
  const existing = input.id ? await getByKey<GoogleMeetSession>('meetings', input.id) : undefined;
  const now = nowUtcIso();
  const item: GoogleMeetSession = {
    id: input.id ?? uid('meet'),
    title: input.title.trim(),
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    meetUrl: input.meetUrl.trim(),
    subjectId: input.subjectId,
    instructions: input.instructions.trim(),
    status: input.status,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('meetings', item);
  await logActivity(role, existing ? 'Updated Google Meet' : 'Scheduled Google Meet', 'Live Classes', `${item.date} ${item.startTime}: ${item.title}`);
  await notify('student', `Google Meet ${item.status}`, `"${item.title}" on ${item.date} at ${item.startTime} (Dubai).`, 'Live Classes', 'live-classes');
  return item;
}

// ==================== CHAT & DOUBTS ====================

export async function getMessages(): Promise<ChatMessage[]> {
  const list = await getAll<ChatMessage>('messages');
  return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function sendChatMessage(
  role: UserRole,
  text: string,
  topicTag: string,
  attachments: File[]
): Promise<ChatMessage> {
  if (!text.trim() && attachments.length === 0) {
    throw new Error('Cannot send an empty message.');
  }
  const fileIds: string[] = [];
  for (const f of attachments) {
    const saved = await saveUploadedFile(f, f.name, 'chat-attachment', role);
    fileIds.push(saved.id);
  }
  const msg: ChatMessage = {
    id: uid('msg'),
    senderRole: role,
    text: text.trim(),
    attachmentFileIds: fileIds,
    topicTag: topicTag.trim() || 'General',
    createdAt: nowUtcIso(),
    readByTeacher: role === 'teacher',
    readByStudent: role === 'student',
  };
  await putItem('messages', msg);
  await logActivity(role, 'Sent Message', 'Chat', msg.topicTag);
  await notify(
    role === 'teacher' ? 'student' : 'teacher',
    'New Message',
    `${role === 'teacher' ? 'Teacher' : 'Student'}: ${msg.text.slice(0, 70) || 'Attachment sent'}`,
    'Chat',
    'chat'
  );
  return msg;
}

export async function markMessagesRead(role: UserRole): Promise<void> {
  const msgs = await getAll<ChatMessage>('messages');
  for (const m of msgs) {
    if (role === 'teacher' && !m.readByTeacher) {
      await putItem('messages', { ...m, readByTeacher: true });
    } else if (role === 'student' && !m.readByStudent) {
      await putItem('messages', { ...m, readByStudent: true });
    }
  }
}

// ==================== PRESENTATION LIBRARY ====================

export async function getPresentations(role: UserRole): Promise<TeachingPresentation[]> {
  const list = await getAll<TeachingPresentation>('presentations');
  // STRICT: Never expose private teacher-only presentations to student
  const filtered = role === 'teacher' ? list : list.filter((p) => !p.isPrivateTeacherOnly);
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function savePresentation(
  role: UserRole,
  input: {
    subjectId: string;
    chapterId: string;
    title: string;
    description: string;
    format: TeachingPresentation['format'];
    file: File;
    isPrivateTeacherOnly: boolean;
  }
): Promise<TeachingPresentation> {
  assertTeacher(role, 'upload teaching presentations');
  const savedFile = await saveUploadedFile(input.file, input.file.name, 'presentation', role);
  const pres: TeachingPresentation = {
    id: uid('pres'),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    title: input.title.trim(),
    description: input.description.trim(),
    format: input.format,
    fileId: savedFile.id,
    isPrivateTeacherOnly: input.isPrivateTeacherOnly,
    createdAt: nowUtcIso(),
  };
  await putItem('presentations', pres);
  await logActivity(role, 'Uploaded Presentation', 'Presentations', `${pres.title} (${pres.isPrivateTeacherOnly ? 'Private' : 'Published'})`);
  if (!pres.isPrivateTeacherOnly) {
    await notify('student', 'New Teaching Presentation', `"${pres.title}" is now available.`, 'Presentations', 'presentations');
  }
  return pres;
}

export async function togglePresentationPrivacy(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'change presentation visibility');
  const pres = await getByKey<TeachingPresentation>('presentations', id);
  if (!pres) return;
  await putItem('presentations', { ...pres, isPrivateTeacherOnly: !pres.isPrivateTeacherOnly });
  await logActivity(role, 'Changed Presentation Visibility', 'Presentations', `${pres.title} -> ${!pres.isPrivateTeacherOnly ? 'Private' : 'Published'}`);
}

export async function deletePresentation(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete presentations');
  const pres = await getByKey<TeachingPresentation>('presentations', id);
  if (pres) {
    await deleteItem('presentations', id);
    await deleteItem('files', pres.fileId);
    await logActivity(role, 'Deleted Presentation', 'Presentations', pres.title);
  }
}

// ==================== TIMETABLE ====================

export async function getTimetable(): Promise<TimetableSlot[]> {
  const list = await getAll<TimetableSlot>('timetable');
  return list.sort((a, b) => (a.dayOfWeek !== b.dayOfWeek ? a.dayOfWeek - b.dayOfWeek : a.startTime.localeCompare(b.startTime)));
}

export async function saveTimetableSlot(
  role: UserRole,
  input: Omit<TimetableSlot, 'id'> & { id?: string }
): Promise<TimetableSlot> {
  assertTeacher(role, 'create or edit timetable');
  const slot: TimetableSlot = {
    id: input.id ?? uid('tt'),
    dayOfWeek: Number(input.dayOfWeek),
    startTime: input.startTime,
    endTime: input.endTime,
    subjectId: input.subjectId,
    durationMinutes: Number(input.durationMinutes) || 60,
    remarks: input.remarks.trim(),
    cancelled: input.cancelled,
    cancelReason: input.cancelled ? input.cancelReason.trim() : '',
  };
  await putItem('timetable', slot);
  await logActivity(role, input.id ? 'Updated Timetable Slot' : 'Added Timetable Slot', 'Timetable', `Day ${slot.dayOfWeek} ${slot.startTime}-${slot.endTime}`);
  await notify('student', 'Timetable Updated', `Schedule updated for ${slot.startTime}–${slot.endTime}${slot.cancelled ? ' (Cancelled)' : ''}.`, 'Timetable', 'timetable');
  return slot;
}

export async function deleteTimetableSlot(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete timetable slot');
  await deleteItem('timetable', id);
  await logActivity(role, 'Removed Timetable Slot', 'Timetable', `Slot ${id}`);
  await notify('student', 'Timetable Updated', 'A scheduled class slot was removed by teacher.', 'Timetable', 'timetable');
}

// ==================== CUSTOM ASSESSMENTS & UNIFIED PERFORMANCE ====================

export async function getCustomAssessments(): Promise<CustomAssessment[]> {
  const list = await getAll<CustomAssessment>('customAssessments');
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveCustomAssessment(
  role: UserRole,
  input: Omit<CustomAssessment, 'id'> & { id?: string }
): Promise<CustomAssessment> {
  assertTeacher(role, 'enter or modify official assessment marks');
  const item: CustomAssessment = {
    id: input.id ?? uid('ca'),
    title: input.title.trim(),
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    date: input.date,
    assessmentType: input.assessmentType.trim(),
    maxMarks: Number(input.maxMarks),
    marksObtained: Number(input.marksObtained),
    teacherFeedback: input.teacherFeedback.trim(),
    questionFileIds: input.questionFileIds,
    answerFileIds: input.answerFileIds,
    evaluationStatus: input.evaluationStatus,
  };
  await putItem('customAssessments', item);
  await logActivity(role, 'Recorded Assessment Marks', 'Performance', `${item.title}: ${item.marksObtained}/${item.maxMarks}`);
  await notify('student', 'Assessment Marks Published', `${item.title}: ${item.marksObtained}/${item.maxMarks}.`, 'Performance', 'performance');
  return item;
}

export async function getUnifiedMarks(role: UserRole): Promise<UnifiedMarkEntry[]> {
  const [hws, wts, mts, qzs, cas, chapters] = await Promise.all([
    getHomeworkList(role),
    getWeeklyTests(role),
    getMockTests(role),
    getQuizzes(role),
    getCustomAssessments(),
    getChapters(),
  ]);

  const chapterMap = new Map(chapters.map((c) => [c.id, `Ch ${c.number}: ${c.name}`]));
  const entries: UnifiedMarkEntry[] = [];

  for (const h of hws) {
    if (typeof h.marksObtained === 'number' && h.maxMarks > 0) {
      entries.push({
        id: h.id,
        sourceType: 'Homework',
        title: h.title,
        subjectId: h.subjectId,
        chapterLabel: chapterMap.get(h.chapterId) ?? 'General',
        date: h.reviewedAt?.slice(0, 10) ?? h.assignedDate,
        maxMarks: h.maxMarks,
        marksObtained: h.marksObtained,
        percentage: Math.round((h.marksObtained / h.maxMarks) * 1000) / 10,
        teacherFeedback: h.teacherFeedback,
        questionFileIds: h.attachmentFileIds,
        answerFileIds: h.submissionFileIds,
        evaluationStatus: h.status,
      });
    }
  }

  for (const w of wts) {
    if (typeof w.marksObtained === 'number' && w.totalMarks > 0) {
      entries.push({
        id: w.id,
        sourceType: 'Weekly Test',
        title: w.testName,
        subjectId: w.subjectId,
        chapterLabel: w.chapterIds.map((id) => chapterMap.get(id) ?? '').filter(Boolean).join(', ') || 'Weekly Syllabus',
        date: w.evaluatedAt?.slice(0, 10) ?? w.dueDate,
        maxMarks: w.totalMarks,
        marksObtained: w.marksObtained,
        percentage: Math.round((w.marksObtained / w.totalMarks) * 1000) / 10,
        teacherFeedback: w.teacherRemarks,
        questionFileIds: w.questionPaperFileIds,
        answerFileIds: w.submissionFileIds,
        evaluationStatus: w.status,
      });
    }
  }

  for (const m of mts) {
    if (m.marksObtained !== null && m.maxMarks > 0) {
      entries.push({
        id: m.id,
        sourceType: 'Mock Test',
        title: `${m.examName} Mock`,
        subjectId: m.subjectId,
        chapterLabel: m.chapterIds.map((id) => chapterMap.get(id) ?? '').filter(Boolean).join(', ') || m.examName,
        date: m.evaluatedAt?.slice(0, 10) ?? m.endDate,
        maxMarks: m.maxMarks,
        marksObtained: m.marksObtained,
        percentage: Math.round((m.marksObtained / m.maxMarks) * 1000) / 10,
        teacherFeedback: m.teacherRemarks,
        questionFileIds: m.questionPaperFileIds,
        answerFileIds: m.submissionFileIds,
        evaluationStatus: m.status,
      });
    }
  }

  for (const q of qzs) {
    if (q.marksObtained !== null && q.maxMarks > 0) {
      entries.push({
        id: q.id,
        sourceType: 'Quiz',
        title: q.title,
        subjectId: q.subjectId,
        chapterLabel: chapterMap.get(q.chapterId) ?? 'Daily Quiz',
        date: q.date,
        maxMarks: q.maxMarks,
        marksObtained: q.marksObtained,
        percentage: Math.round((q.marksObtained / q.maxMarks) * 1000) / 10,
        teacherFeedback: q.teacherRemarks,
        questionFileIds: [],
        answerFileIds: [],
        evaluationStatus: q.completionStatus,
      });
    }
  }

  for (const ca of cas) {
    entries.push({
      id: ca.id,
      sourceType: 'Custom Assessment',
      title: ca.title,
      subjectId: ca.subjectId,
      chapterLabel: chapterMap.get(ca.chapterId) ?? ca.assessmentType,
      date: ca.date,
      maxMarks: ca.maxMarks,
      marksObtained: ca.marksObtained,
      percentage: ca.maxMarks > 0 ? Math.round((ca.marksObtained / ca.maxMarks) * 1000) / 10 : 0,
      teacherFeedback: ca.teacherFeedback,
      questionFileIds: ca.questionFileIds,
      answerFileIds: ca.answerFileIds,
      evaluationStatus: ca.evaluationStatus,
    });
  }

  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

// ==================== DAILY PROGRESS ====================

export async function getDailyProgress(role: UserRole): Promise<DailyProgressRecord[]> {
  const list = await getAll<DailyProgressRecord>('dailyProgress');
  const sorted = list.sort((a, b) => b.date.localeCompare(a.date));
  if (role === 'student') {
    return sorted.map((p) => sanitizeForStudent(p, ['privateTeacherRemarks'])) as DailyProgressRecord[];
  }
  return sorted;
}

export async function saveDailyProgress(
  role: UserRole,
  input: Omit<DailyProgressRecord, 'id' | 'createdAt'> & { id?: string }
): Promise<DailyProgressRecord> {
  assertTeacher(role, 'record or edit daily class progress and discipline');
  const existing = input.id ? await getByKey<DailyProgressRecord>('dailyProgress', input.id) : undefined;
  const item: DailyProgressRecord = {
    id: input.id ?? uid('dp'),
    date: input.date,
    durationMinutes: Number(input.durationMinutes) || 60,
    subjectId: input.subjectId,
    chaptersCovered: input.chaptersCovered.trim(),
    topicsCompleted: input.topicsCompleted.trim(),
    homeworkAssigned: input.homeworkAssigned.trim(),
    homeworkCompletion: input.homeworkCompletion,
    attentiveness: Number(input.attentiveness),
    discipline: Number(input.discipline),
    behaviour: Number(input.behaviour),
    participation: Number(input.participation),
    understanding: Number(input.understanding),
    areasToImprove: input.areasToImprove.trim(),
    teacherRemarks: input.teacherRemarks.trim(),
    privateTeacherRemarks: input.privateTeacherRemarks?.trim() ?? '',
    createdAt: existing?.createdAt ?? nowUtcIso(),
  };
  await putItem('dailyProgress', item);
  await logActivity(role, 'Logged Daily Progress', 'Progress', `${item.date} (${item.durationMinutes} mins)`);
  await notify('student', 'Daily Class Progress Updated', `Progress logged for ${item.date}: ${item.chaptersCovered}.`, 'Progress', 'progress');
  return item;
}

// ==================== NOTIFICATIONS ====================

export async function getNotifications(role: UserRole): Promise<AppNotification[]> {
  const list = await getAll<AppNotification>('notifications');
  return list
    .filter((n) => n.targetRole === role && n.id !== 'bday-public-config')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function markNotificationRead(role: UserRole, id: string): Promise<void> {
  const item = await getByKey<AppNotification>('notifications', id);
  if (!item || item.targetRole !== role) return;
  await putItem('notifications', { ...item, read: true });
}

export async function markAllNotificationsRead(role: UserRole): Promise<void> {
  const list = await getNotifications(role);
  for (const n of list) {
    if (!n.read) {
      await putItem('notifications', { ...n, read: true });
    }
  }
}

// ==================== ACTIVITY LOGS (TEACHER ONLY, APPEND-ONLY) ====================

export async function getActivityLogs(role: UserRole): Promise<ActivityLog[]> {
  assertTeacher(role, 'view full system activity logs');
  const list = await getAll<ActivityLog>('activityLogs');
  return list.sort((a, b) => b.timestampUtc.localeCompare(a.timestampUtc));
}

// ==================== PRIVATE FEE MANAGEMENT (TEACHER ONLY) ====================

export async function getFeeRecords(role: UserRole): Promise<FeeRecord[]> {
  assertTeacher(role, 'view private tuition fee records');
  const list = await getAll<FeeRecord>('fees');
  return list.sort((a, b) => b.dueDate.localeCompare(a.dueDate));
}

export async function saveFeeRecord(
  role: UserRole,
  input: Omit<FeeRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { id?: string }
): Promise<FeeRecord> {
  assertTeacher(role, 'manage tuition fee records');
  const existing = input.id ? await getByKey<FeeRecord>('fees', input.id) : undefined;
  const due = Number(input.amountDue) || 0;
  const paid = Number(input.amountPaid) || 0;
  let status: FeeRecord['status'] = 'Pending';
  if (paid >= due && due > 0) status = 'Paid';
  else if (paid > 0 && paid < due) status = 'Partially Paid';
  else if (input.dueDate && new Date(input.dueDate) < new Date() && paid < due) status = 'Overdue';

  const now = nowUtcIso();
  const record: FeeRecord = {
    id: input.id ?? uid('fee'),
    monthLabel: input.monthLabel.trim(),
    dueDate: input.dueDate,
    amountDue: due,
    amountPaid: paid,
    paymentDate: input.paymentDate || null,
    paymentMethod: input.paymentMethod.trim(),
    transactionRef: input.transactionRef.trim(),
    status,
    remarks: input.remarks.trim(),
    currency: input.currency || 'INR',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('fees', record);
  await logActivity(role, existing ? 'Updated Fee Record' : 'Recorded Fee Invoice', 'Fees', `${record.monthLabel}: ${record.status}`);
  return record;
}

export async function deleteFeeRecord(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete fee records');
  await deleteItem('fees', id);
  await logActivity(role, 'Deleted Fee Record', 'Fees', `Deleted ID ${id}`);
}

// ==================== ENRICHMENT / BONUS LECTURES ====================

export async function getEnrichmentLectures(): Promise<EnrichmentLecture[]> {
  const list = await getAll<EnrichmentLecture>('enrichmentLectures');
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveEnrichmentLecture(
  role: UserRole,
  input: Omit<EnrichmentLecture, 'id' | 'createdAt' | 'updatedAt' | 'fileIds'> & {
    id?: string;
    newFiles: File[];
    existingFileIds?: string[];
  }
): Promise<EnrichmentLecture> {
  assertTeacher(role, 'create or edit extra enrichment lectures');
  const existing = input.id ? await getByKey<EnrichmentLecture>('enrichmentLectures', input.id) : undefined;
  const fileIds = [...(input.existingFileIds ?? existing?.fileIds ?? [])];
  for (const f of input.newFiles) {
    const saved = await saveUploadedFile(f, f.name, 'enrichment', role);
    fileIds.push(saved.id);
  }
  const now = nowUtcIso();
  const lecture: EnrichmentLecture = {
    id: input.id ?? uid('enr'),
    date: input.date,
    title: input.title.trim(),
    category: input.category,
    durationMinutes: Number(input.durationMinutes) || 45,
    summary: input.summary.trim(),
    keyTakeaways: input.keyTakeaways.trim(),
    funActivity: input.funActivity.trim(),
    resourceLinks: input.resourceLinks.trim(),
    fileIds,
    teacherRemarks: input.teacherRemarks.trim(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await putItem('enrichmentLectures', lecture);
  await logActivity(role, existing ? 'Updated Enrichment Lecture' : 'Posted Enrichment Lecture', 'Enrichment', `${lecture.category}: ${lecture.title}`);
  if (!existing) {
    await notify('student', 'New Bonus Knowledge Session!', `Teacher added "${lecture.title}" (${lecture.category}).`, 'Enrichment', 'enrichment');
  }
  return lecture;
}

export async function deleteEnrichmentLecture(role: UserRole, id: string): Promise<void> {
  assertTeacher(role, 'delete enrichment lectures');
  await deleteItem('enrichmentLectures', id);
  await logActivity(role, 'Deleted Enrichment Lecture', 'Enrichment', `Deleted ID ${id}`);
}

// ==================== TEACHER-ONLY STUDENT PROFILE VAULT & BIRTHDAY ====================

export async function getStudentProfiles(role: UserRole): Promise<StudentPrivateProfile[]> {
  assertTeacher(role, 'access private student profile and personal details');
  return getAll<StudentPrivateProfile>('studentProfiles');
}

export async function saveStudentProfile(
  role: UserRole,
  profile: Omit<StudentPrivateProfile, 'updatedAt'>
): Promise<StudentPrivateProfile> {
  assertTeacher(role, 'update private student profile details');
  const record: StudentPrivateProfile = {
    ...profile,
    fullName: profile.fullName.trim(),
    nickname: profile.nickname.trim(),
    grade: profile.grade.trim(),
    schoolName: profile.schoolName.trim(),
    cityCountry: profile.cityCountry.trim(),
    birthdayWishMessage: profile.birthdayWishMessage.trim(),
    updatedAt: nowUtcIso(),
  };
  await putItem('studentProfiles', record);
  await putItem('notifications', {
    id: 'bday-public-config',
    targetRole: 'student',
    category: 'System',
    title: 'Birthday Celebration Config',
    message: JSON.stringify({
      dateOfBirth: record.dateOfBirth,
      nickname: record.nickname || record.fullName.split(' ')[0] || 'Student',
      birthdayWishMessage: record.birthdayWishMessage,
      previewBirthdayCelebration: Boolean(record.previewBirthdayCelebration),
    }),
    read: true,
    createdAt: record.updatedAt,
  });
  await logActivity(role, 'Updated Student Profile Vault', 'Student Profile', `${record.fullName} (DOB: ${record.dateOfBirth})`);
  return record;
}

export interface BirthdayStatus {
  isBirthdayToday: boolean;
  isPreviewActive: boolean;
  studentName: string;
  turningAge: number | null;
  daysUntilBirthday: number | null;
  wishMessage: string;
  dateOfBirth: string | null;
}

/**
 * Returns ONLY celebration display flags to students (never guardian contacts, private notes, or phone numbers).
 */
export async function getBirthdayStatus(role: UserRole): Promise<BirthdayStatus> {
  const profiles = await getAll<StudentPrivateProfile>('studentProfiles');
  let p: Partial<StudentPrivateProfile> | undefined = profiles[0];
  if (!p) {
    const bdayCfg = await getByKey<AppNotification>('notifications', 'bday-public-config');
    if (bdayCfg?.message) {
      try {
        p = JSON.parse(bdayCfg.message) as Partial<StudentPrivateProfile>;
      } catch {
        p = undefined;
      }
    }
  }
  if (!p) {
    return {
      isBirthdayToday: false,
      isPreviewActive: false,
      studentName: 'Rudra',
      turningAge: null,
      daysUntilBirthday: null,
      wishMessage: '',
      dateOfBirth: null,
    };
  }

  const todayDubai = todayDateInTz(DUBAI_TZ); // YYYY-MM-DD
  const [, tM, tD] = todayDubai.split('-').map(Number);
  const [bY, bM, bD] = (p.dateOfBirth || '').split('-').map(Number);

  const isActualBirthday = Boolean(bM && bD && bM === tM && bD === tD);
  const isBirthdayToday = isActualBirthday || Boolean(p.previewBirthdayCelebration);
  const turningAge = bY ? new Date(`${todayDubai}T12:00:00Z`).getUTCFullYear() - bY : null;

  let daysUntilBirthday: number | null = null;
  if (bM && bD) {
    const todayDate = new Date(`${todayDubai}T00:00:00Z`);
    let nextBday = new Date(Date.UTC(todayDate.getUTCFullYear(), bM - 1, bD));
    if (nextBday < todayDate) {
      nextBday = new Date(Date.UTC(todayDate.getUTCFullYear() + 1, bM - 1, bD));
    }
    daysUntilBirthday = Math.round((nextBday.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  return {
    isBirthdayToday,
    isPreviewActive: Boolean(p.previewBirthdayCelebration) && !isActualBirthday,
    studentName: p.nickname || p.fullName?.split(' ')[0] || 'Student',
    turningAge,
    daysUntilBirthday,
    wishMessage: p.birthdayWishMessage || `Happy Birthday ${p.nickname || p.fullName || 'Rudra'}! Wishing you an amazing year ahead!`,
    dateOfBirth: role === 'teacher' ? (p.dateOfBirth || null) : null,
  };
}
