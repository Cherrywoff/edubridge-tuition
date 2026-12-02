import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, Download, Lock, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getDailyProgress,
  getEnrichmentLectures,
  getHomeworkList,
  getMockTests,
  getRewards,
  getUnifiedMarks,
} from '../../services/dataService';
import { exportAcademicReportPdf, ReportSummaryPayload } from '../../services/pdfExport';
import { DailyProgressRecord, DailyReward, EnrichmentLecture, HomeworkAssignment, MockTest, UnifiedMarkEntry } from '../../types';
import { DUBAI_TZ, todayDateInTz } from '../../utils/time';
import { Badge, PageHeader, SimpleBarChart } from '../common/UI';

type ReportRange = 'Daily' | 'Weekly' | 'Monthly' | 'Exam-Wise' | 'Yearly' | 'Overall Cumulative';

export const ReportsView: React.FC = () => {
  const { role, subjects, chapters, dataRevision } = useApp();
  const [range, setRange] = useState<ReportRange>('Overall Cumulative');
  const [selectedExam, setSelectedExam] = useState('PT2');

  const [marks, setMarks] = useState<UnifiedMarkEntry[]>([]);
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [progress, setProgress] = useState<DailyProgressRecord[]>([]);
  const [rewards, setRewards] = useState<DailyReward[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [enrichment, setEnrichment] = useState<EnrichmentLecture[]>([]);

  useEffect(() => {
    if (!role) return;
    Promise.all([
      getUnifiedMarks(role),
      getHomeworkList(role),
      getDailyProgress(role),
      getRewards(role),
      getMockTests(role),
      getEnrichmentLectures(),
    ]).then(([mk, hw, dp, rw, mt, enr]) => {
      setMarks(mk);
      setHomework(hw);
      setProgress(dp);
      setRewards(rw);
      setMockTests(mt);
      setEnrichment(enr);
    });
  }, [role, dataRevision]);

  const today = todayDateInTz(DUBAI_TZ);

  const inRange = useMemo(() => {
    const checkDate = (d: string) => {
      if (!d) return false;
      if (range === 'Daily') return d === today;
      if (range === 'Weekly') {
        const diff = (new Date(today).getTime() - new Date(d).getTime()) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= 7;
      }
      if (range === 'Monthly') return d.slice(0, 7) === today.slice(0, 7);
      if (range === 'Yearly') return d.slice(0, 4) === today.slice(0, 4);
      return true;
    };

    const filteredMarks =
      range === 'Exam-Wise'
        ? marks.filter((m) => m.title.toLowerCase().includes(selectedExam.toLowerCase()))
        : marks.filter((m) => checkDate(m.date));

    const filteredHw = homework.filter((h) => checkDate(h.assignedDate));
    const filteredProgress = progress.filter((p) => checkDate(p.date));
    const filteredRewards = rewards.filter((r) => checkDate(r.date));

    return { filteredMarks, filteredHw, filteredProgress, filteredRewards };
  }, [range, selectedExam, today, marks, homework, progress, rewards]);

  const summary: ReportSummaryPayload = useMemo(() => {
    const { filteredMarks, filteredHw, filteredProgress, filteredRewards } = inRange;

    const overallAveragePct = filteredMarks.length
      ? filteredMarks.reduce((s, m) => s + m.percentage, 0) / filteredMarks.length
      : 0;

    const subjectBreakdown = subjects
      .map((s) => {
        const rows = filteredMarks.filter((m) => m.subjectId === s.id);
        if (rows.length === 0) return null;
        return {
          subjectName: s.name,
          averagePct: rows.reduce((sum, r) => sum + r.percentage, 0) / rows.length,
          count: rows.length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    // Chapter strengths & weaknesses from actual marks
    const chapterStats: Record<string, number[]> = {};
    for (const m of filteredMarks) {
      if (!m.chapterLabel) continue;
      chapterStats[m.chapterLabel] = chapterStats[m.chapterLabel] ?? [];
      chapterStats[m.chapterLabel].push(m.percentage);
    }
    const chapterAvgs = Object.entries(chapterStats).map(([ch, vals]) => ({
      ch,
      avg: vals.reduce((s, v) => s + v, 0) / vals.length,
    }));
    const strongChapters = chapterAvgs.filter((c) => c.avg >= 75).map((c) => `${c.ch} (${c.avg.toFixed(0)}%)`);
    const weakChapters = chapterAvgs.filter((c) => c.avg < 75).map((c) => `${c.ch} (${c.avg.toFixed(0)}%)`);

    const submittedOrApprovedHw = filteredHw.filter((h) => ['Submitted', 'Under Review', 'Approved', 'Late'].includes(h.status)).length;
    const homeworkCompletionRate = filteredHw.length ? (submittedOrApprovedHw / filteredHw.length) * 100 : 0;

    const totalClassesConducted = filteredProgress.length;
    const totalTeachingHours = filteredProgress.reduce((s, p) => s + p.durationMinutes, 0) / 60;

    const avgRating = (key: 'attentiveness' | 'discipline' | 'participation') =>
      filteredProgress.length ? filteredProgress.reduce((s, p) => s + p[key], 0) / filteredProgress.length : 0;

    const totalRewardPoints = filteredRewards.reduce((s, r) => s + r.totalPoints, 0);
    const maxPossibleRewardPoints = filteredRewards.length * 5;
    const quizEligibleDays = filteredRewards.filter((r) => r.quizEligible).length;

    const privateObservations =
      role === 'teacher'
        ? [
            ...filteredProgress.map((p) => p.privateTeacherRemarks).filter((x): x is string => Boolean(x)),
            ...filteredRewards.map((r) => r.privateRemarks).filter((x): x is string => Boolean(x)),
            ...filteredHw.map((h) => h.privateTeacherNote).filter((x): x is string => Boolean(x)),
          ]
        : undefined;

    return {
      periodLabel: range === 'Exam-Wise' ? `${selectedExam} Exam` : range,
      generatedForRole: role ?? 'student',
      overallAveragePct,
      subjectBreakdown,
      strongChapters,
      weakChapters,
      homeworkCompletionRate,
      totalClassesConducted,
      totalTeachingHours,
      totalRewardPoints,
      maxPossibleRewardPoints,
      quizEligibleDays,
      totalRewardDays: filteredRewards.length,
      avgAttentiveness: avgRating('attentiveness'),
      avgDiscipline: avgRating('discipline'),
      avgParticipation: avgRating('participation'),
      marks: filteredMarks,
      privateObservations,
    };
  }, [inRange, subjects, role, range, selectedExam]);

  if (!role) return null;

  const examOptions = Array.from(new Set(['PT1', 'PT2', 'Half-Yearly', 'PT3', 'Annual', ...mockTests.map((m) => m.examName)]));
  const completedChaptersCount = chapters.filter((c) => c.notesCompleted || c.textbookCompleted).length;

  return (
    <div>
      <PageHeader
        title="Overall Student Academic Report"
        subtitle="Real-time cumulative report computed strictly from actual stored records (marks, homework, progress, rewards & hours)."
        actions={
          <>
            <button className="btn btn-outline no-print" onClick={() => window.print()}>
              <Printer size={15} /> Print Report
            </button>
            <button className="btn btn-primary no-print" onClick={() => exportAcademicReportPdf(summary, subjects)}>
              <Download size={15} /> Export PDF Report
            </button>
          </>
        }
      />

      <div className="card no-print" style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {(['Daily', 'Weekly', 'Monthly', 'Exam-Wise', 'Yearly', 'Overall Cumulative'] as ReportRange[]).map((r) => (
          <button
            key={r}
            className={`btn btn-sm ${range === r ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setRange(r)}
          >
            {r}
          </button>
        ))}
        {range === 'Exam-Wise' && (
          <select className="select" style={{ width: 180, marginLeft: 'auto' }} value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
            {examOptions.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>
        )}
      </div>

      <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
        <div className="stat-card">
          <span className="stat-label">Academic Average</span>
          <span className="stat-value" style={{ color: 'var(--primary)' }}>{summary.overallAveragePct.toFixed(1)}%</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{summary.marks.length} evaluated items</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Homework Completion</span>
          <span className="stat-value" style={{ color: 'var(--emerald)' }}>{summary.homeworkCompletionRate.toFixed(0)}%</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{inRange.filteredHw.length} assignments in period</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Reward Points Earned</span>
          <span className="stat-value" style={{ color: 'var(--violet)' }}>
            {summary.totalRewardPoints} / {summary.maxPossibleRewardPoints}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Quiz unlocked {summary.quizEligibleDays}/{summary.totalRewardDays} days
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Teaching History</span>
          <span className="stat-value">{summary.totalClassesConducted} classes</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {summary.totalTeachingHours.toFixed(1)} hrs • {completedChaptersCount} chapters • {enrichment.length} bonus sessions
          </span>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>
            <BookMarked size={17} /> Subject-Wise Academic Breakdown
          </h3>
          <SimpleBarChart
            data={summary.subjectBreakdown.map((s) => ({
              label: s.subjectName,
              value: s.averagePct,
              subtitle: `${s.count} assessment(s)`,
            }))}
          />
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>Learning Habits & Class Engagement</h3>
          <SimpleBarChart
            maxVal={5}
            unit="/5"
            data={[
              { label: 'Attentiveness', value: summary.avgAttentiveness, color: '#2563EB' },
              { label: 'Discipline', value: summary.avgDiscipline, color: '#059669' },
              { label: 'Class Participation', value: summary.avgParticipation, color: '#7C3AED' },
            ]}
          />
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.65rem' }}>Strong Chapters (&ge; 75%)</h3>
          {summary.strongChapters.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No chapters with &ge;75% evaluated marks in this period yet.</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {summary.strongChapters.map((c) => <Badge key={c} variant="green">{c}</Badge>)}
            </div>
          )}
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.65rem' }}>Chapters Needing Focus (&lt; 75%)</h3>
          {summary.weakChapters.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No weak chapters flagged in stored records.</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {summary.weakChapters.map((c) => <Badge key={c} variant="red">{c}</Badge>)}
            </div>
          )}
        </div>
      </div>

      {role === 'teacher' && summary.privateObservations && summary.privateObservations.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--rose)', background: 'var(--rose-soft)' }}>
          <h3 className="card-title" style={{ color: 'var(--rose)', marginBottom: '0.5rem' }}>
            <Lock size={16} /> Private Teacher Observations (Excluded from Student View)
          </h3>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
            {summary.privateObservations.map((obs, i) => <li key={i}>{obs}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
};
