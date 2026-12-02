import React from 'react';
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

export function App() {
  return (
    <AppProvider>
      <ActiveWorkspace />
    </AppProvider>
  );
}

export default App;
