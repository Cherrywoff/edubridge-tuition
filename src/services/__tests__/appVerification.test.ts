import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { ensureDemoDataSeeded } from '../seedData';
import {
  addTextbookPage,
  deleteTextbookPage,
  evaluateWeeklyTest,
  getActivityLogs,
  getBirthdayStatus,
  getDailyProgress,
  getEnrichmentLectures,
  getFeeRecords,
  getHomeworkList,
  getLessonNotes,
  getNotifications,
  getPresentations,
  getQuizzes,
  getRewards,
  getStudentProfiles,
  getTextbookPages,
  getTimetable,
  getUnifiedMarks,
  launchStudentQuiz,
  reorderTextbookPage,
  reviewHomework,
  saveCustomAssessment,
  saveDailyReward,
  saveEnrichmentLecture,
  saveFeeRecord,
  saveStudentProfile,
  saveTimetableSlot,
  submitHomework,
  submitWeeklyTest,
} from '../dataService';
import { assertModuleAccess, PermissionError } from '../permissions';
import { clearAllStores, exportFullBackup, getStorageStats, importFullBackup } from '../db';
import { formatDualTime, formatTimeForRole } from '../../utils/time';

describe('EduBridge Full Application Logic & Persistence Verification', () => {
  beforeAll(async () => {
    await ensureDemoDataSeeded(true, true);
  });

  it('enforces strict teacher vs student RBAC permissions in logic', async () => {
    // Module access checks
    expect(() => assertModuleAccess('student', 'fees')).toThrow(PermissionError);
    expect(() => assertModuleAccess('student', 'activity-logs')).toThrow(PermissionError);
    expect(() => assertModuleAccess('teacher', 'fees')).not.toThrow();

    // Fee management strictly blocked for students
    await expect(getFeeRecords('student')).rejects.toThrow(PermissionError);
    await expect(
      saveFeeRecord('student', {
        monthLabel: 'Hack',
        dueDate: '2026-12-01',
        amountDue: 100,
        amountPaid: 100,
        paymentDate: '2026-12-01',
        paymentMethod: 'Cash',
        transactionRef: 'X',
        remarks: '',
        currency: 'INR',
      })
    ).rejects.toThrow(PermissionError);

    // Activity logs blocked for students
    await expect(getActivityLogs('student')).rejects.toThrow(PermissionError);

    // Private teacher presentations excluded for students
    const teacherPres = await getPresentations('teacher');
    const studentPres = await getPresentations('student');
    expect(teacherPres.some((p) => p.isPrivateTeacherOnly)).toBe(true);
    expect(studentPres.some((p) => p.isPrivateTeacherOnly)).toBe(false);

    // Private remarks stripped from student DTOs
    const studentHw = await getHomeworkList('student');
    expect(studentHw.every((h) => h.privateTeacherNote === undefined)).toBe(true);
    const studentProgress = await getDailyProgress('student');
    expect(studentProgress.every((p) => p.privateTeacherRemarks === undefined)).toBe(true);
    const studentRewards = await getRewards('student');
    expect(studentRewards.every((r) => r.privateRemarks === undefined)).toBe(true);
  });

  it('handles textbook multi-page upload, ordering, and renumbering after delete', async () => {
    const f1 = new File(['page-a'], 'pgA.png', { type: 'image/png' });
    const f2 = new File(['page-b'], 'pgB.png', { type: 'image/png' });
    const p1 = await addTextbookPage('student', { subjectId: 'sub-math', chapterId: 'ch-math-5', file: f1, notes: 'Page A' });
    const p2 = await addTextbookPage('student', { subjectId: 'sub-math', chapterId: 'ch-math-5', file: f2, notes: 'Page B' });
    expect(p1.pageNumber).toBe(1);
    expect(p2.pageNumber).toBe(2);

    await reorderTextbookPage('student', 'ch-math-5', p2.id, 'up');
    const ordered = (await getTextbookPages()).filter((p) => p.chapterId === 'ch-math-5');
    expect(ordered[0].id).toBe(p2.id);
    expect(ordered[0].pageNumber).toBe(1);

    await deleteTextbookPage('student', p2.id);
    const afterDelete = (await getTextbookPages()).filter((p) => p.chapterId === 'ch-math-5');
    expect(afterDelete.length).toBe(1);
    expect(afterDelete[0].pageNumber).toBe(1);
  });

  it('supports homework submission, rejection with mandatory reason, resubmission, and approval', async () => {
    const ans = new File(['answer-sheet'], 'ans1.png', { type: 'image/png' });
    await submitHomework('student', 'hw-1', [ans]);

    // Student cannot approve or reject their own homework
    await expect(
      reviewHomework('student', 'hw-1', 'Approved', {
        marksObtained: 15,
        teacherFeedback: 'Self-approved',
        rejectionReason: '',
        privateTeacherNote: '',
      })
    ).rejects.toThrow(PermissionError);

    // Rejection requires explanation
    await expect(
      reviewHomework('teacher', 'hw-1', 'Rejected', {
        marksObtained: null,
        teacherFeedback: '',
        rejectionReason: '',
        privateTeacherNote: '',
      })
    ).rejects.toThrow(/explanation/i);

    await reviewHomework('teacher', 'hw-1', 'Rejected', {
      marksObtained: null,
      teacherFeedback: 'Re-check Q2',
      rejectionReason: 'Missing steps in Q2',
      privateTeacherNote: 'Monitor algebra speed',
    });

    const ans2 = new File(['corrected-sheet'], 'ans2.png', { type: 'image/png' });
    await submitHomework('student', 'hw-1', [ans2]);
    const approved = await reviewHomework('teacher', 'hw-1', 'Approved', {
      marksObtained: 14,
      teacherFeedback: 'Well corrected!',
      rejectionReason: '',
      privateTeacherNote: 'Solid improvement',
    });
    expect(approved.status).toBe('Approved');
    expect(approved.marksObtained).toBe(14);
  });

  it('enforces the 5-point reward calculation and strict 4/5 daily quiz eligibility rule', async () => {
    // 1 + 1 + 1 = 3 -> NOT eligible
    const lowReward = await saveDailyReward('teacher', {
      date: '2026-11-20',
      subjectId: 'sub-math',
      homeworkPoints: 1,
      disciplinePoints: 1,
      participationPoints: 1,
      reasons: { homework: 'Partial', discipline: 'Late', participation: 'Good' },
      privateRemarks: 'Need focus',
    });
    expect(lowReward.totalPoints).toBe(3);
    expect(lowReward.quizEligible).toBe(false);

    // Existing demo quiz qz-2d has 3/5 reward -> student MUST be blocked from launching
    await expect(launchStudentQuiz('student', 'qz-2d')).rejects.toThrow(PermissionError);

    // Existing demo quiz qz-today has 5/5 reward -> student CAN launch
    const url = await launchStudentQuiz('student', 'qz-today');
    expect(url).toContain('https://');

    const quizzes = await getQuizzes('student');
    expect(quizzes.find((q) => q.id === 'qz-2d')?.isUnlockedForStudent).toBe(false);
    expect(quizzes.find((q) => q.id === 'qz-today')?.isUnlockedForStudent).toBe(true);
  });

  it('handles weekly test submission, evaluation, custom marks, timetable, notifications, and dual timezones', async () => {
    const wtFile = new File(['wt-ans'], 'wt7.pdf', { type: 'application/pdf' });
    await submitWeeklyTest('student', 'wt-7', [wtFile]);
    await evaluateWeeklyTest('teacher', 'wt-7', 23, 'Great accuracy', 'Ready for PT2');

    await saveCustomAssessment('teacher', {
      title: 'Surprise Viva',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      date: '2026-11-28',
      assessmentType: 'Oral',
      maxMarks: 10,
      marksObtained: 9,
      teacherFeedback: 'Sharp answers',
      questionFileIds: [],
      answerFileIds: [],
      evaluationStatus: 'Evaluated',
    });

    const unified = await getUnifiedMarks('student');
    expect(unified.some((m) => m.title.includes('Weekly Test #7') && m.marksObtained === 23)).toBe(true);
    expect(unified.some((m) => m.title === 'Surprise Viva' && m.marksObtained === 9)).toBe(true);

    // Timetable teacher-only mutation
    await expect(
      saveTimetableSlot('student', {
        dayOfWeek: 1,
        startTime: '18:00',
        endTime: '19:00',
        subjectId: 'sub-math',
        durationMinutes: 60,
        remarks: '',
        cancelled: false,
        cancelReason: '',
      })
    ).rejects.toThrow(PermissionError);

    await saveTimetableSlot('teacher', {
      dayOfWeek: 1,
      startTime: '18:30',
      endTime: '19:30',
      subjectId: 'sub-sci',
      durationMinutes: 60,
      remarks: 'Extra PT2 Revision',
      cancelled: false,
      cancelReason: '',
    });
    const tt = await getTimetable();
    expect(tt.some((s) => s.remarks === 'Extra PT2 Revision')).toBe(true);

    // Notifications generated
    const studentNotifs = await getNotifications('student');
    const teacherNotifs = await getNotifications('teacher');
    expect(studentNotifs.length).toBeGreaterThan(0);
    expect(teacherNotifs.length).toBeGreaterThan(0);

    // Timestamps for India & Dubai
    const sampleUtc = '2026-11-28T14:00:00.000Z';
    const dual = formatDualTime(sampleUtc);
    expect(dual.india).toContain('IST');
    expect(dual.dubai).toContain('GST');
    expect(formatTimeForRole(sampleUtc, 'student')).toContain('(Dubai)');
    expect(formatTimeForRole(sampleUtc, 'teacher')).toContain('IST:');
  });

  it('exports full IndexedDB backup including files and restores cleanly after clearing DB', async () => {
    const notesBefore = await getLessonNotes('teacher');
    const statsBefore = await getStorageStats();
    expect(statsBefore.totalFiles).toBeGreaterThan(5);

    const backup = await exportFullBackup();
    const serialized = JSON.stringify(backup);

    await clearAllStores();
    expect((await getLessonNotes('teacher')).length).toBe(0);

    const restored = await importFullBackup(JSON.parse(serialized));
    expect(restored.restoredFiles).toBe(statsBefore.totalFiles);
    expect((await getLessonNotes('teacher')).length).toBe(notesBefore.length);
  });

  it('supports enrichment lectures and protects teacher-only student profile vault while powering birthday mode', async () => {
    // Student cannot read or write private student profile vault
    expect(() => assertModuleAccess('student', 'student-profile')).toThrow(PermissionError);
    await expect(getStudentProfiles('student')).rejects.toThrow(PermissionError);

    // Teacher can save student profile & birthday message
    const profiles = await getStudentProfiles('teacher');
    expect(profiles.length).toBe(1);
    await saveStudentProfile('teacher', {
      ...profiles[0],
      previewBirthdayCelebration: true,
      birthdayWishMessage: 'Happy Birthday Aarav from EduBridge!',
    });

    // Student gets ONLY sanitized birthday celebration status (never DOB or parent contact)
    const studentBday = await getBirthdayStatus('student');
    expect(studentBday.isBirthdayToday).toBe(true);
    expect(studentBday.wishMessage).toContain('Happy Birthday Aarav');
    expect(studentBday.dateOfBirth).toBeNull();

    // Teacher can post out-of-syllabus enrichment lectures; student cannot mutate them
    await expect(
      saveEnrichmentLecture('student', {
        date: '2026-11-29',
        title: 'Unauthorized',
        category: 'Financial Literacy',
        durationMinutes: 30,
        summary: '',
        keyTakeaways: '',
        funActivity: '',
        resourceLinks: '',
        teacherRemarks: '',
        newFiles: [],
      })
    ).rejects.toThrow(PermissionError);

    await saveEnrichmentLecture('teacher', {
      date: '2026-11-29',
      title: 'How Inflation & Pocket Money Work',
      category: 'Financial Literacy',
      durationMinutes: 35,
      summary: 'Fun Friday finance lecture',
      keyTakeaways: 'Save first, compare prices',
      funActivity: 'Track snacks budget for 1 week',
      resourceLinks: '',
      teacherRemarks: 'Great curiosity',
      newFiles: [],
    });

    const lectures = await getEnrichmentLectures();
    expect(lectures.some((l) => l.title.includes('Inflation'))).toBe(true);
  });

  it('starts cleanly with zero fake data when seeded in production clean mode', async () => {
    await ensureDemoDataSeeded(true, false);
    expect((await getHomeworkList('teacher')).length).toBe(0);
    expect((await getFeeRecords('teacher')).length).toBe(0);
    expect((await getEnrichmentLectures()).length).toBe(0);
    expect((await getLessonNotes('teacher')).length).toBe(0);
  });
});
