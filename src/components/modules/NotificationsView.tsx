import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/dataService';
import { AppNotification } from '../../types';
import { Badge, EmptyState, PageHeader, TimestampDisplay } from '../common/UI';

export const NotificationsView: React.FC = () => {
  const { role, navigate, refreshAll, dataRevision } = useApp();
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (role) getNotifications(role).then(setItems);
  }, [role, dataRevision]);

  if (!role) return null;

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <div>
      <PageHeader
        title="Notification Centre"
        subtitle={`Role-filtered in-app alerts (${unreadCount} unread). Ready for Web Push integration in Phase 2.`}
        actions={
          unreadCount > 0 ? (
            <button
              className="btn btn-outline"
              onClick={async () => {
                await markAllNotificationsRead(role);
                await refreshAll();
              }}
            >
              <CheckCheck size={16} /> Mark All Read
            </button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={<Bell size={36} />} title="No notifications" description="Alerts for homework, notes, tests, circulars, and messages appear here." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {items.map((n) => (
            <div
              key={n.id}
              className="card"
              style={{
                borderLeft: `4px solid ${n.read ? 'var(--border)' : 'var(--primary)'}`,
                background: n.read ? 'var(--bg-surface)' : 'var(--primary-soft)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginBottom: 4 }}>
                    <Badge variant={n.read ? 'slate' : 'blue'}>{n.category}</Badge>
                    {!n.read && <Badge variant="amber">Unread</Badge>}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{n.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.2rem 0' }}>{n.message}</div>
                  <TimestampDisplay utcIso={n.createdAt} role={role} />
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={async () => {
                      await markNotificationRead(role, n.id);
                      await refreshAll();
                      navigate(n.linkModule);
                    }}
                  >
                    Open
                  </button>
                  {!n.read && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await markNotificationRead(role, n.id);
                        await refreshAll();
                      }}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
