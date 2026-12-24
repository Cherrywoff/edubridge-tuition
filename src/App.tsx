import React, { Component, ErrorInfo, ReactNode, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { canAccessModule } from './services/permissions';
import { LoginScreen } from './components/layout/LoginScreen';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/modules/DashboardView';
import { SchoolUpdatesView } from './components/modules/SchoolUpdatesView';
import { TextbookLibraryView } from './components/modules/TextbookLibraryView';
import { LessonNotesView } from './components/modules/LessonNotesView';
import { RevisionLibraryView } from './components/modules/RevisionLibraryView';
import { HomeworkView } from './components/modules/HomeworkView';
import { WeeklyTestsView } from './components/modules/WeeklyTestsView';
import { ModelPapersView } from './components/modules/ModelPapersView';
import { MockTestsView } from './components/modules/MockTestsView';
import { ClassSummaryView } from './components/modules/ClassSummaryView';
import { RewardsView } from './components/modules/RewardsView';
import { QuizCentreView } from './components/modules/QuizCentreView';
import { LiveClassesView } from './components/modules/LiveClassesView';
import { ChatView } from './components/modules/ChatView';
import { PresentationsView } from './components/modules/PresentationsView';
import { TimetableView } from './components/modules/TimetableView';
import { PerformanceView } from './components/modules/PerformanceView';
import { ProgressView } from './components/modules/ProgressView';
import { ReportsView } from './components/modules/ReportsView';
import { NotificationsView } from './components/modules/NotificationsView';
import { ActivityLogsView } from './components/modules/ActivityLogsView';
import { FeeManagementView } from './components/modules/FeeManagementView';
import { SettingsBackupView } from './components/modules/SettingsBackupView';
import { EnrichmentView } from './components/modules/EnrichmentView';
import { StudentProfileVaultView } from './components/modules/StudentProfileVaultView';
import { EmptyState } from './components/common/UI';
import { Lock } from 'lucide-react';

const ActiveWorkspace: React.FC = () => {
  const { ready, role, activeModule } = useApp();

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Initializing VidyaBridge local IndexedDB database...
      </div>
    );
  }

  if (!role) {
    return <LoginScreen />;
  }

  const renderModule = () => {
    if (!canAccessModule(role, activeModule)) {
      return (
        <EmptyState
          icon={<Lock size={36} color="var(--rose)" />}
          title="Access Denied"
          description="You do not have permission to view this teacher-only section."
        />
      );
    }

    switch (activeModule) {
      case 'dashboard':
        return <DashboardView />;
      case 'school-updates':
        return <SchoolUpdatesView />;
      case 'textbooks':
        return <TextbookLibraryView />;
      case 'lesson-notes':
        return <LessonNotesView />;
      case 'revision-library':
        return <RevisionLibraryView />;
      case 'enrichment':
        return <EnrichmentView />;
      case 'homework':
        return <HomeworkView />;
      case 'weekly-tests':
        return <WeeklyTestsView />;
      case 'model-papers':
        return <ModelPapersView />;
      case 'mock-tests':
        return <MockTestsView />;
      case 'class-summaries':
        return <ClassSummaryView />;
      case 'rewards':
        return <RewardsView />;
      case 'quizzes':
        return <QuizCentreView />;
      case 'live-classes':
        return <LiveClassesView />;
      case 'chat':
        return <ChatView />;
      case 'presentations':
        return <PresentationsView />;
      case 'timetable':
        return <TimetableView />;
      case 'performance':
        return <PerformanceView />;
      case 'progress':
        return <ProgressView />;
      case 'reports':
        return <ReportsView />;
      case 'notifications':
        return <NotificationsView />;
      case 'activity-logs':
        return <ActivityLogsView />;
      case 'fees':
        return <FeeManagementView />;
      case 'student-profile':
        return <StudentProfileVaultView />;
      case 'settings':
        return <SettingsBackupView />;
      default:
        return <DashboardView />;
    }
  };

  return <AppShell>{renderModule()}</AppShell>;
};

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: err?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('EduBridge ErrorBoundary caught:', error, info);
  }

  private handleClearAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache clear errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#0B1120',
            color: '#F8FAFC',
            padding: '1.5rem',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div style={{ maxWidth: 460, background: '#111827', border: '1px solid #334155', borderRadius: 14, padding: '1.5rem' }}>
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.2rem' }}>EduBridge Recovery</h2>
            <p style={{ margin: '0 0 1rem', color: '#94A3B8', fontSize: '0.9rem' }}>
              Something interrupted the app startup ({this.state.errorMessage}). Tap below to clear stale cache and reopen cleanly.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{ padding: '0.55rem 1rem', borderRadius: 8, border: '1px solid #475569', background: '#1E293B', color: '#F8FAFC', cursor: 'pointer' }}
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={this.handleClearAndReload}
                style={{ padding: '0.55rem 1rem', borderRadius: 8, border: 'none', background: '#2563EB', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
              >
                Clear Cache &amp; Reopen
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  useEffect(() => {
    (window as unknown as { __EDUBRIDGE_MOUNTED__?: boolean }).__EDUBRIDGE_MOUNTED__ = true;
  }, []);

  return (
    <AppErrorBoundary>
      <AppProvider>
        <ActiveWorkspace />
      </AppProvider>
    </AppErrorBoundary>
  );
}

export default App;
