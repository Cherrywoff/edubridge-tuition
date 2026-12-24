import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gamepad2,
  Gift,
  HardDrive,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquare,
  Newspaper,
  Presentation,
  RefreshCw,
  ScrollText,
  Settings,
  Sparkles,
  TrendingUp,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ModuleKey } from '../../types';
import { canAccessModule } from '../../services/permissions';
import { DUBAI_TZ, INDIA_TZ, formatFileSize, formatInTz } from '../../utils/time';
import { BirthdayCelebration } from '../common/BirthdayCelebration';
import { ChristmasDecor, isChristmasSeason } from '../common/ChristmasDecor';
import { requestAppPermissionsOnLogin } from '../../services/notificationsSound';

interface NavEntry {
  key: ModuleKey;
  label: string;
  icon: React.ReactNode;
  group: string;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    role,
    authMode,
    cloudUser,
    cloudState,
    activeModule,
    navigate,
    logout,
    loginAs,
    unreadNotifs,
    unreadChats,
    storageStats,
    lastSyncedAt,
    refreshAll,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [teacherChristmasPreview, setTeacherChristmasPreview] = useState(false);
  const [testGiftTrigger, setTestGiftTrigger] = useState(0);

  // Live ticking clock synced every second for India (IST) and Dubai (GST)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!role) return null;

