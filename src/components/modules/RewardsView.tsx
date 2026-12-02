import React, { useEffect, useState } from 'react';
import { Award, Lock, Plus, Unlock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRewards, saveDailyReward } from '../../services/dataService';
import { DailyReward } from '../../types';
import { DUBAI_TZ, formatShortDate, todayDateInTz } from '../../utils/time';
import { Badge, EmptyState, PageHeader } from '../common/UI';

export const RewardsView: React.FC = () => {
  const { role, subjects, navigate, refreshAll, showToast, dataRevision } = useApp();
  const [rewards, setRewards] = useState<DailyReward[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [date, setDate] = useState(todayDateInTz(DUBAI_TZ));
  const [subjectId, setSubjectId] = useState('');
  const [homeworkPoints, setHomeworkPoints] = useState(2);
  const [disciplinePoints, setDisciplinePoints] = useState(2);
  const [participationPoints, setParticipationPoints] = useState(1);
  const [hwReason, setHwReason] = useState('');
  const [discReason, setDiscReason] = useState('');
  const [partReason, setPartReason] = useState('');
  const [privateRemarks, setPrivateRemarks] = useState('');

  useEffect(() => {
    if (role) getRewards(role).then(setRewards);
  }, [role, dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));
  const calculatedTotal = homeworkPoints + disciplinePoints + participationPoints;
  const calculatedEligible = calculatedTotal >= 4;

  const totalEarned = rewards.reduce((s, r) => s + r.totalPoints, 0);
  const maxPossible = rewards.length * 5;
  const eligibleDays = rewards.filter((r) => r.quizEligible).length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveDailyReward(role, {
        date,
        subjectId,
        homeworkPoints,
        disciplinePoints,
        participationPoints,
        reasons: {
          homework: hwReason || 'Evaluated by teacher',
          discipline: discReason || 'Evaluated by teacher',
          participation: partReason || 'Evaluated by teacher',
        },
        privateRemarks,
      });
      setHwReason('');
      setDiscReason('');
      setPartReason('');
      setPrivateRemarks('');
      setShowForm(false);
      await refreshAll();
      showToast(`Saved ${calculatedTotal}/5 points (${calculatedEligible ? 'Quiz Unlocked' : 'Quiz Locked'}).`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Reward Points & Daily Quiz Eligibility"
        subtitle="Maximum 5 points per class (Homework 2 + Attentiveness & Discipline 2 + Participation 1). Score ≥ 4/5 unlocks the Daily Quiz."
        actions={
          role === 'teacher' ? (
            <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={16} /> Award / Edit Daily Points
            </button>
          ) : undefined
        }
      />

      <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
        <div className="stat-card">
          <span className="stat-label">Cumulative Points</span>
          <span className="stat-value" style={{ color: 'var(--primary)' }}>
            {totalEarned} / {maxPossible}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{rewards.length} recorded classes</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Quiz Eligibility Rate</span>
          <span className="stat-value" style={{ color: 'var(--emerald)' }}>
            {eligibleDays} / {rewards.length} days
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Strictly requires ≥ 4/5 points</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Point Breakdown Rule</span>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            HW: max 2 • Discipline: max 2 • Participation: max 1
          </span>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => navigate('quizzes')}>
            Open Daily Quiz Centre
          </button>
        </div>
      </div>

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem', borderColor: 'var(--primary)' }} onSubmit={handleSave}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0 }}>Award Daily 5-Point Score</h3>
            <Badge variant={calculatedEligible ? 'green' : 'red'}>
              Auto Total: {calculatedTotal} / 5 — {calculatedEligible ? 'QUIZ ELIGIBLE (≥4)' : 'NOT ELIGIBLE (<4)'}
            </Badge>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Class Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Homework Completion (0–2)</label>
              <select className="select" value={homeworkPoints} onChange={(e) => setHomeworkPoints(Number(e.target.value))}>
                <option value={2}>2 / 2 — Complete & On Time</option>
                <option value={1}>1 / 2 — Partial / Late</option>
                <option value={0}>0 / 2 — Incomplete</option>
              </select>
              <input className="input" placeholder="Reason for homework score..." value={hwReason} onChange={(e) => setHwReason(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Attentiveness & Discipline (0–2)</label>
              <select className="select" value={disciplinePoints} onChange={(e) => setDisciplinePoints(Number(e.target.value))}>
                <option value={2}>2 / 2 — Attentive & Disciplined</option>
                <option value={1}>1 / 2 — Needs Minor Reminders</option>
                <option value={0}>0 / 2 — Distracted / Disruptive</option>
              </select>
              <input className="input" placeholder="Reason for discipline score..." value={discReason} onChange={(e) => setDiscReason(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Class Performance & Participation (0–1)</label>
              <select className="select" value={participationPoints} onChange={(e) => setParticipationPoints(Number(e.target.value))}>
                <option value={1}>1 / 1 — Active Participation</option>
                <option value={0}>0 / 1 — Passive / Unresponsive</option>
              </select>
              <input className="input" placeholder="Reason for participation score..." value={partReason} onChange={(e) => setPartReason(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Private Teacher Remarks (Hidden from Student)</label>
            <input className="input" value={privateRemarks} onChange={(e) => setPrivateRemarks(e.target.value)} placeholder="Internal note..." />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Daily Reward Score</button>
          </div>
        </form>
      )}

      {rewards.length === 0 ? (
        <EmptyState icon={<Award size={36} />} title="No daily reward records yet" description="Teacher awards daily 5-point scores after each Google Meet session." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {rewards.map((r) => (
            <div key={r.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: '0.65rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.05rem' }}>{formatShortDate(r.date)}</strong>
                  <Badge variant="blue">{subMap.get(r.subjectId)?.name}</Badge>
                  <Badge variant={r.quizEligible ? 'green' : 'red'}>
                    {r.quizEligible ? <><Unlock size={12} /> {r.totalPoints}/5 — Quiz Unlocked</> : <><Lock size={12} /> {r.totalPoints}/5 — Quiz Locked</>}
                  </Badge>
                  <span className="star-row" title={`${r.totalPoints} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} style={{ opacity: n <= r.totalPoints ? 1 : 0.25 }} aria-hidden="true">
                        ⭐
                      </span>
                    ))}
                  </span>
                </div>
                {role === 'teacher' && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setDate(r.date);
                      setSubjectId(r.subjectId);
                      setHomeworkPoints(r.homeworkPoints);
                      setDisciplinePoints(r.disciplinePoints);
                      setParticipationPoints(r.participationPoints);
                      setHwReason(r.reasons.homework);
                      setDiscReason(r.reasons.discipline);
                      setPartReason(r.reasons.participation);
                      setPrivateRemarks(r.privateRemarks ?? '');
                      setShowForm(true);
                    }}
                  >
                    Edit Score
                  </button>
                )}
              </div>

              <div className="grid-3">
                <div style={{ padding: '0.65rem', background: 'var(--bg-app)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>HOMEWORK COMPLETION</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{r.homeworkPoints} / 2</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{r.reasons.homework}</div>
                </div>
                <div style={{ padding: '0.65rem', background: 'var(--bg-app)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>ATTENTIVENESS & DISCIPLINE</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{r.disciplinePoints} / 2</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{r.reasons.discipline}</div>
                </div>
                <div style={{ padding: '0.65rem', background: 'var(--bg-app)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>CLASS PARTICIPATION</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{r.participationPoints} / 1</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{r.reasons.participation}</div>
                </div>
              </div>

              {role === 'teacher' && r.privateRemarks && (
                <div style={{ marginTop: '0.55rem', fontSize: '0.82rem', color: 'var(--rose)' }}>
                  <strong>Private Teacher Remark (Hidden from Student):</strong> {r.privateRemarks}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
