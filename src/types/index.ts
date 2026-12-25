export type UserRole = 'teacher' | 'student';

export type ModuleKey =
  | 'dashboard'
  | 'school-updates'
  | 'textbooks'
  | 'lesson-notes'
  | 'revision-library'
  | 'enrichment'
  | 'homework'
  | 'weekly-tests'
  | 'model-papers'
  | 'mock-tests'
  | 'class-summaries'
  | 'rewards'
  | 'quizzes'
  | 'live-classes'
  | 'chat'
  | 'presentations'
  | 'timetable'
  | 'performance'
  | 'progress'
  | 'reports'
  | 'notifications'
  | 'activity-logs'
  | 'fees'
  | 'student-profile'
  | 'settings';

export interface StoredFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  category: string;
  uploadedBy: UserRole;
  createdAt: string; // UTC ISO
  isDemo?: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  description: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface Chapter {
  id: string;
  subjectId: string;
  number: number;
  name: string;
  requestedByTeacher: boolean;
  textbookCompleted: boolean;
  notesCompleted: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface TextbookPage {
  id: string;
  subjectId: string;
  chapterId: string;
  pageNumber: number;
  fileId: string;
  fileName: string;
  notes: string;
  uploadedBy: UserRole;
  uploadedAt: string;
  isDemo?: boolean;
}

export interface LessonNote {
  id: string;
  subjectId: string;
  chapterId: string;
  title: string;
  description: string;
  fileIds: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export type RevisionCategory =
  | 'Definition'
  | 'Formula'
  | 'Important Question'
  | 'Key Concept'
  | 'Summary'
  | 'Exam Sheet';

export interface RevisionMaterial {
  id: string;
  subjectId: string;
  chapterId: string;
  title: string;
  category: RevisionCategory;
  content: string;
  fileIds: string[];
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export type SchoolUpdateCategory =
  | 'Circular'
  | 'Notice'
  | 'Exam Announcement'
  | 'Exam Timetable'
  | 'Syllabus'
  | 'Other';

export interface SchoolUpdate {
  id: string;
  title: string;
  category: SchoolUpdateCategory;
  description: string;
  examAssociation: string;
  fileIds: string[];
  uploadedBy: UserRole;
  uploadedAt: string;
  teacherStatus: 'Pending Review' | 'Acknowledged' | 'Action Needed';
  teacherNote: string;
  isDemo?: boolean;
}

export type HomeworkStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Late';

export interface HomeworkAssignment {
  id: string;
  subjectId: string;
  chapterId: string;
  title: string;
  instructions: string;
  questionsText: string;
  attachmentFileIds: string[];
  assignedDate: string; // YYYY-MM-DD
  dueDate: string; // UTC ISO or YYYY-MM-DDTHH:mm
  maxMarks: number;
  remarks: string;
  status: HomeworkStatus;
  submissionFileIds: string[];
  submittedAt: string | null;
  marksObtained: number | null;
  teacherFeedback: string;
  rejectionReason: string;
  privateTeacherNote?: string;
  reviewedAt: string | null;
  isDemo?: boolean;
}

export type TestStatus = 'Upcoming' | 'Open' | 'Submitted' | 'Evaluated';

export interface WeeklyTest {
  id: string;
  testName: string;
  weekNumber: number;
  subjectId: string;
  subjectIds?: string[];
  chapterIds: string[];
  questionPaperFileIds: string[];
  totalMarks: number;
  durationMinutes: number;
  availableDate: string;
  dueDate: string;
  instructions: string;
  status: TestStatus;
  submissionFileIds: string[];
  submittedAt: string | null;
  marksObtained: number | null;
  teacherRemarks: string;
  privateTeacherNote?: string;
  evaluatedAt: string | null;
  isDemo?: boolean;
}

export interface ModelPaper {
  id: string;
  examName: string; // PT1, PT2, Half-Yearly Examination, PT3, Annual Examination, etc.
  subjectId: string;
  title: string;
  description: string;
  fileIds: string[];
  uploadedBy: UserRole;
  uploadedAt: string;
  isDemo?: boolean;
}

export type MockTestMode = 'Live Google Meet' | 'Homework' | 'Scheduled';

export interface MockTest {
  id: string;
  examName: string;
  subjectId: string;
  chapterIds: string[];
  mode: MockTestMode;
  startDate: string;
  endDate: string;
  durationMinutes: number;
  maxMarks: number;
  instructions: string;
  questionPaperFileIds: string[];
  status: TestStatus;
  submissionFileIds: string[];
  submittedAt: string | null;
  marksObtained: number | null;
  teacherRemarks: string;
  privateTeacherNote?: string;
  evaluatedAt: string | null;
  isDemo?: boolean;
}

export interface ClassSummary {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  chapterId: string;
  title: string;
  meetingSummary: string;
  topicsDiscussed: string;
  importantQuestions: string;
  homeworkDiscussed: string;
  conceptsToRevisit: string;
  teacherRemarks: string;
  fileIds: string[];
  createdAt: string;
  isDemo?: boolean;
}

export interface DailyReward {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  homeworkPoints: number; // 0-2
  disciplinePoints: number; // 0-2
  participationPoints: number; // 0-1
  totalPoints: number; // auto-calculated 0-5
  quizEligible: boolean; // strictly totalPoints >= 4
  reasons: {
    homework: string;
    discipline: string;
    participation: string;
  };
  privateRemarks?: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface QuizAttemptRecord {
  startedAt: string;
  submittedAt: string;
  totalTimeSeconds: number;
  answers: number[];
  questionTimesSeconds: number[];
}

export interface DailyQuiz {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId: string;
  chapterId: string;
  title: string;
  instructions: string;
  externalUrl: string;
  available: boolean;
  assignedToStudent: boolean;
  completionStatus: 'Available' | 'Opened' | 'Completed';
  marksObtained: number | null;
  maxMarks: number;
  teacherRemarks: string;
  privateTeacherRemarks?: string;
  questions?: QuizQuestionItem[];
  attempt?: QuizAttemptRecord | null;
  createdAt: string;
  isDemo?: boolean;
}

export interface GoogleMeetSession {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  meetUrl: string;
  subjectId: string;
  instructions: string;
  status: 'Scheduled' | 'Live' | 'Completed' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole;
  text: string;
  attachmentFileIds: string[];
  topicTag: string;
  createdAt: string;
  readByTeacher: boolean;
  readByStudent: boolean;
  isDemo?: boolean;
}

export interface TeachingPresentation {
  id: string;
  subjectId: string;
  chapterId: string;
  title: string;
  description: string;
  format: 'PDF' | 'HTML' | 'Document';
  fileId: string;
  isPrivateTeacherOnly: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number; // 0=Sunday .. 6=Saturday
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  subjectId: string;
  durationMinutes: number;
  remarks: string;
  cancelled: boolean;
  cancelReason: string;
  isDemo?: boolean;
}

export interface CustomAssessment {
  id: string;
  title: string;
  subjectId: string;
  chapterId: string;
  date: string;
  assessmentType: string;
  maxMarks: number;
  marksObtained: number;
  teacherFeedback: string;
  questionFileIds: string[];
  answerFileIds: string[];
  evaluationStatus: 'Evaluated' | 'Pending';
  isDemo?: boolean;
}

export interface DailyProgressRecord {
  id: string;
  date: string;
  durationMinutes: number;
  subjectId: string;
  chaptersCovered: string;
  topicsCompleted: string;
  homeworkAssigned: string;
  homeworkCompletion: 'Completed' | 'Partial' | 'Not Done';
  attentiveness: number; // 1-5
  discipline: number; // 1-5
  behaviour: number; // 1-5
  participation: number; // 1-5
  understanding: number; // 1-5
  areasToImprove: string;
  teacherRemarks: string;
  privateTeacherRemarks?: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface AppNotification {
  id: string;
  targetRole: UserRole;
  title: string;
  message: string;
  category: string;
  linkModule: ModuleKey;
  createdAt: string;
  read: boolean;
  isDemo?: boolean;
}

export interface ActivityLog {
  id: string;
  actorRole: UserRole;
  actorName: string;
  action: string;
  category: string;
  details: string;
  timestampUtc: string;
  isDemo?: boolean;
}

export type FeeStatus = 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue';

export interface FeeRecord {
  id: string;
  monthLabel: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  paymentDate: string | null;
  paymentMethod: string;
  transactionRef: string;
  status: FeeStatus;
  remarks: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface UnifiedMarkEntry {
  id: string;
  sourceType: 'Homework' | 'Weekly Test' | 'Mock Test' | 'Quiz' | 'Custom Assessment';
  title: string;
  subjectId: string;
  chapterLabel: string;
  date: string;
  maxMarks: number;
  marksObtained: number;
  percentage: number;
  teacherFeedback: string;
  questionFileIds: string[];
  answerFileIds: string[];
  evaluationStatus: string;
}

export type EnrichmentCategory = string;

export interface EnrichmentLecture {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: EnrichmentCategory;
  durationMinutes: number;
  summary: string;
  keyTakeaways: string;
  funActivity: string;
  resourceLinks: string;
  fileIds: string[];
  teacherRemarks: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface StudentPrivateProfile {
  id: string; // Multi-student ready ID (e.g. 'student-aarav')
  fullName: string;
  nickname: string;
  grade: string;
  schoolName: string;
  cityCountry: string;
  timezone: string;
  dateOfBirth: string; // YYYY-MM-DD
  parentName: string;
  parentContact: string;
  hobbiesAndInterests: string;
  learningStyleNotes: string;
  privateTeacherNotes: string;
  birthdayWishMessage: string;
  previewBirthdayCelebration: boolean;
  updatedAt: string;
  isDemo?: boolean;
}