  const navItems: NavEntry[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, group: 'Overview' },
    { key: 'live-classes', label: 'Live Classes (Meet)', icon: <Video size={18} />, group: 'Overview' },
    { key: 'timetable', label: 'Timetable', icon: <Calendar size={18} />, group: 'Overview' },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={18} />, group: 'Overview', badge: unreadNotifs },
    { key: 'chat', label: 'Chat & Doubts', icon: <MessageSquare size={18} />, group: 'Overview', badge: unreadChats },

    { key: 'school-updates', label: 'School Updates', icon: <Newspaper size={18} />, group: 'Study Material' },
    { key: 'textbooks', label: 'Digital Textbooks', icon: <BookOpen size={18} />, group: 'Study Material' },
    { key: 'lesson-notes', label: 'Lesson Notes', icon: <FileText size={18} />, group: 'Study Material' },
    { key: 'revision-library', label: 'Revision Library', icon: <Sparkles size={18} />, group: 'Study Material' },
    { key: 'enrichment', label: 'Extra & Life-Skills', icon: <Lightbulb size={18} />, group: 'Study Material' },
    { key: 'presentations', label: 'Presentations', icon: <Presentation size={18} />, group: 'Study Material' },
    { key: 'class-summaries', label: 'Class Summary', icon: <ScrollText size={18} />, group: 'Study Material' },

    { key: 'homework', label: 'Daily Homework', icon: <CheckSquare size={18} />, group: 'Assessments' },
    { key: 'weekly-tests', label: 'Weekly Tests', icon: <ClipboardList size={18} />, group: 'Assessments' },
    { key: 'model-papers', label: 'Exam Model Papers', icon: <FolderKanban size={18} />, group: 'Assessments' },
    { key: 'mock-tests', label: 'Mock Tests', icon: <FileSpreadsheet size={18} />, group: 'Assessments' },
    { key: 'rewards', label: 'Reward Points', icon: <Award size={18} />, group: 'Rewards & Quizzes' },
    { key: 'quizzes', label: 'Daily Quiz Centre', icon: <Gamepad2 size={18} />, group: 'Rewards & Quizzes' },

    { key: 'performance', label: 'Marks & Performance', icon: <BarChart3 size={18} />, group: 'Analytics & Records' },
    { key: 'progress', label: 'Class Progress', icon: <TrendingUp size={18} />, group: 'Analytics & Records' },
    { key: 'reports', label: 'Academic Report', icon: <BookMarked size={18} />, group: 'Analytics & Records' },
    { key: 'student-profile', label: 'Student Vault & Birthday', icon: <UserCheck size={18} />, group: 'Teacher Admin' },
    { key: 'fees', label: 'Fee Management', icon: <CreditCard size={18} />, group: 'Teacher Admin' },
    { key: 'activity-logs', label: 'Activity Logs', icon: <Activity size={18} />, group: 'Teacher Admin' },
    { key: 'settings', label: 'Backup & Settings', icon: <Settings size={18} />, group: 'System' },
  ];

  const allowedItems = navItems.filter((item) => canAccessModule(role, item.key));
  const groups = Array.from(new Set(allowedItems.map((i) => i.group)));

  const handleNav = (key: ModuleKey) => {
    navigate(key);
    setSidebarOpen(false);
  };

  const dubaiClock = formatInTz(now, DUBAI_TZ, true);
  const indiaClock = formatInTz(now, INDIA_TZ, true);
  const syncedClock = lastSyncedAt
    ? formatInTz(lastSyncedAt, role === 'teacher' ? INDIA_TZ : DUBAI_TZ, true)
    : 'Syncing...';

  const mobileTabs: { key: ModuleKey; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Home', icon: <LayoutDashboard size={18} /> },
    { key: 'homework', label: 'Homework', icon: <CheckSquare size={18} /> },
    { key: 'textbooks', label: 'Textbooks', icon: <BookOpen size={18} /> },
    { key: 'live-classes', label: 'Meet', icon: <Video size={18} /> },
    { key: 'chat', label: 'Chat', icon: <MessageSquare size={18} /> },
  ];

  return (
    <div className={`app-shell role-${role}`}>
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main Navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <BookOpen size={20} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>
              EduBridge {isChristmasSeason(now) ? '🎄' : ''}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {role === 'teacher' ? 'Teacher Portal (India)' : 'Class 6 Portal (IHS Dubai)'}
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close Menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {groups.map((grp) => (
            <div key={grp}>
              <div className="nav-group-label">{grp}</div>
              {allowedItems
                .filter((i) => i.group === grp)
                .map((item) => (
                  <button
                    key={item.key}
                    className={`nav-item ${activeModule === item.key ? 'active' : ''}`}
                    onClick={() => handleNav(item.key)}
                  >
                    <span className="nav-item-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? <span className="nav-badge">{item.badge}</span> : null}
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.78rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
            <HardDrive size={14} />
            <span>
              Local IndexedDB: <strong>{formatFileSize(storageStats.filesBytes)}</strong> ({storageStats.totalFiles} files)
            </span>
          </div>
          {storageStats.nearCapacity && (
            <div style={{ color: 'var(--rose)', fontWeight: 600, marginBottom: '0.45rem' }}>
              Warning: Local storage approaching capacity ({storageStats.percentUsed}%). Export a backup soon.
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {authMode !== 'cloud' && (
              <button
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                onClick={() => loginAs(role === 'teacher' ? 'student' : 'teacher')}
                title="Switch Local Role"
              >
                <RefreshCw size={13} /> {role === 'teacher' ? 'Student View' : 'Teacher View'}
              </button>
            )}
            <button className="btn btn-ghost btn-sm" style={authMode === 'cloud' ? { flex: 1 } : undefined} onClick={logout} title="Sign Out">
              <LogOut size={14} /> {authMode === 'cloud' ? 'Sign Out' : ''}
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <ChristmasDecor
          role={role}
          teacherPreviewTheme={teacherChristmasPreview}
          forceOpenGift={testGiftTrigger}
        />
        <div className="demo-strip no-print">
          <span>
            {authMode === 'cloud' ? (
              cloudState.schemaReady ? (
                <>
                  <strong>LIVE CLOUD SYNCED</strong> — Signed in as <code>{cloudUser?.fullName || cloudUser?.username}</code> (auto-sync active)
                </>
              ) : (
                <>
                  <strong>CLOUD SETUP STEP NEEDED:</strong> Run <code>supabase/schema.sql</code> in Supabase SQL Editor to enable cloud sync.
                </>
              )
            ) : (
              <>
                <strong>OFFLINE LOCAL MODE</strong> — Saved in IndexedDB on this device. Sign in with Cloud Sync for India ↔ Dubai updates.
              </>
            )}
          </span>
          <span style={{ fontWeight: 600 }}>
            {role === 'teacher' ? `🇮🇳 IST: ${indiaClock} | 🇦🇪 Dubai: ${dubaiClock}` : `🇦🇪 Dubai Time: ${dubaiClock}`}
          </span>
        </div>

        <header className="topbar no-print">
          <div className="topbar-left">
            <button
              className="btn btn-outline btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Navigation"
            >
              <Menu size={18} />
            </button>
            <span className={`badge ${role === 'teacher' ? 'badge-blue' : 'badge-green'}`}>
              {role === 'teacher'
                ? `Teacher — ${cloudUser?.fullName || 'Radheya'} (Full Control)`
                : `Student — ${cloudUser?.fullName || 'Rudra'} (IHS Dubai)`}
            </span>
          </div>

          <div className="topbar-right">
            {role === 'teacher' && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{
                    background: 'linear-gradient(135deg, #B91C1C, #15803D)',
                    color: '#FEF3C7',
                    border: '1px solid rgba(251, 191, 36, 0.55)',
                    fontWeight: 700,
                  }}
                  onClick={() => setTestGiftTrigger((n) => n + 1)}
                  title="Teacher-only: Test the Christmas Mystery Gift popup"
                >
                  <Gift size={14} /> Test Mystery Gift
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setTeacherChristmasPreview((v) => !v)}
                  title="Teacher-only: Preview full 25 Dec Christmas theme"
                >
                  <span>{teacherChristmasPreview ? '🎄 Exit X-Mas Preview' : '🎄 Preview X-Mas'}</span>
                </button>
              </>
            )}
            {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
              <button
                className="btn btn-primary btn-sm"
                onClick={async () => {
                  await requestAppPermissionsOnLogin();
                  refreshAll();
                }}
              >
                <Bell size={14} /> Enable Alerts &amp; Camera
              </button>
            )}
            <button
              className="btn btn-outline btn-sm"
              onClick={() => refreshAll()}
              title={`Auto-refreshes every 10s (Last synced: ${syncedClock})`}
            >
              <RefreshCw size={14} />
              <span>Sync: {syncedClock}</span>
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => handleNav('notifications')}>
              <Bell size={15} />
              <span>Alerts</span>
              {unreadNotifs > 0 && <span className="nav-badge">{unreadNotifs}</span>}
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => handleNav('chat')}>
              <MessageSquare size={15} />
              <span>Chat</span>
              {unreadChats > 0 && <span className="nav-badge">{unreadChats}</span>}
            </button>
            {authMode !== 'cloud' && (
              <button
                className="btn btn-outline btn-sm"
                onClick={() => loginAs(role === 'teacher' ? 'student' : 'teacher')}
              >
                Switch to {role === 'teacher' ? 'Student' : 'Teacher'}
              </button>
            )}
          </div>
        </header>

        <main className="content-container">
          <BirthdayCelebration />
          {children}
        </main>
      </div>

      <nav className="mobile-bottom-nav no-print" aria-label="Quick Mobile Navigation">
        {mobileTabs.map((t) => (
          <button
            key={t.key}
            className={`mobile-bottom-btn ${activeModule === t.key ? 'active' : ''}`}
            onClick={() => handleNav(t.key)}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
