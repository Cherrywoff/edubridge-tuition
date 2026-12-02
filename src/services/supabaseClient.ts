import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { UserRole } from '../types';

// Browser-safe public project URL & publishable key (never put secret/JWT keys here)
const DEFAULT_SUPABASE_URL = 'https://dofeuevgnctascfjiygk.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_puo-hST1ClmlA016ZcM5VQ_hQtM2A8v';

const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_SUPABASE_URL;
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
  },
});

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export interface CloudUserSession {
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  studentId: string;
}

const CLOUD_SESSION_KEY = 'edubridge_persistent_session_v1';

export function loadSavedCloudSession(): CloudUserSession | null {
  try {
    const raw = localStorage.getItem(CLOUD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CloudUserSession;
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.password === 'string' &&
      (parsed.role === 'teacher' || parsed.role === 'student')
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function savePersistentCloudSession(session: CloudUserSession): void {
  localStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(session));
}

export function clearPersistentCloudSession(): void {
  localStorage.removeItem(CLOUD_SESSION_KEY);
}

export async function loginWithUsername(
  username: string,
  password: string
): Promise<CloudUserSession> {
  const { data, error } = await supabase.rpc('login_with_username', {
    p_username: username.trim(),
    p_password: password,
  });

  if (error) {
    if (
      error.message.includes('Could not find the function') ||
      error.message.includes('does not exist') ||
      error.code === '42883' ||
      error.code === 'PGRST202'
    ) {
      throw new Error('SUPABASE_SCHEMA_MISSING');
    }
    throw new Error(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error('Invalid username or password (or account disabled).');
  }

  const session: CloudUserSession = {
    username: row.username,
    password,
    role: row.role === 'teacher' ? 'teacher' : 'student',
    fullName: row.full_name || row.username,
    studentId: row.student_id || 'student-rudra',
  };
  savePersistentCloudSession(session);
  return session;
}
