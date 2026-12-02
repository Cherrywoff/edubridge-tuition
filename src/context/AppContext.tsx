import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Chapter, ModuleKey, StoredFile, Subject, UserRole } from '../types';
import { exportFullBackup, getStorageStats } from '../services/db';
import { ensureDemoDataSeeded } from '../services/seedData';
import { canAccessModule } from '../services/permissions';
import {
  BirthdayStatus,
  getAllFilesMap,
  getBirthdayStatus,
  getChapters,
  getMessages,
  getNotifications,
  getSubjects,
} from '../services/dataService';
import {
  CloudUserProfile,
  getCurrentCloudProfile,
  isSupabaseConfigured,
  signInCloud,
  signOutCloud,
  signUpCloud,
} from '../services/supabaseClient';
import {
  CloudSyncState,
  getCloudSyncState,
  pullAllFromCloud,
  setCloudSyncContext,
  subscribeToCloudChanges,
  wipeAcademicYearData,
} from '../services/cloudSync';

interface ToastMessage {
  id: string;
  text: string;
  type: 'info' | 'success' | 'error';
}

interface StorageStats {
  totalFiles: number;
  filesBytes: number;
  quotaBytes: number | null;
  usageBytes: number | null;
  percentUsed: number | null;
  nearCapacity: boolean;
}

