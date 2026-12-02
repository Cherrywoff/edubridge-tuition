import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { UserRole } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabase);
}

export interface CloudUserProfile {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  studentId: string;
}

export async function getCurrentCloudProfile(): Promise<CloudUserProfile | null> {
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user: User | undefined = sessionData.session?.user;
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, email, role, full_name, student_id')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    // Table may not exist yet before schema.sql is run
    if (error.message.includes('does not exist') || error.code === '42P01') {
      throw new Error('SUPABASE_SCHEMA_MISSING');
    }
    const metaRole = user.user_metadata?.role === 'teacher' ? 'teacher' : 'student';
    return {
      id: user.id,
      email: user.email || '',
      role: metaRole,
      fullName: (user.user_metadata?.full_name as string) || '',
      studentId: 'student-primary',
    };
  }

  if (!profile) {
    const metaRole = user.user_metadata?.role === 'teacher' ? 'teacher' : 'student';
    const fallback: CloudUserProfile = {
      id: user.id,
      email: user.email || '',
      role: metaRole,
      fullName: (user.user_metadata?.full_name as string) || '',
      studentId: 'student-primary',
    };
    await supabase.from('profiles').upsert({
      id: fallback.id,
      email: fallback.email,
      role: fallback.role,
      full_name: fallback.fullName,
      student_id: fallback.studentId,
    });
    return fallback;
  }

  return {
    id: profile.id,
    email: profile.email,
    role: profile.role === 'teacher' ? 'teacher' : 'student',
    fullName: profile.full_name || '',
    studentId: profile.student_id || 'student-primary',
  };
}

export async function signInCloud(email: string, password: string): Promise<CloudUserProfile> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  const profile = await getCurrentCloudProfile();
  if (!profile) throw new Error('Signed in, but could not load user profile.');
  return profile;
}

export async function signUpCloud(
  email: string,
  password: string,
  role: UserRole,
  fullName: string
): Promise<{ profile: CloudUserProfile | null; needsEmailConfirmation: boolean }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { role, full_name: fullName.trim() },
    },
  });
  if (error) throw new Error(error.message);
  if (!data.session) {
    return { profile: null, needsEmailConfirmation: true };
  }
  const profile = await getCurrentCloudProfile();
  return { profile, needsEmailConfirmation: false };
}

export async function signOutCloud(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}
