/**
 * Future Cloud Synchronization & Multi-Student Adapter Interface (EduBridge Phase 2).
 *
 * Offline Prototype Mode:
 * - Uses IndexedDB locally for all records and binary files.
 * - Auto-refreshes local UI every 15s and on window focus/tab visibility.
 *
 * Future Online Deployment Architecture (100% Card-Free Free Tier):
 * - Hosting: GitHub + Vercel / Netlify.
 * - AuthProvider: Supabase Auth (email/password, teacher & student roles, multi-student ready via studentId).
 * - DatabaseSync: Supabase PostgreSQL with Row-Level Security (RLS) isolating private fees & teacher notes.
 * - FileStorage: Supabase Storage (1 GB free, auto-compressed photos) or Cloudinary.
 * - RealtimeChannel: Supabase Realtime subscriptions for instant teacher-student updates & chat.
 */

export interface SyncStatus {
  mode: 'offline-local' | 'cloud-ready' | 'syncing' | 'synced';
  lastSyncedAt: string | null;
  pendingMutations: number;
  cloudEndpointConfigured: boolean;
  multiStudentReady: boolean;
}

export interface CloudSyncAdapter {
  getStatus(): SyncStatus;
  pushPendingChanges(): Promise<{ pushed: number }>;
  pullRemoteChanges(): Promise<{ pulled: number }>;
}

class OfflineStubSyncAdapter implements CloudSyncAdapter {
  getStatus(): SyncStatus {
    return {
      mode: 'offline-local',
      lastSyncedAt: null,
      pendingMutations: 0,
      cloudEndpointConfigured: false,
      multiStudentReady: true,
    };
  }

  async pushPendingChanges(): Promise<{ pushed: number }> {
    return { pushed: 0 };
  }

  async pullRemoteChanges(): Promise<{ pulled: number }> {
    return { pulled: 0 };
  }
}

export const syncAdapter: CloudSyncAdapter = new OfflineStubSyncAdapter();