interface AppContextValue {
  ready: boolean;
  role: UserRole | null;
  authMode: 'cloud' | 'offline' | null;
  cloudUser: CloudUserProfile | null;
  cloudConfigured: boolean;
  cloudState: CloudSyncState;
  activeModule: ModuleKey;
  subjects: Subject[];
  chapters: Chapter[];
  filesMap: Record<string, StoredFile>;
  unreadNotifs: number;
  unreadChats: number;
  storageStats: StorageStats;
  birthdayStatus: BirthdayStatus;
  lastSyncedAt: string | null;
  dataRevision: number;
  loginAs: (role: UserRole) => void;
  loginCloud: (email: string, password: string) => Promise<void>;
  registerCloud: (
    email: string,
    password: string,
    role: UserRole,
    fullName: string
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  navigate: (module: ModuleKey) => void;
  refreshAll: () => Promise<void>;
  resetDemo: () => Promise<void>;
  startNewAcademicYear: (keepSubjectsAndProfile: boolean) => Promise<void>;
  showToast: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const SESSION_ROLE_KEY = 'edubridge_demo_role';
const SYNC_CHANNEL_NAME = 'edubridge_live_sync';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUserProfile | null>(null);
  const [authMode, setAuthMode] = useState<'cloud' | 'offline' | null>(null);
  const [cloudState, setCloudState] = useState<CloudSyncState>(() => getCloudSyncState());
  const [role, setRole] = useState<UserRole | null>(() => {
    const saved = sessionStorage.getItem(SESSION_ROLE_KEY) || localStorage.getItem(SESSION_ROLE_KEY);
    return saved === 'teacher' || saved === 'student' ? saved : null;
  });
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [filesMap, setFilesMap] = useState<Record<string, StoredFile>>({});
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadChats, setUnreadChats] = useState(0);
  const [storageStats, setStorageStats] = useState<StorageStats>({
    totalFiles: 0,
    filesBytes: 0,
    quotaBytes: null,
    usageBytes: null,
    percentUsed: null,
    nearCapacity: false,
  });
  const [birthdayStatus, setBirthdayStatus] = useState<BirthdayStatus>({
    isBirthdayToday: false,
    isPreviewActive: false,
    studentName: 'Student',
    turningAge: null,
    daysUntilBirthday: null,
    wishMessage: '',
    dateOfBirth: null,
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [dataRevision, setDataRevision] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshAll = useCallback(
    async (broadcast = false) => {
      if (authMode === 'cloud' && role) {
        try {
          await pullAllFromCloud();
        } catch {
          // Continue with local IndexedDB cache if offline
        }
        setCloudState(getCloudSyncState());
      }

      const [subs, chs, fMap, stats, bday] = await Promise.all([
        getSubjects(),
        getChapters(),
        getAllFilesMap(),
        getStorageStats(),
        getBirthdayStatus(role ?? 'student'),
      ]);
      setSubjects(subs);
      setChapters(chs);
      setFilesMap(fMap);
      setStorageStats(stats);
      setBirthdayStatus(bday);

      if (role) {
        const [notifs, msgs] = await Promise.all([getNotifications(role), getMessages()]);
        setUnreadNotifs(notifs.filter((n) => !n.read).length);
        setUnreadChats(
          msgs.filter((m) => (role === 'teacher' ? !m.readByTeacher : !m.readByStudent)).length
        );
      }
      setLastSyncedAt(new Date().toISOString());
      setDataRevision((r) => r + 1);

      if (broadcast && typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
          ch.postMessage({ type: 'refresh', at: Date.now() });
          ch.close();
        } catch {
          // Ignore BroadcastChannel errors
        }
      }
    },
    [role, authMode]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await ensureDemoDataSeeded(false, false);

        if (isSupabaseConfigured()) {
          try {
            const profile = await getCurrentCloudProfile();
            if (profile) {
              setCloudUser(profile);
              setRole(profile.role);
              setAuthMode('cloud');
              setCloudSyncContext(true, profile.role);
              await pullAllFromCloud();
              setCloudState(getCloudSyncState());
            } else if (role) {
              setAuthMode('offline');
              setCloudSyncContext(false, role);
            }
          } catch (err) {
            if ((err as Error).message === 'SUPABASE_SCHEMA_MISSING') {
              setCloudState({
                connected: true,
                schemaReady: false,
                schemaError: 'Run supabase/schema.sql in Supabase SQL Editor to initialize cloud tables.',
                lastCloudSyncAt: null,
              });
            }
          }
        } else if (role) {
          setAuthMode('offline');
          setCloudSyncContext(false, role);
        }

        await refreshAll(false);
      } catch (err) {
        console.error(err);
        showToast('Failed to initialize local IndexedDB storage.', 'error');
      } finally {
        setReady(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      refreshAll(false);
    }, 15000);

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshAll(false);
      }
    };
    window.addEventListener('focus', onVisibleOrFocus);
    document.addEventListener('visibilitychange', onVisibleOrFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = () => {
          refreshAll(false);
        };
      } catch {
        channel = null;
      }
    }

    const unsubscribeRealtime =
      authMode === 'cloud'
        ? subscribeToCloudChanges(() => {
            refreshAll(false);
          })
        : () => undefined;

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onVisibleOrFocus);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
      channel?.close();
      unsubscribeRealtime();
    };
  }, [refreshAll, authMode]);

  const loginAs = useCallback(
    (nextRole: UserRole) => {
      localStorage.setItem(SESSION_ROLE_KEY, nextRole);
      sessionStorage.setItem(SESSION_ROLE_KEY, nextRole);
      setCloudUser(null);
      setAuthMode('offline');
      setCloudSyncContext(false, nextRole);
      setRole(nextRole);
      setActiveModule('dashboard');
      showToast(
        nextRole === 'teacher'
          ? 'Signed into Offline Teacher Mode (India IST + Dubai GST)'
          : 'Signed into Offline Student Mode (IHS Dubai Tablet View)',
        'success'
      );
    },
    [showToast]
  );

  const loginCloud = useCallback(
    async (email: string, password: string) => {
      const profile = await signInCloud(email, password);
      setCloudUser(profile);
      setRole(profile.role);
      setAuthMode('cloud');
      setCloudSyncContext(true, profile.role);
      setActiveModule('dashboard');
      await pullAllFromCloud();
      setCloudState(getCloudSyncState());
      await refreshAll(false);
      showToast(`Signed in as ${profile.role === 'teacher' ? 'Teacher' : 'Student'} (${profile.email})`, 'success');
    },
    [refreshAll, showToast]
  );

  const registerCloud = useCallback(
    async (email: string, password: string, nextRole: UserRole, fullName: string) => {
      const res = await signUpCloud(email, password, nextRole, fullName);
      if (res.profile) {
        setCloudUser(res.profile);
        setRole(res.profile.role);
        setAuthMode('cloud');
        setCloudSyncContext(true, res.profile.role);
        setActiveModule('dashboard');
        await pullAllFromCloud();
        setCloudState(getCloudSyncState());
        await refreshAll(false);
        showToast(`Account created & synced (${res.profile.email})`, 'success');
      }
      return { needsEmailConfirmation: res.needsEmailConfirmation };
    },
    [refreshAll, showToast]
  );

  const logout = useCallback(async () => {
    localStorage.removeItem(SESSION_ROLE_KEY);
    sessionStorage.removeItem(SESSION_ROLE_KEY);
    setCloudSyncContext(false, null);
    if (authMode === 'cloud') {
      await signOutCloud();
    }
    setCloudUser(null);
    setAuthMode(null);
    setRole(null);
    setActiveModule('dashboard');
  }, [authMode]);

  const navigate = useCallback(
    (mod: ModuleKey) => {
      if (!role) return;
      if (!canAccessModule(role, mod)) {
        showToast(`Access Denied: "${mod}" is restricted to Teacher accounts.`, 'error');
        setActiveModule('dashboard');
        return;
      }
      setActiveModule(mod);
    },
    [role, showToast]
  );

  const resetDemo = useCallback(async () => {
    await ensureDemoDataSeeded(true, true);
    await refreshAll(true);
    showToast('Sample demo data loaded.', 'success');
  }, [refreshAll, showToast]);

  const startNewAcademicYear = useCallback(
    async (keepSubjectsAndProfile: boolean) => {
      if (!role) return;
      const backup = await exportFullBackup();
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `edubridge-year-archive-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      await wipeAcademicYearData(role, keepSubjectsAndProfile);
      await ensureDemoDataSeeded(false, false);
      await refreshAll(true);
      showToast('Full year archive downloaded & database reset to 0 data for the new academic year!', 'success');
    },
    [role, refreshAll, showToast]
  );

  const refreshAndBroadcast = useCallback(async () => {
    await refreshAll(true);
  }, [refreshAll]);

  return (
    <AppContext.Provider
      value={{
        ready,
        role,
        authMode,
        cloudUser,
        cloudConfigured: isSupabaseConfigured(),
        cloudState,
        activeModule,
        subjects,
        chapters,
        filesMap,
        unreadNotifs,
        unreadChats,
        storageStats,
        birthdayStatus,
        lastSyncedAt,
        dataRevision,
        loginAs,
        loginCloud,
        registerCloud,
        logout,
        navigate,
        refreshAll: refreshAndBroadcast,
        resetDemo,
        startNewAcademicYear,
        showToast,
      }}
    >
      {children}
      <div className="toast-container no-print" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.text}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
