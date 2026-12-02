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
  RevisionMaterial,
  SchoolUpdate,
  StoredFile,
  StudentPrivateProfile,
  Subject,
  TeachingPresentation,
  TextbookPage,
  TimetableSlot,
  WeeklyTest,
} from '../types';
import { todayDateInTz, DUBAI_TZ } from '../utils/time';
import { bulkPut, clearAllStores, getByKey, putItem } from './db';
import {
  buildStoredFileRecord,
  createDemoHtmlPresentationBlob,
  createDemoImageBlob,
  createDemoPdfBlob,
} from './demoAssets';

function daysAgoIso(days: number, hourUtc = 13): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hourUtc, 15, 0, 0);
  return d.toISOString();
}

function dateOffset(daysOffset: number): string {
  const today = new Date(`${todayDateInTz(DUBAI_TZ)}T12:00:00Z`);
  today.setUTCDate(today.getUTCDate() + daysOffset);
  return today.toISOString().slice(0, 10);
}

export async function ensureDemoDataSeeded(force = false, includeDemoSamples = false): Promise<void> {
  if (!force) {
    const seeded = await getByKey<{ key: string; value: boolean }>('meta', 'demoSeeded');
    if (seeded?.value) return;
  } else {
    await clearAllStores();
  }

  const today = todayDateInTz(DUBAI_TZ);
  const yesterday = dateOffset(-1);
  const twoDaysAgo = dateOffset(-2);
  const threeDaysAgo = dateOffset(-3);
  const tomorrow = dateOffset(1);
  const nextSunday = dateOffset(2);

  // 1. Clean IHS Dubai Core Subjects (always initialized so subject dropdowns are ready)
  const subjects: Subject[] = [
    {
      id: 'sub-math',
      name: 'Mathematics',
      code: 'MATH',
      color: '#2563EB',
      description: 'CBSE / IHS Dubai Mathematics',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-sci',
      name: 'Science',
      code: 'SCI',
      color: '#059669',
      description: 'Physics, Chemistry & Biology',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-eng',
      name: 'English',
      code: 'ENG',
      color: '#7C3AED',
      description: 'Literature, Grammar & Writing Skills',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-sst',
      name: 'Social Science',
      code: 'SST',
      color: '#D97706',
      description: 'History, Geography, Civics & Economics',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-mscs',
      name: 'MSCS',
      code: 'MSCS',
      color: '#0891B2',
      description: 'Moral, Social & Cultural Studies (UAE MOE)',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-hin',
      name: 'Hindi',
      code: 'HIN',
      color: '#DC2626',
      description: 'Second Language Hindi & Grammar',
      createdAt: daysAgoIso(0),
    },
    {
      id: 'sub-comp',
      name: 'Computer',
      code: 'COMP',
      color: '#4F46E5',
      description: 'Computer Science / IT',
      createdAt: daysAgoIso(0),
    },
  ];

  // Clean production/live start: NO fake homework, marks, fees, circulars, messages, or rewards!
  if (!includeDemoSamples) {
    await Promise.all([
      bulkPut('subjects', subjects),
      putItem('meta', { key: 'demoSeeded', value: true }),
      putItem('meta', { key: 'seededAt', value: new Date().toISOString() }),
    ]);
    return;
  }

  // 2. Chapters
  const chapters: Chapter[] = [
    {
      id: 'ch-math-4',
      subjectId: 'sub-math',
      number: 4,
      name: 'Quadratic Equations',
      requestedByTeacher: false,
      textbookCompleted: true,
      notesCompleted: true,
      createdAt: daysAgoIso(20),
      isDemo: true,
    },
    {
      id: 'ch-math-5',
      subjectId: 'sub-math',
      number: 5,
      name: 'Arithmetic Progressions',
      requestedByTeacher: true,
      textbookCompleted: false,
      notesCompleted: false,
      createdAt: daysAgoIso(5),
      isDemo: true,
    },
    {
      id: 'ch-sci-10',
      subjectId: 'sub-sci',
      number: 10,
      name: 'Light – Reflection and Refraction',
      requestedByTeacher: false,
      textbookCompleted: true,
      notesCompleted: true,
      createdAt: daysAgoIso(18),
      isDemo: true,
    },
    {
      id: 'ch-sci-6',
      subjectId: 'sub-sci',
      number: 6,
      name: 'Life Processes',
      requestedByTeacher: true,
      textbookCompleted: false,
      notesCompleted: false,
      createdAt: daysAgoIso(3),
      isDemo: true,
    },
    {
      id: 'ch-eng-3',
      subjectId: 'sub-eng',
      number: 3,
      name: 'Two Stories About Flying & Formal Letters',
      requestedByTeacher: false,
      textbookCompleted: true,
      notesCompleted: true,
      createdAt: daysAgoIso(14),
      isDemo: true,
    },
    {
      id: 'ch-sst-2',
      subjectId: 'sub-sst',
      number: 2,
      name: 'Nationalism in India',
      requestedByTeacher: false,
      textbookCompleted: true,
      notesCompleted: true,
      createdAt: daysAgoIso(12),
      isDemo: true,
    },
    {
      id: 'ch-hin-2',
      subjectId: 'sub-hin',
      number: 2,
      name: 'Meera Ke Pad & Samas Vyakaran',
      requestedByTeacher: true,
      textbookCompleted: false,
      notesCompleted: true,
      createdAt: daysAgoIso(9),
      isDemo: true,
    },
  ];

  // 3. Generate real demo image & PDF files in IndexedDB
  const tbPage1Blob = await createDemoImageBlob(
    'Mathematics • Chapter 4 (Page 1)',
    'Quadratic Equations — NCERT / IHS Dubai Textbook',
    [
      '## 4.1 Introduction to Quadratic Equations',
      'An equation of the form ax^2 + bx + c = 0, where a != 0,',
      'and a, b, c are real numbers is called a quadratic equation.',
      'Example 1: Represent John and Jivanti marble problem.',
      'Let John have x marbles; Jivanti has (45 - x) marbles.',
      'Product after losing 5 each: (x - 5)(40 - x) = 124.',
      'Simplifying: x^2 - 45x + 324 = 0.',
    ],
    '#2563EB',
    'textbook'
  );
  const tbPage2Blob = await createDemoImageBlob(
    'Mathematics • Chapter 4 (Page 2)',
    'Factorisation & Completing the Square',
    [
      '## 4.2 Solution by Factorisation',
      'Find roots of 2x^2 - 5x + 3 = 0 by splitting middle term.',
      '2x^2 - 2x - 3x + 3 = 0 => (2x - 3)(x - 1) = 0.',
      'Hence x = 3/2 or x = 1.',
      '## Practice Exercise 4.2',
      '1. x^2 - 3x - 10 = 0     2. 2x^2 + x - 6 = 0',
      '3. sqrt(2)x^2 + 7x + 5*sqrt(2) = 0',
    ],
    '#2563EB',
    'textbook'
  );
  const sciPage1Blob = await createDemoImageBlob(
    'Science • Chapter 10 (Page 1)',
    'Light – Reflection and Refraction',
    [
      '## 10.1 Laws of Reflection & Spherical Mirrors',
      '1. Angle of incidence equals angle of reflection (i = r).',
      '2. Incident ray, normal, and reflected ray lie in same plane.',
      'Mirror Formula:  1/f = 1/v + 1/u',
      'Magnification:   m = h_i / h_o = -v / u',
      'Sign Convention: Distances measured opposite to incident light',
      'are taken as negative.',
    ],
    '#059669',
    'textbook'
  );
  const circularBlob = await createDemoImageBlob(
    'IHS Dubai • PT2 Exam Circular',
    'The Indian High School, Dubai — Academic Office',
    [
      '## PERIODIC TEST 2 (PT2) SCHEDULE NOTICE',
      'Date of Circular: Issued by Academic Coordinator, IHS Dubai',
      'Classes Applicable: Middle & Secondary Wing',
      '1. Mathematics — Next Monday (9:00 AM GST)',
      '2. Science — Next Wednesday (9:00 AM GST)',
      '3. English — Next Friday (9:00 AM GST)',
      'Students must bring geometry box and blue/black pens.',
    ],
    '#D97706',
    'circular'
  );
  const hwAnswerBlob = await createDemoImageBlob(
    'Student Answer Sheet • Page 1',
    'Solved on Paper & Photographed (Dubai Tablet)',
    [
      '## Name: Aarav Sharma (IHS Dubai)',
      'Q1. Solve x^2 - 7x + 12 = 0',
      '    x^2 - 4x - 3x + 12 = 0',
      '    x(x - 4) - 3(x - 4) = 0  =>  x = 4, 3',
      'Q2. Check discriminant of 3x^2 - 2x + 1/3 = 0',
      '    D = (-2)^2 - 4(3)(1/3) = 4 - 4 = 0',
      '    Therefore, two equal real roots: x = 1/3, 1/3.',
    ],
    '#0F766E',
    'notebook'
  );
  const weeklyAnswerBlob = await createDemoImageBlob(
    'Weekly Test #6 Answer Sheet',
    'Science: Light & Mirror Numericals',
    [
      '## Section A: Mirror Formula Numericals',
      'Given: u = -15 cm, f = -10 cm (Concave Mirror)',
      '1/v = 1/f - 1/u = -1/10 + 1/15 = -1/30',
      'v = -30 cm (Real and inverted image in front of mirror)',
      'Magnification m = -v/u = -(-30)/(-15) = -2',
      'Image is 2x magnified and inverted.',
    ],
    '#059669',
    'notebook'
  );

  const mathNotesPdf = createDemoPdfBlob('DEMO Lesson Notes: Quadratic Equations (Ch 4)', [
    'Subject: Mathematics | Chapter 4: Quadratic Equations',
    '1. Standard Form: ax^2 + bx + c = 0, a != 0',
    '2. Factorisation Method: Split middle term b into p + q where p*q = a*c.',
    '3. Quadratic Formula: x = [-b +/- sqrt(b^2 - 4ac)] / 2a',
    '4. Nature of Roots via Discriminant D = b^2 - 4ac:',
    '   - D > 0 : Two distinct real roots',
    '   - D = 0 : Two equal real roots',
    '   - D < 0 : No real roots',
    '5. Key Word Problems: Speed-Distance-Time, Age, Consecutive Integers.',
  ]);
  const sciRevisionPdf = createDemoPdfBlob('DEMO Revision Sheet: Light Formulas & Ray Diagrams', [
    'Subject: Science | Chapter 10: Light - Reflection & Refraction',
    'Mirror Formula: 1/f = 1/v + 1/u  |  f = R / 2',
    'Lens Formula:   1/f = 1/v - 1/u',
    'Power of Lens:  P = 1 / f (in metres), Unit: Dioptre (D)',
    'Snell Law:      n1 * sin(i) = n2 * sin(r)',
    'Concave mirror: converging; Convex mirror: always virtual, erect, diminished.',
  ]);
  const weeklyTestPdf = createDemoPdfBlob('DEMO Weekly Test 6: Light & Optics (25 Marks)', [
    'Weekly Test #6 | Time: 45 Minutes | Max Marks: 25',
    'Q1. State the two laws of reflection of light. (3 marks)',
    'Q2. An object 4 cm tall is placed 15 cm in front of a concave mirror of f=10 cm.',
    '    Find position, nature and size of the image. (5 marks)',
    'Q3. Define refractive index. Light enters glass (n=1.5) from air. Find speed. (4 marks)',
    'Q4. Draw ray diagram for convex lens when object is between F1 and 2F1. (5 marks)',
    'Q5. Calculate power of a concave lens of focal length 50 cm. (3 marks)',
    'Q6. Differentiate real and virtual images with two examples. (5 marks)',
  ]);
  const modelPaperPdf = createDemoPdfBlob('DEMO IHS Dubai PT2 Mathematics Model Paper', [
    'The Indian High School, Dubai - PT2 Practice Model Paper',
    'Subject: Mathematics | Total Marks: 40 | Duration: 90 Mins',
    'Section A: 10 MCQs (1 mark each)',
    'Section B: 5 Short Answer Questions (2 marks each)',
    'Section C: 4 Long Answer Questions (3 marks each)',
    'Section D: 2 Case-Study Questions (4 marks each)',
  ]);
  const mockTestPdf = createDemoPdfBlob('DEMO Mock Test 1: PT2 Science Full Mock (40 Marks)', [
    'VidyaBridge Mock Examination | Duration: 60 Mins | Max Marks: 40',
    'Covers: Light - Reflection & Refraction + Chemical Reactions',
    'Attempt neatly on ruled sheets and upload clear photographs.',
  ]);
  const summaryPdf = createDemoPdfBlob('DEMO Gemini Class Summary - Quadratic Word Problems', [
    'Date: Yesterday | Subject: Mathematics | Duration: 60 mins',
    'Topics Covered: Speed-time quadratic word problems & D >= 0 conditions.',
    'Action Items: Practice upstream/downstream boat problems.',
  ]);
  const htmlPresBlob = createDemoHtmlPresentationBlob(
    'Quadratic Equations Visual Masterclass [DEMO]',
    'Mathematics'
  );
  const pdfPresBlob = createDemoPdfBlob('DEMO Presentation Slides: Spherical Mirrors', [
    'Slide 1: Concave vs Convex Mirrors',
    'Slide 2: 6 Ray Diagram Cases for Concave Mirror',
    'Slide 3: Sign Convention (New Cartesian System)',
    'Slide 4: Real-world Applications (Headlights, Rear-view mirrors)',
  ]);
  const privatePresBlob = createDemoHtmlPresentationBlob(
    'Teacher Answer Key & Trick Questions [PRIVATE DEMO]',
    'Mathematics (Teacher Only)'
  );

  const files: StoredFile[] = [
    buildStoredFileRecord('file-tb-m1', 'math_ch4_page1.png', tbPage1Blob, 'textbook', 'student'),
    buildStoredFileRecord('file-tb-m2', 'math_ch4_page2.png', tbPage2Blob, 'textbook', 'student'),
    buildStoredFileRecord('file-tb-s1', 'science_ch10_page1.png', sciPage1Blob, 'textbook', 'student'),
    buildStoredFileRecord('file-upd-1', 'ihs_pt2_circular.png', circularBlob, 'school-update', 'student'),
    buildStoredFileRecord('file-hw-ans1', 'aarav_math_hw_sheet1.png', hwAnswerBlob, 'homework-submission', 'student'),
    buildStoredFileRecord('file-wt-ans1', 'aarav_weekly_test6_ans.png', weeklyAnswerBlob, 'weekly-test-submission', 'student'),
    buildStoredFileRecord('file-ln-m1', 'math_ch4_lesson_notes.pdf', mathNotesPdf, 'lesson-notes', 'teacher'),
    buildStoredFileRecord('file-rev-s1', 'science_light_formulas.pdf', sciRevisionPdf, 'revision', 'teacher'),
    buildStoredFileRecord('file-wt-qp1', 'weekly_test_6_science.pdf', weeklyTestPdf, 'weekly-test', 'teacher'),
    buildStoredFileRecord('file-mp-1', 'ihs_pt2_math_model.pdf', modelPaperPdf, 'model-paper', 'student'),
    buildStoredFileRecord('file-mt-1', 'pt2_science_mock_qp.pdf', mockTestPdf, 'mock-test', 'teacher'),
    buildStoredFileRecord('file-cs-1', 'gemini_summary_math.pdf', summaryPdf, 'class-summary', 'teacher'),
    buildStoredFileRecord('file-pres-html', 'quadratic_masterclass.html', htmlPresBlob, 'presentation', 'teacher'),
    buildStoredFileRecord('file-pres-pdf', 'spherical_mirrors_slides.pdf', pdfPresBlob, 'presentation', 'teacher'),
    buildStoredFileRecord('file-pres-priv', 'teacher_trick_bank.html', privatePresBlob, 'presentation', 'teacher'),
  ];

  // 4. Textbook Pages
  const textbookPages: TextbookPage[] = [
    {
      id: 'tbp-1',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      pageNumber: 1,
      fileId: 'file-tb-m1',
      fileName: 'math_ch4_page1.png',
      notes: '[DEMO] Intro & Marble Example',
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(18),
      isDemo: true,
    },
    {
      id: 'tbp-2',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      pageNumber: 2,
      fileId: 'file-tb-m2',
      fileName: 'math_ch4_page2.png',
      notes: '[DEMO] Factorisation & Ex 4.2',
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(18),
      isDemo: true,
    },
    {
      id: 'tbp-3',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      pageNumber: 1,
      fileId: 'file-tb-s1',
      fileName: 'science_ch10_page1.png',
      notes: '[DEMO] Laws of Reflection & Mirror Formula',
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(15),
      isDemo: true,
    },
  ];

  // 5. School Updates
  const schoolUpdates: SchoolUpdate[] = [
    {
      id: 'su-1',
      title: '[DEMO] PT2 Examination Circular & Datesheet',
      category: 'Exam Timetable',
      description: 'Official IHS Dubai circular announcing PT2 dates for Maths, Science & English.',
      examAssociation: 'PT2',
      fileIds: ['file-upd-1'],
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(3, 9),
      teacherStatus: 'Acknowledged',
      teacherNote: 'Received. Mock tests aligned to next week.',
      isDemo: true,
    },
    {
      id: 'su-2',
      title: '[DEMO] Science Practical Notebook Submission Notice',
      category: 'Notice',
      description: 'Ray diagram lab records must be signed before PT2 begins.',
      examAssociation: 'PT2',
      fileIds: [],
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(1, 10),
      teacherStatus: 'Pending Review',
      teacherNote: '',
      isDemo: true,
    },
  ];

  // 6. Lesson Notes
  const lessonNotes: LessonNote[] = [
    {
      id: 'ln-1',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Quadratic Equations Complete Notes',
      description: 'Covers standard form, splitting middle term, quadratic formula, and discriminant cases.',
      fileIds: ['file-ln-m1'],
      published: true,
      createdAt: daysAgoIso(10),
      updatedAt: daysAgoIso(10),
      isDemo: true,
    },
    {
      id: 'ln-2',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      title: '[DEMO] Spherical Mirrors & Sign Convention Guide',
      description: 'Step-by-step rules for u, v, f sign convention and magnification numericals.',
      fileIds: ['file-rev-s1'],
      published: true,
      createdAt: daysAgoIso(8),
      updatedAt: daysAgoIso(8),
      isDemo: true,
    },
  ];

  // 7. Revision Materials
  const revisionNotes: RevisionMaterial[] = [
    {
      id: 'rev-1',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Discriminant & Quadratic Formula Quick Sheet',
      category: 'Formula',
      content: 'D = b² - 4ac. If D > 0 (2 distinct real roots); D = 0 (equal roots = -b/2a); D < 0 (no real roots). Sum of roots = -b/a, Product = c/a.',
      fileIds: [],
      createdAt: daysAgoIso(6),
      updatedAt: daysAgoIso(6),
      isDemo: true,
    },
    {
      id: 'rev-2',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      title: '[DEMO] Light Reflection & Refraction Formula Card',
      category: 'Exam Sheet',
      content: 'Mirror: 1/f = 1/v + 1/u | Lens: 1/f = 1/v - 1/u | Power P = 1/f(m) | Refractive index n = c/v.',
      fileIds: ['file-rev-s1'],
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(5),
      isDemo: true,
    },
    {
      id: 'rev-3',
      subjectId: 'sub-sst',
      chapterId: 'ch-sst-2',
      title: '[DEMO] Key Dates: Non-Cooperation & Civil Disobedience',
      category: 'Key Concept',
      content: '1919 Rowlatt Act & Jallianwala Bagh; 1920-22 Non-Cooperation Movement; 1930 Dandi Salt March; 1931 Gandhi-Irwin Pact.',
      fileIds: [],
      createdAt: daysAgoIso(4),
      updatedAt: daysAgoIso(4),
      isDemo: true,
    },
  ];

  // 8. Daily Homework (one Assigned/Pending for student, one Submitted awaiting review, one Approved, one Rejected to demo resubmission!)
  const homework: HomeworkAssignment[] = [
    {
      id: 'hw-1',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Quadratic Word Problems Practice (Ex 4.3)',
      instructions: 'Solve neatly on ruled paper showing all steps and discriminant checks. Upload clear photos.',
      questionsText:
        '1. Find two consecutive positive integers, sum of whose squares is 365.\n2. A train travels 360 km at a uniform speed. If the speed had been 5 km/h more, it would have taken 1 hour less. Find the speed.\n3. Find k so that kx(x - 2) + 6 = 0 has two equal roots.',
      attachmentFileIds: [],
      assignedDate: today,
      dueDate: `${tomorrow}T18:00:00Z`,
      maxMarks: 15,
      remarks: 'Show units clearly in word problems.',
      status: 'Assigned',
      submissionFileIds: [],
      submittedAt: null,
      marksObtained: null,
      teacherFeedback: '',
      rejectionReason: '',
      privateTeacherNote: 'Check if student sets up train time equation without sign error.',
      reviewedAt: null,
      isDemo: true,
    },
    {
      id: 'hw-2',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Discriminant & Factorisation Worksheet',
      instructions: 'Solve Q1 to Q4 and upload answer sheet photographs.',
      questionsText: 'Q1. Solve x² - 7x + 12 = 0\nQ2. Check discriminant of 3x² - 2x + 1/3 = 0',
      attachmentFileIds: [],
      assignedDate: twoDaysAgo,
      dueDate: `${yesterday}T18:00:00Z`,
      maxMarks: 10,
      remarks: 'Good practice before PT2.',
      status: 'Submitted',
      submissionFileIds: ['file-hw-ans1'],
      submittedAt: daysAgoIso(1, 14),
      marksObtained: null,
      teacherFeedback: '',
      rejectionReason: '',
      privateTeacherNote: 'Need to verify Q2 step-by-step.',
      reviewedAt: null,
      isDemo: true,
    },
    {
      id: 'hw-3',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      title: '[DEMO] Concave Mirror Ray Diagrams (All 6 Cases)',
      instructions: 'Draw with sharp pencil, scale, and arrow directions on rays.',
      questionsText: 'Draw neat ray diagrams for object at Infinity, beyond C, at C, between C & F, at F, and between P & F.',
      attachmentFileIds: [],
      assignedDate: dateOffset(-5),
      dueDate: daysAgoIso(4, 18),
      maxMarks: 12,
      remarks: 'Use compass for mirror curvature.',
      status: 'Approved',
      submissionFileIds: ['file-hw-ans1'],
      submittedAt: daysAgoIso(4, 15),
      marksObtained: 11,
      teacherFeedback: 'Excellent neatness and accurate focal points. Keep arrows consistent on reflected rays.',
      rejectionReason: '',
      privateTeacherNote: 'Strong grasp of ray optics.',
      reviewedAt: daysAgoIso(3, 12),
      isDemo: true,
    },
    {
      id: 'hw-4',
      subjectId: 'sub-eng',
      chapterId: 'ch-eng-3',
      title: '[DEMO] Formal Letter to Editor on Road Safety',
      instructions: 'Follow CBSE formal letter format (Sender, Date, Receiver, Subject, Salutation, Body, Sign-off).',
      questionsText: 'Write a letter in 120 words to the Editor of Gulf News highlighting pedestrian safety near school zones.',
      attachmentFileIds: [],
      assignedDate: dateOffset(-4),
      dueDate: daysAgoIso(2, 18),
      maxMarks: 10,
      remarks: 'Word limit 100-120 words.',
      status: 'Rejected',
      submissionFileIds: ['file-hw-ans1'],
      submittedAt: daysAgoIso(2, 16),
      marksObtained: null,
      teacherFeedback: '',
      rejectionReason: 'Sender address and Subject line were missing; please rewrite with proper formal letter layout and resubmit.',
      privateTeacherNote: 'Needs repeated practice on CBSE letter format.',
      reviewedAt: daysAgoIso(1, 11),
      isDemo: true,
    },
  ];

  // 9. Weekly Tests
  const weeklyTests: WeeklyTest[] = [
    {
      id: 'wt-6',
      testName: '[DEMO] Sunday Weekly Test #6 — Light & Optics',
      weekNumber: 6,
      subjectId: 'sub-sci',
      chapterIds: ['ch-sci-10'],
      questionPaperFileIds: ['file-wt-qp1'],
      totalMarks: 25,
      durationMinutes: 45,
      availableDate: threeDaysAgo,
      dueDate: yesterday,
      instructions: 'Solve on paper in 45 minutes without textbook. Upload all pages.',
      status: 'Evaluated',
      submissionFileIds: ['file-wt-ans1'],
      submittedAt: daysAgoIso(1, 15),
      marksObtained: 22,
      teacherRemarks: 'Very good numericals! Review Snell Law calculation in Q3 (-3 marks).',
      privateTeacherNote: 'Ready for PT2 Physics section.',
      evaluatedAt: daysAgoIso(0, 8),
      isDemo: true,
    },
    {
      id: 'wt-7',
      testName: '[DEMO] Sunday Weekly Test #7 — Quadratic Equations',
      weekNumber: 7,
      subjectId: 'sub-math',
      chapterIds: ['ch-math-4'],
      questionPaperFileIds: ['file-wt-qp1'],
      totalMarks: 25,
      durationMinutes: 45,
      availableDate: today,
      dueDate: nextSunday,
      instructions: 'Complete on Sunday and upload clear photos before 7:00 PM Dubai time.',
      status: 'Open',
      submissionFileIds: [],
      submittedAt: null,
      marksObtained: null,
      teacherRemarks: '',
      privateTeacherNote: '',
      evaluatedAt: null,
      isDemo: true,
    },
  ];

  // 10. Examination Model Papers
  const modelPapers: ModelPaper[] = [
    {
      id: 'mp-1',
      examName: 'PT2',
      subjectId: 'sub-math',
      title: '[DEMO] IHS Dubai PT2 Mathematics Sample Paper',
      description: 'Official school practice paper shared before PT2.',
      fileIds: ['file-mp-1'],
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(2, 11),
      isDemo: true,
    },
    {
      id: 'mp-2',
      examName: 'PT1',
      subjectId: 'sub-sci',
      title: '[DEMO] PT1 Science Solved Question Bank',
      description: 'Archived PT1 question paper for annual revision.',
      fileIds: ['file-wt-qp1'],
      uploadedBy: 'student',
      uploadedAt: daysAgoIso(25, 11),
      isDemo: true,
    },
  ];

  // 11. Mock Tests
  const mockTests: MockTest[] = [
    {
      id: 'mt-1',
      examName: 'PT2',
      subjectId: 'sub-sci',
      chapterIds: ['ch-sci-10'],
      mode: 'Live Google Meet',
      startDate: tomorrow,
      endDate: nextSunday,
      durationMinutes: 60,
      maxMarks: 40,
      instructions: 'Keep camera angled at desk during Live Meet mock exam.',
      questionPaperFileIds: ['file-mt-1'],
      status: 'Open',
      submissionFileIds: [],
      submittedAt: null,
      marksObtained: null,
      teacherRemarks: '',
      privateTeacherNote: '',
      evaluatedAt: null,
      isDemo: true,
    },
    {
      id: 'mt-0',
      examName: 'PT1',
      subjectId: 'sub-math',
      chapterIds: ['ch-math-4'],
      mode: 'Scheduled',
      startDate: dateOffset(-12),
      endDate: dateOffset(-11),
      durationMinutes: 60,
      maxMarks: 40,
      instructions: 'Full PT1 mock test.',
      questionPaperFileIds: ['file-mp-1'],
      status: 'Evaluated',
      submissionFileIds: ['file-hw-ans1'],
      submittedAt: daysAgoIso(11, 14),
      marksObtained: 34,
      teacherRemarks: 'Solid 85% score! Minor calculation slip in section C.',
      privateTeacherNote: 'Consistent progress from 75% to 85%.',
      evaluatedAt: daysAgoIso(10, 12),
      isDemo: true,
    },
  ];

  // 12. Class Summaries
  const classSummaries: ClassSummary[] = [
    {
      id: 'cs-1',
      date: yesterday,
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Gemini Summary — Quadratic Word Problems',
      meetingSummary: 'Reviewed speed-distance-time problems and discriminant conditions for equal roots.',
      topicsDiscussed: 'Formulating quadratic equations from word statements; verifying positive root validity.',
      importantQuestions: 'Train speed problem (Ex 4.3 Q8), Two water taps filling tank together (Q9).',
      homeworkDiscussed: 'Ex 4.3 Q1-Q3 assigned for tonight.',
      conceptsToRevisit: 'Converting minutes to hours when setting up time-difference equations.',
      teacherRemarks: 'Student participated actively and solved 3 problems independently.',
      fileIds: ['file-cs-1'],
      createdAt: daysAgoIso(1, 17),
      isDemo: true,
    },
  ];

  // 13. Daily Rewards (5-point system; >=4 unlocks daily quiz!)
  const rewards: DailyReward[] = [
    {
      id: 'rew-today',
      date: today,
      subjectId: 'sub-math',
      homeworkPoints: 2,
      disciplinePoints: 2,
      participationPoints: 1,
      totalPoints: 5,
      quizEligible: true,
      reasons: {
        homework: 'Completed factorisation sheet on time',
        discipline: 'Focused and punctual on Google Meet',
        participation: 'Asked great questions on speed-time equation',
      },
      privateRemarks: 'High motivation today.',
      createdAt: daysAgoIso(0, 12),
      updatedAt: daysAgoIso(0, 12),
      isDemo: true,
    },
    {
      id: 'rew-yest',
      date: yesterday,
      subjectId: 'sub-sci',
      homeworkPoints: 2,
      disciplinePoints: 1,
      participationPoints: 1,
      totalPoints: 4,
      quizEligible: true,
      reasons: {
        homework: 'Ray diagrams submitted neatly',
        discipline: 'Slightly distracted midway, corrected quickly',
        participation: 'Answered mirror sign convention orally',
      },
      privateRemarks: 'Eligible at 4/5.',
      createdAt: daysAgoIso(1, 16),
      updatedAt: daysAgoIso(1, 16),
      isDemo: true,
    },
    {
      id: 'rew-2d',
      date: twoDaysAgo,
      subjectId: 'sub-eng',
      homeworkPoints: 1,
      disciplinePoints: 1,
      participationPoints: 1,
      totalPoints: 3,
      quizEligible: false,
      reasons: {
        homework: 'Missing formal letter header',
        discipline: 'Joined 5 minutes late',
        participation: 'Good oral summary of lesson',
      },
      privateRemarks: 'Quiz locked (< 4 points) to reinforce punctuality & HW check.',
      createdAt: daysAgoIso(2, 16),
      updatedAt: daysAgoIso(2, 16),
      isDemo: true,
    },
  ];

  // 14. Daily Quizzes
  const quizzes: DailyQuiz[] = [
    {
      id: 'qz-today',
      date: today,
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Blooket / Booklet: Quadratic Roots Rapid Fire',
      instructions: 'Unlocked because today’s score is 5/5! Complete 10 questions and note your accuracy.',
      externalUrl: 'https://www.blooket.com/',
      available: true,
      assignedToStudent: true,
      completionStatus: 'Available',
      marksObtained: null,
      maxMarks: 10,
      teacherRemarks: 'Unlocked for scoring 5/5 today!',
      createdAt: daysAgoIso(0, 12),
      isDemo: true,
    },
    {
      id: 'qz-yest',
      date: yesterday,
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      title: '[DEMO] Mirror & Lens Sign Convention Quiz',
      instructions: 'External quiz on concave/convex image formation.',
      externalUrl: 'https://quizizz.com/',
      available: true,
      assignedToStudent: true,
      completionStatus: 'Completed',
      marksObtained: 9,
      maxMarks: 10,
      teacherRemarks: 'Great 9/10 quiz score!',
      createdAt: daysAgoIso(1, 16),
      isDemo: true,
    },
    {
      id: 'qz-2d',
      date: twoDaysAgo,
      subjectId: 'sub-eng',
      chapterId: 'ch-eng-3',
      title: '[DEMO] Formal Letter Structure Challenge',
      instructions: 'Requires >= 4/5 daily reward points on that date.',
      externalUrl: 'https://www.blooket.com/',
      available: true,
      assignedToStudent: true,
      completionStatus: 'Available',
      marksObtained: null,
      maxMarks: 10,
      teacherRemarks: 'Locked because reward score was 3/5.',
      createdAt: daysAgoIso(2, 16),
      isDemo: true,
    },
  ];

  // 15. Google Meet Sessions
  const meetings: GoogleMeetSession[] = [
    {
      id: 'meet-today',
      title: '[DEMO] Daily Tuition — Quadratic Word Problems & Doubt Solving',
      date: today,
      startTime: '17:30', // 5:30 PM Dubai / 7:00 PM India
      endTime: '18:30',
      meetUrl: 'https://meet.google.com/demo-vidyabridge-class',
      subjectId: 'sub-math',
      instructions: 'Keep NCERT textbook, geometry box, and yesterday’s worksheet ready.',
      status: 'Scheduled',
      createdAt: daysAgoIso(0, 4),
      updatedAt: daysAgoIso(0, 4),
      isDemo: true,
    },
    {
      id: 'meet-yest',
      title: '[DEMO] Science — Refraction & Lens Formula',
      date: yesterday,
      startTime: '17:30',
      endTime: '18:30',
      meetUrl: 'https://meet.google.com/demo-vidyabridge-prev',
      subjectId: 'sub-sci',
      instructions: 'Completed successfully.',
      status: 'Completed',
      createdAt: daysAgoIso(1, 4),
      updatedAt: daysAgoIso(1, 17),
      isDemo: true,
    },
  ];

  // 16. Chat Messages
  const messages: ChatMessage[] = [
    {
      id: 'msg-1',
      senderRole: 'teacher',
      text: '[DEMO] Good morning Aarav! I have uploaded today’s Google Meet link and Mathematics Quadratic Equations revision notes.',
      attachmentFileIds: [],
      topicTag: 'General',
      createdAt: daysAgoIso(0, 5),
      readByTeacher: true,
      readByStudent: true,
      isDemo: true,
    },
    {
      id: 'msg-2',
      senderRole: 'student',
      text: '[DEMO] Good morning Sir! I uploaded the PT2 circular from IHS Dubai. Also I had a doubt in Question 2 of the train speed problem.',
      attachmentFileIds: [],
      topicTag: 'Doubt — Mathematics',
      createdAt: daysAgoIso(0, 7),
      readByTeacher: true,
      readByStudent: true,
      isDemo: true,
    },
    {
      id: 'msg-3',
      senderRole: 'teacher',
      text: '[DEMO] Great job uploading the circular early! We will solve the train speed equation step-by-step at 5:30 PM Dubai time (7:00 PM IST).',
      attachmentFileIds: [],
      topicTag: 'Doubt — Mathematics',
      createdAt: daysAgoIso(0, 8),
      readByTeacher: true,
      readByStudent: false,
      isDemo: true,
    },
  ];

  // 17. Teaching Presentations (includes 1 private teacher-only presentation!)
  const presentations: TeachingPresentation[] = [
    {
      id: 'pres-1',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Quadratic Equations Visual Masterclass (HTML)',
      description: 'Interactive slide deck summarizing discriminant cases and quadratic formula.',
      format: 'HTML',
      fileId: 'file-pres-html',
      isPrivateTeacherOnly: false,
      createdAt: daysAgoIso(7),
      isDemo: true,
    },
    {
      id: 'pres-2',
      subjectId: 'sub-sci',
      chapterId: 'ch-sci-10',
      title: '[DEMO] Spherical Mirrors & Ray Diagrams Deck (PDF)',
      description: 'Published classroom slide deck for Light chapter.',
      format: 'PDF',
      fileId: 'file-pres-pdf',
      isPrivateTeacherOnly: false,
      createdAt: daysAgoIso(6),
      isDemo: true,
    },
    {
      id: 'pres-priv',
      subjectId: 'sub-math',
      chapterId: 'ch-math-4',
      title: '[DEMO] Teacher Private Question Bank & Solution Key',
      description: 'Private teacher-only HTML deck — never visible to student account.',
      format: 'HTML',
      fileId: 'file-pres-priv',
      isPrivateTeacherOnly: true,
      createdAt: daysAgoIso(5),
      isDemo: true,
    },
  ];

  // 18. Weekly Timetable (Dubai & India times noted)
  const timetable: TimetableSlot[] = [
    { id: 'tt-0', dayOfWeek: 0, startTime: '10:30', endTime: '11:30', subjectId: 'sub-math', durationMinutes: 60, remarks: 'Sunday Weekly Test Review', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-1', dayOfWeek: 1, startTime: '17:30', endTime: '18:30', subjectId: 'sub-math', durationMinutes: 60, remarks: 'Algebra & Problem Solving', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-2', dayOfWeek: 2, startTime: '17:30', endTime: '18:30', subjectId: 'sub-sci', durationMinutes: 60, remarks: 'Physics / Chemistry', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-3', dayOfWeek: 3, startTime: '17:30', endTime: '18:30', subjectId: 'sub-eng', durationMinutes: 60, remarks: 'Literature & Writing', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-4', dayOfWeek: 4, startTime: '17:30', endTime: '18:30', subjectId: 'sub-sst', durationMinutes: 60, remarks: 'History & Geography', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-5', dayOfWeek: 5, startTime: '17:30', endTime: '18:30', subjectId: 'sub-hin', durationMinutes: 60, remarks: 'Hindi Grammar & Comprehension', cancelled: false, cancelReason: '', isDemo: true },
    { id: 'tt-6', dayOfWeek: 6, startTime: '17:30', endTime: '18:45', subjectId: 'sub-math', durationMinutes: 75, remarks: 'Weekly Revision & Doubt Clearing', cancelled: false, cancelReason: '', isDemo: true },
  ];

  // 19. Custom Assessments (Social Science / Hindi marks so all 5 subjects show in Performance charts)
  const customAssessments: CustomAssessment[] = [
    {
      id: 'ca-1',
      title: '[DEMO] Nationalism in India Oral & Map Assessment',
      subjectId: 'sub-sst',
      chapterId: 'ch-sst-2',
      date: dateOffset(-6),
      assessmentType: 'Oral & Map Test',
      maxMarks: 20,
      marksObtained: 17,
      teacherFeedback: 'Accurate Congress session map markings (Calcutta, Nagpur, Madras).',
      questionFileIds: [],
      answerFileIds: [],
      evaluationStatus: 'Evaluated',
      isDemo: true,
    },
    {
      id: 'ca-2',
      title: '[DEMO] Hindi Samas & Pad Parichay Dictation',
      subjectId: 'sub-hin',
      chapterId: 'ch-hin-2',
      date: dateOffset(-4),
      assessmentType: 'Class Assessment',
      maxMarks: 20,
      marksObtained: 16,
      teacherFeedback: 'Good vocabulary; watch matra spelling in Tatpurush Samas examples.',
      questionFileIds: [],
      answerFileIds: [],
      evaluationStatus: 'Evaluated',
      isDemo: true,
    },
  ];

  // 20. Daily Progress Records
  const dailyProgress: DailyProgressRecord[] = [
    {
      id: 'dp-1',
      date: yesterday,
      durationMinutes: 60,
      subjectId: 'sub-math',
      chaptersCovered: 'Ch 4: Quadratic Equations',
      topicsCompleted: 'Discriminant & Speed-Distance Word Problems',
      homeworkAssigned: 'Ex 4.3 Q1–Q3',
      homeworkCompletion: 'Completed',
      attentiveness: 5,
      discipline: 5,
      behaviour: 5,
      participation: 5,
      understanding: 4,
      areasToImprove: 'Double check signs when cross-multiplying rational equations.',
      teacherRemarks: 'Very focused class. Solved 3 challenging problems smoothly.',
      privateTeacherRemarks: 'Student is comfortable with factorisation; push higher-order word problems next.',
      createdAt: daysAgoIso(1, 17),
      isDemo: true,
    },
    {
      id: 'dp-2',
      date: twoDaysAgo,
      durationMinutes: 60,
      subjectId: 'sub-sci',
      chaptersCovered: 'Ch 10: Light – Reflection and Refraction',
      topicsCompleted: 'Mirror formula & magnification sign convention',
      homeworkAssigned: '6 Concave mirror ray diagrams',
      homeworkCompletion: 'Completed',
      attentiveness: 4,
      discipline: 4,
      behaviour: 5,
      participation: 4,
      understanding: 4,
      areasToImprove: 'Remember focal length sign for convex vs concave mirrors.',
      teacherRemarks: 'Good conceptual clarity on real vs virtual images.',
      privateTeacherRemarks: 'Needs 10 mins drill on lens sign convention before PT2.',
      createdAt: daysAgoIso(2, 17),
      isDemo: true,
    },
  ];

  // 21. Notifications
  const notifications: AppNotification[] = [
    {
      id: 'notif-s1',
      targetRole: 'student',
      title: '[DEMO] Today’s Google Meet Link Ready',
      message: 'Mathematics class starts at 5:30 PM Dubai time. Join from Live Classes.',
      category: 'Live Class',
      linkModule: 'live-classes',
      createdAt: daysAgoIso(0, 4),
      read: false,
      isDemo: true,
    },
    {
      id: 'notif-s2',
      targetRole: 'student',
      title: '[DEMO] Daily Quiz Unlocked (5/5 Points)',
      message: 'You earned 5/5 reward points today! Quadratic Roots quiz is now open.',
      category: 'Rewards & Quiz',
      linkModule: 'quizzes',
      createdAt: daysAgoIso(0, 12),
      read: false,
      isDemo: true,
    },
    {
      id: 'notif-s3',
      targetRole: 'student',
      title: '[DEMO] Homework Rejected — Resubmission Needed',
      message: 'Formal Letter homework needs proper CBSE sender/subject layout.',
      category: 'Homework',
      linkModule: 'homework',
      createdAt: daysAgoIso(1, 11),
      read: false,
      isDemo: true,
    },
    {
      id: 'notif-t1',
      targetRole: 'teacher',
      title: '[DEMO] Homework Submitted by Student',
      message: 'Aarav submitted "Discriminant & Factorisation Worksheet" for review.',
      category: 'Homework',
      linkModule: 'homework',
      createdAt: daysAgoIso(1, 14),
      read: false,
      isDemo: true,
    },
    {
      id: 'notif-t2',
      targetRole: 'teacher',
      title: '[DEMO] New School Notice Uploaded',
      message: 'Student uploaded "Science Practical Notebook Submission Notice".',
      category: 'School Update',
      linkModule: 'school-updates',
      createdAt: daysAgoIso(1, 10),
      read: false,
      isDemo: true,
    },
  ];

  // 22. Activity Logs (Immutable audit trail)
  const activityLogs: ActivityLog[] = [
    {
      id: 'log-1',
      actorRole: 'teacher',
      actorName: 'Teacher (India)',
      action: 'Published Lesson Notes',
      category: 'Lesson Notes',
      details: '[DEMO] Quadratic Equations Complete Notes uploaded',
      timestampUtc: daysAgoIso(10, 11),
      isDemo: true,
    },
    {
      id: 'log-2',
      actorRole: 'student',
      actorName: 'Student (IHS Dubai)',
      action: 'Uploaded School Notice',
      category: 'School Updates',
      details: '[DEMO] PT2 Examination Circular & Datesheet',
      timestampUtc: daysAgoIso(3, 9),
      isDemo: true,
    },
    {
      id: 'log-3',
      actorRole: 'student',
      actorName: 'Student (IHS Dubai)',
      action: 'Submitted Homework',
      category: 'Homework',
      details: '[DEMO] Discriminant & Factorisation Worksheet',
      timestampUtc: daysAgoIso(1, 14),
      isDemo: true,
    },
    {
      id: 'log-4',
      actorRole: 'teacher',
      actorName: 'Teacher (India)',
      action: 'Awarded Daily Reward Points',
      category: 'Rewards',
      details: '[DEMO] Awarded 5/5 points (Quiz Unlocked)',
      timestampUtc: daysAgoIso(0, 12),
      isDemo: true,
    },
  ];

  // 23. Private Fee Management (Strictly Teacher-Only)
  const fees: FeeRecord[] = [
    {
      id: 'fee-oct',
      monthLabel: '[DEMO] October Tuition Fee',
      dueDate: dateOffset(-25),
      amountDue: 12000,
      amountPaid: 12000,
      paymentDate: dateOffset(-24),
      paymentMethod: 'UPI / International Remittance',
      transactionRef: 'DEMO-TXN-88412',
      status: 'Paid',
      remarks: 'Received in full on time.',
      currency: 'INR',
      createdAt: daysAgoIso(25),
      updatedAt: daysAgoIso(24),
      isDemo: true,
    },
    {
      id: 'fee-nov',
      monthLabel: '[DEMO] November Tuition Fee',
      dueDate: dateOffset(-2),
      amountDue: 12000,
      amountPaid: 6000,
      paymentDate: dateOffset(-1),
      paymentMethod: 'Bank Transfer',
      transactionRef: 'DEMO-TXN-99204',
      status: 'Partially Paid',
      remarks: 'Remaining INR 6,000 scheduled next week.',
      currency: 'INR',
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(1),
      isDemo: true,
    },
    {
      id: 'fee-dec',
      monthLabel: '[DEMO] December Tuition Fee',
      dueDate: dateOffset(7),
      amountDue: 12000,
      amountPaid: 0,
      paymentDate: null,
      paymentMethod: '',
      transactionRef: '',
      status: 'Pending',
      remarks: 'Upcoming monthly tuition invoice.',
      currency: 'INR',
      createdAt: daysAgoIso(0),
      updatedAt: daysAgoIso(0),
      isDemo: true,
    },
  ];

  // 24. Enrichment / Extra Life-Skills & General Knowledge Lectures
  const enrichmentLectures: EnrichmentLecture[] = [
    {
      id: 'enr-1',
      date: dateOffset(-3),
      title: '[DEMO] Smart Money: Saving, Needs vs Wants & Compound Interest',
      category: 'Financial Literacy',
      durationMinutes: 45,
      summary: 'Special Friday bonus session outside school syllabus explaining how pocket money, bank savings, and compound growth work.',
      keyTakeaways: '1. Save at least 20% before spending.\n2. Needs vs Wants rule before buying gadgets/games.\n3. Power of Compounding: earning interest on interest over years.',
      funActivity: 'Plan a mock AED 200 monthly budget across savings, books, and weekend treat.',
      resourceLinks: '',
      fileIds: [],
      teacherRemarks: 'Aarav loved calculating how AED 100 grows over 10 years!',
      createdAt: daysAgoIso(3, 15),
      updatedAt: daysAgoIso(3, 15),
      isDemo: true,
    },
    {
      id: 'enr-2',
      date: dateOffset(-10),
      title: '[DEMO] How GPS Satellites & UAE Hope Probe Work',
      category: 'General Knowledge',
      durationMinutes: 40,
      summary: 'Interactive curiosity session on space engineering, orbits, and how Google Maps pinpoints your location in Dubai.',
      keyTakeaways: '1. Triangulation needs signals from at least 4 satellites.\n2. UAE Hope Probe studies Mars atmosphere.\n3. Light travels at 300,000 km/s.',
      funActivity: 'Look up tonight’s ISS pass time over Dubai.',
      resourceLinks: '',
      fileIds: [],
      teacherRemarks: 'Very curious questions about rocket stages!',
      createdAt: daysAgoIso(10, 15),
      updatedAt: daysAgoIso(10, 15),
      isDemo: true,
    },
  ];

  // 25. Teacher-Only Private Student Profile & Birthday Vault
  const [, todayMM, todayDD] = today.split('-');
  const studentProfiles: StudentPrivateProfile[] = [
    {
      id: 'student-aarav',
      fullName: 'Aarav Sharma',
      nickname: 'Aarav',
      grade: 'Class 6',
      schoolName: 'The Indian High School (IHS), Dubai',
      cityCountry: 'Dubai, UAE',
      timezone: 'Asia/Dubai',
      dateOfBirth: `2014-${todayMM}-${todayDD}`, // Seeded to today's month/day so birthday celebration can be tested immediately (editable by teacher!)
      parentName: 'Mr. Rajesh & Mrs. Priya Sharma [DEMO]',
      parentContact: '+971-50-000-0000 (Demo Parent Contact)',
      hobbiesAndInterests: 'Space science, chess, football, Lego robotics, cricket',
      learningStyleNotes: 'Visual learner — responds strongly to real-life puzzles and step-by-step diagrams.',
      privateTeacherNotes: '[DEMO] Prefers starting tough Math word problems with a quick 2-min warm-up puzzle. Remember to send a warm wish on his birthday!',
      birthdayWishMessage: 'Happy 12th Birthday, Aarav! Keep shining bright, stay curious, and keep rocking Class 6 at IHS Dubai! — Your Teacher',
      previewBirthdayCelebration: false,
      updatedAt: daysAgoIso(0),
      isDemo: true,
    },
  ];

  await Promise.all([
    bulkPut('files', files),
    bulkPut('subjects', subjects),
    bulkPut('chapters', chapters),
    bulkPut('textbookPages', textbookPages),
    bulkPut('schoolUpdates', schoolUpdates),
    bulkPut('lessonNotes', lessonNotes),
    bulkPut('revisionNotes', revisionNotes),
    bulkPut('enrichmentLectures', enrichmentLectures),
    bulkPut('homework', homework),
    bulkPut('weeklyTests', weeklyTests),
    bulkPut('modelPapers', modelPapers),
    bulkPut('mockTests', mockTests),
    bulkPut('classSummaries', classSummaries),
    bulkPut('rewards', rewards),
    bulkPut('quizzes', quizzes),
    bulkPut('meetings', meetings),
    bulkPut('messages', messages),
    bulkPut('presentations', presentations),
    bulkPut('timetable', timetable),
    bulkPut('customAssessments', customAssessments),
    bulkPut('dailyProgress', dailyProgress),
    bulkPut('notifications', notifications),
    bulkPut('activityLogs', activityLogs),
    bulkPut('fees', fees),
    bulkPut('studentProfiles', studentProfiles),
    putItem('meta', { key: 'demoSeeded', value: true }),
    putItem('meta', { key: 'seededAt', value: new Date().toISOString() }),
  ]);
}
