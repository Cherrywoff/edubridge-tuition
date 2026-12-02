import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getUnifiedMarks, saveCustomAssessment } from '../../services/dataService';
import { UnifiedMarkEntry } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import {
  Badge,
  EmptyState,
  FileAttachmentList,
  PageHeader,
  SimpleBarChart,
  SimpleTrendSvg,
  StatusBadge,
} from '../common/UI';

export const PerformanceView: React.FC = () => {
  const { role, subjects, chapters, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [marks, setMarks] = useState<UnifiedMarkEntry[]>([]);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [assessmentType, setAssessmentType] = useState('Oral / Surprise Test');
  const [maxMarks, setMaxMarks] = useState('20');
  const [marksObtained, setMarksObtained] = useState('18');
  const [teacherFeedback, setTeacherFeedback] = useState('');

  useEffect(() => {
    if (role) getUnifiedMarks(role).then(setMarks);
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

  const subMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = useMemo(
    () =>
      marks.filter((m) => {
        const mSub = subjectFilter === 'ALL' || m.subjectId === subjectFilter;
        const mType = typeFilter === 'ALL' || m.sourceType === typeFilter;
        return mSub && mType;
      }),
    [marks, subjectFilter, typeFilter]
  );

  const overallAvg = filtered.length
    ? filtered.reduce((s, m) => s + m.percentage, 0) / filtered.length
    : 0;

  // 1. Subject-wise
  const subjectData = useMemo(() => {
    return subjects
      .map((s) => {
        const rows = marks.filter((m) => m.subjectId === s.id);
        if (rows.length === 0) return null;
        const avg = rows.reduce((sum, r) => sum + r.percentage, 0) / rows.length;
        return { label: s.name, value: avg, color: s.color, subtitle: `${rows.length} items` };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [subjects, marks]);

  // 2. Assessment-type wise
  const assessmentTypeData = useMemo(() => {
    const types: UnifiedMarkEntry['sourceType'][] = ['Homework', 'Weekly Test', 'Mock Test', 'Quiz', 'Custom Assessment'];
    return types
      .map((t) => {
        const rows = marks.filter((m) => m.sourceType === t);
        if (rows.length === 0) return null;
        const avg = rows.reduce((sum, r) => sum + r.percentage, 0) / rows.length;
        return { label: t, value: avg, color: '#6D28D9', subtitle: `${rows.length} items` };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [marks]);

  // 3. Weekly aggregation
  const weeklyData = useMemo(() => {
    const buckets: Record<string, number[]> = {};
    for (const m of marks) {
      const d = new Date(`${m.date}T12:00:00Z`);
      const weekStart = new Date(d);
      weekStart.setUTCDate(d.getUTCDate() - d.getUTCDay());
      const key = `Wk ${weekStart.toISOString().slice(5, 10)}`;
      buckets[key] = buckets[key] ?? [];
      buckets[key].push(m.percentage);
    }
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, vals]) => ({
        label,
        value: vals.reduce((s, v) => s + v, 0) / vals.length,
        color: '#059669',
        subtitle: `${vals.length} items`,
      }));
  }, [marks]);

  // 4. Monthly aggregation
  const monthlyData = useMemo(() => {
    const buckets: Record<string, number[]> = {};
    for (const m of marks) {
      const key = m.date.slice(0, 7); // YYYY-MM
      buckets[key] = buckets[key] ?? [];
      buckets[key].push(m.percentage);
    }
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, vals]) => ({
        label,
        value: vals.reduce((s, v) => s + v, 0) / vals.length,
        color: '#D97706',
        subtitle: `${vals.length} items`,
      }));
  }, [marks]);

  // 5. Improvement / decline trend
  const trendPoints = useMemo(() => {
    const ordered = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
    return ordered.map((m) => ({ label: m.date.slice(5), value: m.percentage }));
  }, [filtered]);

  const trendDelta =
    trendPoints.length >= 2 ? trendPoints[trendPoints.length - 1].value - trendPoints[0].value : 0;

  if (!role) return null;

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveCustomAssessment(role, {
        title,
        subjectId,
        chapterId,
        date,
        assessmentType,
        maxMarks: Number(maxMarks),
        marksObtained: Number(marksObtained),
        teacherFeedback,
        questionFileIds: [],
        answerFileIds: [],
        evaluationStatus: 'Evaluated',
      });
      setTitle('');
      setTeacherFeedback('');
      setShowAdd(false);
      await refreshAll();
      showToast('Assessment marks recorded.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Student Performance & Centralized Marks"
        subtitle="Unified marks across Homework, Weekly Tests, Mock Exams, Quizzes, and Teacher Assessments."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowAdd((v) => !v)}>
              <Plus size={16} /> Record Assessment Marks
            </button>
          ) : undefined
        }
      />

      {showAdd && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleAddCustom}>
          <h3 style={{ marginTop: 0 }}>Enter Official Assessment Marks</h3>
          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Assessment Title *</label>
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Oral Viva on Trigonometry" />
            </div>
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
          </div>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Assessment Type</label>
              <input className="input" value={assessmentType} onChange={(e) => setAssessmentType(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Marks Obtained</label>
              <input type="number" className="input" min={0} value={marksObtained} onChange={(e) => setMarksObtained(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Maximum Marks</label>
              <input type="number" className="input" min={1} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Teacher Feedback</label>
            <input className="input" value={teacherFeedback} onChange={(e) => setTeacherFeedback(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Marks</button>
          </div>
        </form>
      )}

      {/* KPI Summary */}
      <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
        <div className="stat-card">
          <span className="stat-label">Overall Average</span>
          <span className="stat-value" style={{ color: 'var(--primary)' }}>{overallAvg.toFixed(1)}%</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Across {filtered.length} filtered assessments</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Score Trajectory (First → Latest)</span>
          <span className="stat-value" style={{ color: trendDelta >= 0 ? 'var(--emerald)' : 'var(--rose)' }}>
            {trendDelta >= 0 ? `+${trendDelta.toFixed(1)}%` : `${trendDelta.toFixed(1)}%`}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {trendDelta >= 0 ? 'Improvement over time' : 'Needs targeted revision'}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Data Entry Permission</span>
          <span style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: 4 }}>
            {role === 'teacher' ? 'Teacher Edit Enabled' : 'Read-Only Student View'}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Only teacher can enter official marks</span>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>1. Subject-Wise Performance</h3>
          <SimpleBarChart data={subjectData} />
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>2. Assessment-Wise Performance</h3>
          <SimpleBarChart data={assessmentTypeData} />
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>3. Weekly Performance</h3>
          <SimpleBarChart data={weeklyData} />
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>4. Monthly Performance</h3>
          <SimpleBarChart data={monthlyData} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>5. Improvement / Decline Over Time</h3>
        <SimpleTrendSvg points={trendPoints} />
      </div>

      {/* Filters & Centralized Table */}
      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <select className="select" style={{ width: 200 }} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="select" style={{ width: 220 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="ALL">All Assessment Types</option>
          <option value="Homework">Homework</option>
          <option value="Weekly Test">Weekly Test</option>
          <option value="Mock Test">Mock Test</option>
          <option value="Quiz">Quiz</option>
          <option value="Custom Assessment">Custom Assessment</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<BarChart3 size={36} />} title="No marks recorded for this filter" description="Evaluated homework, tests, quizzes, and assessments appear here." />
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Subject & Chapter</th>
                <th>Assessment</th>
                <th>Type</th>
                <th>Score</th>
                <th>Status</th>
                <th>Feedback & Files</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={`${m.sourceType}-${m.id}`}>
                  <td>{formatShortDate(m.date)}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{subMap.get(m.subjectId)?.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{m.chapterLabel}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{m.title}</td>
                  <td><Badge variant="violet">{m.sourceType}</Badge></td>
                  <td>
                    <strong>{m.marksObtained}/{m.maxMarks}</strong> ({m.percentage}%)
                  </td>
                  <td><StatusBadge status={m.evaluationStatus} /></td>
                  <td>
                    <div style={{ fontSize: '0.84rem' }}>{m.teacherFeedback || '—'}</div>
                    <FileAttachmentList fileIds={[...m.questionFileIds, ...m.answerFileIds]} filesMap={filesMap} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
