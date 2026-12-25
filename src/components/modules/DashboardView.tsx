import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Cake,
  Calendar,
  CheckSquare,
  ClipboardList,
  ExternalLink,
  FileText,
  Gamepad2,
  Lightbulb,
  Newspaper,
  Plus,
  TrendingUp,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getEnrichmentLectures,
  getHomeworkList,
  getLessonNotes,
  getMeetings,
  getMockTests,
  getNotifications,
  getQuizzes,
  getRewards,
  getSchoolUpdates,
  getTimetable,
  getUnifiedMarks,
  getWeeklyTests,
  QuizWithEligibility,
} from '../../services/dataService';
import {
  AppNotification,
  DailyReward,
  EnrichmentLecture,
  GoogleMeetSession,
  HomeworkAssignment,
  LessonNote,
  MockTest,
  SchoolUpdate,
  TimetableSlot,
  UnifiedMarkEntry,
  WeeklyTest,
} from '../../types';
import { DAYS_OF_WEEK, DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, PageHeader, StatusBadge, TimestampDisplay } from '../common/UI';

export const DashboardView: React.FC = () => {
  const { role, subjects, navigate, birthdayStatus, dataRevision } = useApp();
  const [meetings, setMeetings] = useState<GoogleMeetSession[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [weeklyTests, setWeeklyTests] = useState<WeeklyTest[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [rewards, setRewards] = useState<DailyReward[]>([]);
  const [quizzes, setQuizzes] = useState<QuizWithEligibility[]>([]);
  const [lessonNotes, setLessonNotes] = useState<LessonNote[]>([]);
  const [enrichment, setEnrichment] = useState<EnrichmentLecture[]>([]);
  const [schoolUpdates, setSchoolUpdates] = useState<SchoolUpdate[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [marks, setMarks] = useState<UnifiedMarkEntry[]>([]);

  useEffect(() => {
    if (!role) return;
    Promise.all([
      getMeetings().catch(() => []),
      getTimetable().catch(() => []),
      getHomeworkList(role).catch(() => []),
      getWeeklyTests(role).catch(() => []),
      getMockTests(role).catch(() => []),
      getRewards(role).catch(() => []),
      getQuizzes(role).catch(() => []),
      getLessonNotes(role).catch(() => []),
      getEnrichmentLectures().catch(() => []),
      getSchoolUpdates().catch(() => []),
      getNotifications(role).catch(() => []),
      getUnifiedMarks(role).catch(() => []),
    ]).then(([m, tt, hw, wt, mt, rew, qz, ln, enr, su, notif, mk]) => {
      setMeetings(m);
      setTimetable(tt);
      setHomework(hw);
      setWeeklyTests(wt);
      setMockTests(mt);
      setRewards(rew);
      setQuizzes(qz);
      setLessonNotes(ln);
      setEnrichment(enr);
      setSchoolUpdates(su);
      setNotifications(notif);
      setMarks(mk);
    });
  }, [role, dataRevision]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const todayStr = todayDateInTz(DUBAI_TZ);
  const todayDayIdx = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const todaysSlots = timetable.filter((t) => t.dayOfWeek === todayDayIdx);
  const upcomingMeet = meetings.find((m) => m.status !== 'Cancelled' && m.date >= todayStr) ?? meetings[0];
  const latestReward = rewards[0];
  const avgPct = marks.length ? marks.reduce((s, m) => s + m.percentage, 0) / marks.length : 0;

  if (role === 'teacher') {
    const pendingHw = homework.filter((h) => h.status === 'Submitted' || h.status === 'Late' || h.status === 'Under Review');
    const pendingTests = [
      ...weeklyTests.filter((w) => w.status === 'Submitted'),
      ...mockTests.filter((m) => m.status === 'Submitted'),
    ];
    const pendingUpdates = schoolUpdates.filter((u) => u.teacherStatus === 'Pending Review');
    const upcomingExams = [
      ...weeklyTests.filter((w) => w.status === 'Open' || w.status === 'Upcoming').map((w) => ({ label: w.testName, date: w.dueDate, type: 'Weekly Test' })),
      ...mockTests.filter((m) => m.status === 'Open' || m.status === 'Upcoming').map((m) => ({ label: `${m.examName} Mock`, date: m.startDate, type: 'Mock Test' })),
    ];

    return (
      <div>
        <PageHeader
          title="Teacher Command Dashboard"
          subtitle={`Today (${DAYS_OF_WEEK[todayDayIdx]}, ${formatShortDate(todayStr)}) — Monitoring Rudra (IHS Dubai)`}
          actions={
            <>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('lesson-notes')}>
                <Plus size={15} /> Upload Notes
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('homework')}>
                <Plus size={15} /> Assign Homework
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('enrichment')}>
                <Lightbulb size={15} /> Bonus Lecture
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('student-profile')}>
                <Cake size={15} /> {birthdayStatus.isBirthdayToday ? 'Birthday Today!' : `Bday: ${birthdayStatus.daysUntilBirthday ?? '—'}d`}
              </button>
            </>
          }
        />

        <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('homework')}>
            <span className="stat-label">Pending Homework Review</span>
            <span className="stat-value" style={{ color: pendingHw.length ? 'var(--amber)' : 'var(--emerald)' }}>
              {pendingHw.length}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Awaiting approval / marks</span>
          </div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('weekly-tests')}>
            <span className="stat-label">Pending Test Evaluations</span>
            <span className="stat-value" style={{ color: pendingTests.length ? 'var(--amber)' : 'var(--emerald)' }}>
              {pendingTests.length}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Weekly & Mock tests submitted</span>
          </div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('rewards')}>
            <span className="stat-label">Latest Reward Score</span>
            <span className="stat-value" style={{ color: 'var(--primary)' }}>
              {latestReward ? `${latestReward.totalPoints} / 5` : '—'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {latestReward?.quizEligible ? 'Daily Quiz Unlocked' : 'Quiz Locked (<4/5)'}
            </span>
          </div>
          <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('performance')}>
            <span className="stat-label">Overall Academic Avg</span>
            <span className="stat-value" style={{ color: 'var(--emerald)' }}>{avgPct.toFixed(1)}%</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{marks.length} evaluated assessments</span>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Video size={18} color="var(--primary)" /> Today&apos;s Class & Google Meet</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('live-classes')}>Manage</button>
            </div>
            {todaysSlots.map((slot) => (
              <div key={slot.id} style={{ padding: '0.65rem 0.8rem', background: 'var(--bg-app)', borderRadius: 10, marginBottom: '0.75rem' }}>
                <div style={{ fontWeight: 700 }}>{subMap.get(slot.subjectId)?.name ?? 'Class'} • {slot.startTime}–{slot.endTime} (Dubai)</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{slot.remarks || 'Scheduled tuition class'}</div>
              </div>
            ))}
            {upcomingMeet ? (
              <div style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{upcomingMeet.title}</strong>
                  <StatusBadge status={upcomingMeet.status} />
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.35rem 0' }}>
                  {formatShortDate(upcomingMeet.date)} • {upcomingMeet.startTime}–{upcomingMeet.endTime} GST
                </div>
                <a href={upcomingMeet.meetUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                  <ExternalLink size={14} /> Open Google Meet
                </a>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No Google Meet scheduled yet.</p>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><CheckSquare size={18} color="var(--amber)" /> Work Requiring Verification</h3>
              <Badge variant="amber">{pendingHw.length + pendingTests.length + pendingUpdates.length} items</Badge>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {pendingHw.map((h) => (
                <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.7rem', background: 'var(--amber-soft)', borderRadius: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{h.title}</div>
                    <TimestampDisplay utcIso={h.submittedAt} role="teacher" label="Submitted" />
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate('homework')}>Review</button>
                </div>
              ))}
              {pendingUpdates.map((u) => (
                <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.55rem 0.7rem', background: 'var(--primary-soft)', borderRadius: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>School Notice: {u.title}</div>
                    <TimestampDisplay utcIso={u.uploadedAt} role="teacher" label="Uploaded" />
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => navigate('school-updates')}>Check</button>
                </div>
              ))}
              {pendingHw.length === 0 && pendingTests.length === 0 && pendingUpdates.length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>All student submissions and notices are verified.</p>
              )}
            </div>
          </div>
        </div>

        <div className="grid-3">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><ClipboardList size={17} /> Upcoming Exams</h3>
            </div>
            {upcomingExams.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No upcoming tests scheduled.</p>
            ) : (
              upcomingExams.map((e, i) => (
                <div key={i} style={{ padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.86rem' }}>
                  <div style={{ fontWeight: 600 }}>{e.label}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{e.type} • {formatShortDate(e.date)}</div>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><TrendingUp size={17} /> Recent Marks</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('performance')}>All</button>
            </div>
            {marks.slice(0, 4).map((m) => (
              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.86rem' }}>
                <span>{m.title}</span>
                <strong>{m.marksObtained}/{m.maxMarks} ({m.percentage}%)</strong>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Bell size={17} /> Recent Notifications</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('notifications')}>View</button>
            </div>
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} style={{ padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.84rem' }}>
                <div style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{n.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // STUDENT DASHBOARD (Tablet-optimized & Grade 6 friendly vibe)
  const pendingStudentHw = homework.filter((h) => ['Assigned', 'In Progress', 'Rejected'].includes(h.status));
  const openWeeklyTests = weeklyTests.filter((w) => w.status === 'Open' || w.status === 'Upcoming');
  const unlockedQuizzes = quizzes.filter((q) => q.isUnlockedForStudent);
  const starsToday = latestReward?.totalPoints ?? 0;

  return (
    <div>
      <div className="student-hero-banner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', marginBottom: '0.45rem' }}>
              CLASS 6 • IHS DUBAI • {DAYS_OF_WEEK[todayDayIdx].toUpperCase()}
            </span>
            <h1 style={{ margin: '0.15rem 0', fontSize: '1.65rem', fontWeight: 800 }}>
              Hey {birthdayStatus.studentName || 'Rudra'}! Ready for today&apos;s learning mission?
            </h1>
            <p style={{ margin: 0, color: '#E0E7FF', fontSize: '0.95rem' }}>
              {formatShortDate(todayStr)} (Dubai Time) • Earn 4/5 stars in class today to unlock your Daily Quiz!
            </p>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.28)', padding: '0.75rem 1rem', borderRadius: 14, minWidth: 210 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#E0E7FF', marginBottom: 4 }}>
              TODAY&apos;S STAR SCORE
            </div>
            <div className="star-row" style={{ fontSize: '1.25rem' }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} style={{ opacity: n <= starsToday ? 1 : 0.3 }} aria-hidden="true">
                  ⭐
                </span>
              ))}
              <strong style={{ marginLeft: 6, fontSize: '1.1rem' }}>{starsToday}/5</strong>
            </div>
            <div style={{ fontSize: '0.78rem', color: starsToday >= 4 ? '#A7F3D0' : '#FDE68A', marginTop: 4, fontWeight: 600 }}>
              {starsToday >= 4 ? 'Quiz Unlocked! Open Quiz Centre' : `${Math.max(0, 4 - starsToday)} more star(s) to unlock Quiz`}
            </div>
          </div>
        </div>
      </div>

      {/* Subject Quick Jump Chips */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {subjects.map((sub) => (
          <button
            key={sub.id}
            className="subject-chip"
            onClick={() => navigate('lesson-notes')}
            style={{ borderLeft: `5px solid ${sub.color}` }}
          >
            <span>{sub.name}</span>
          </button>
        ))}
      </div>

      {/* Prominent Today's Google Meet Card */}
      {upcomingMeet && (
        <div
          className="card"
          style={{
            marginBottom: '1.25rem',
            background: 'linear-gradient(135deg, #1E40AF 0%, #2563EB 100%)',
            color: '#fff',
            border: 'none',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', marginBottom: '0.45rem' }}>
                TODAY&apos;S LIVE TUITION CLASS
              </span>
              <h2 style={{ margin: '0.2rem 0', fontSize: '1.3rem' }}>{upcomingMeet.title}</h2>
              <p style={{ margin: 0, color: '#DBEAFE', fontSize: '0.94rem' }}>
                {formatShortDate(upcomingMeet.date)} • {upcomingMeet.startTime} – {upcomingMeet.endTime} (Dubai Time) • {upcomingMeet.instructions}
              </p>
            </div>
            <a
              href={upcomingMeet.meetUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-lg"
              style={{ background: '#FFFFFF', color: '#1E40AF', fontWeight: 800 }}
            >
              <Video size={20} /> Join Google Meet Class
            </a>
          </div>
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('homework')}>
          <span className="stat-label">Pending Homework</span>
          <span className="stat-value" style={{ color: pendingStudentHw.length ? 'var(--amber)' : 'var(--emerald)' }}>
            {pendingStudentHw.length}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tap to open & submit</span>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('weekly-tests')}>
          <span className="stat-label">Upcoming Weekly Tests</span>
          <span className="stat-value" style={{ color: 'var(--primary)' }}>{openWeeklyTests.length}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sunday assessments</span>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('rewards')}>
          <span className="stat-label">Today&apos;s Reward Points</span>
          <span className="stat-value" style={{ color: latestReward?.quizEligible ? 'var(--emerald)' : 'var(--amber)' }}>
            {latestReward ? `${latestReward.totalPoints} / 5` : '—'}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {latestReward?.quizEligible ? 'Daily Quiz Unlocked!' : 'Need 4/5 to unlock quiz'}
          </span>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('quizzes')}>
          <span className="stat-label">Available Quizzes</span>
          <span className="stat-value" style={{ color: 'var(--violet)' }}>{unlockedQuizzes.length}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Unlocked & ready</span>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Calendar size={18} /> Today&apos;s Timetable</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('timetable')}>Full Week</button>
          </div>
          {todaysSlots.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No class scheduled for today.</p>
          ) : (
            todaysSlots.map((slot) => (
              <div key={slot.id} style={{ padding: '0.75rem', background: 'var(--bg-app)', borderRadius: 10, marginBottom: '0.5rem' }}>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                  {subMap.get(slot.subjectId)?.name ?? 'Subject'} — {slot.startTime} to {slot.endTime}
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{slot.remarks}</div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><CheckSquare size={18} /> Pending Homework</h3>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('homework')}>All Homework</button>
          </div>
          {pendingStudentHw.length === 0 ? (
            <p style={{ color: 'var(--emerald)', fontWeight: 600 }}>All caught up! No pending homework.</p>
          ) : (
            pendingStudentHw.map((h) => (
              <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{h.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {subMap.get(h.subjectId)?.name} • Due {formatShortDate(h.dueDate)}
                  </div>
                </div>
                <StatusBadge status={h.status} />
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><FileText size={17} /> Latest Lesson Notes</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('lesson-notes')}>Open</button>
          </div>
          {lessonNotes.slice(0, 3).map((n) => (
            <div key={n.id} style={{ padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.88rem' }}>
              <div style={{ fontWeight: 600 }}>{n.title}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{subMap.get(n.subjectId)?.name}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Newspaper size={17} /> School Notices</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('school-updates')}>Upload</button>
          </div>
          {schoolUpdates.slice(0, 3).map((u) => (
            <div key={u.id} style={{ padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.88rem' }}>
              <div style={{ fontWeight: 600 }}>{u.title}</div>
              <StatusBadge status={u.teacherStatus} />
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><Award size={17} /> Recent Marks & Alerts</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('performance')}>Charts</button>
          </div>
          {marks.slice(0, 3).map((m) => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.45rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.86rem' }}>
              <span>{m.title}</span>
              <strong>{m.marksObtained}/{m.maxMarks}</strong>
            </div>
          ))}
          {notifications.slice(0, 2).map((n) => (
            <div key={n.id} style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              • <strong>{n.title}:</strong> {n.message}
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
        <button className="btn btn-outline" onClick={() => navigate('textbooks')}><BookOpen size={16} /> Upload Textbook Page</button>
        <button className="btn btn-outline" onClick={() => navigate('enrichment')}><Lightbulb size={16} /> Bonus Knowledge ({enrichment.length})</button>
        <button className="btn btn-outline" onClick={() => navigate('school-updates')}><Newspaper size={16} /> Upload School Circular</button>
        <button className="btn btn-outline" onClick={() => navigate('quizzes')}><Gamepad2 size={16} /> Open Quiz Centre</button>
      </div>
    </div>
  );
};
