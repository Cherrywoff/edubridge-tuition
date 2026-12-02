import React, { useEffect, useState } from 'react';
import { Activity, Lock, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getActivityLogs } from '../../services/dataService';
import { ActivityLog } from '../../types';
import { formatDualTime } from '../../utils/time';
import { Badge, EmptyState, PageHeader } from '../common/UI';

export const ActivityLogsView: React.FC = () => {
  const { role, dataRevision } = useApp();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('ALL');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!role) return;
    getActivityLogs(role)
      .then((data) => {
        setLogs(data);
        setError(null);
      })
      .catch((err) => setError((err as Error).message));
  }, [role, dataRevision]);

  if (error || role !== 'teacher') {
    return (
      <EmptyState
        icon={<Lock size={36} color="var(--rose)" />}
        title="Teacher-Only Access"
        description={error || 'Activity logs are restricted to the Teacher account.'}
      />
    );
  }

  const filtered = logs.filter((l) => {
    const mActor = actorFilter === 'ALL' || l.actorRole === actorFilter;
    const q = search.toLowerCase();
    const mQ =
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.category.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q);
    return mActor && mQ;
  });

  return (
    <div>
      <PageHeader
        title="Timestamps & Immutable Activity Logs"
        subtitle="Audit trail of uploads, submissions, approvals, marks, points, timetable updates, and messages. Stored in UTC and displayed in both India (IST) and Dubai (GST)."
      />

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
          <input className="input" style={{ paddingLeft: '2rem' }} placeholder="Search activity logs..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ width: 200 }} value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}>
          <option value="ALL">All Actors</option>
          <option value="teacher">Teacher (India)</option>
          <option value="student">Student (IHS Dubai)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Activity size={36} />} title="No activity logs match" description="Actions performed in the app are automatically logged here." />
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>India Time (Asia/Kolkata)</th>
                <th>Dubai Time (Asia/Dubai)</th>
                <th>Actor</th>
                <th>Category</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => {
                const dual = formatDualTime(l.timestampUtc);
                return (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>{dual.india}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>{dual.dubai}</td>
                    <td>
                      <Badge variant={l.actorRole === 'teacher' ? 'blue' : 'green'}>
                        {l.actorName}
                      </Badge>
                    </td>
                    <td><Badge variant="slate">{l.category}</Badge></td>
                    <td style={{ fontWeight: 600 }}>{l.action}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{l.details}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
