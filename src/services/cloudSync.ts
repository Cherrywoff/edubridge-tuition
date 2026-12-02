import { StoredFile, UserRole } from '../types';
import {
  ALL_STORES,
  bulkPutLocalOnly,
  clearStoreLocalOnly,
  getAll,
  getByKey,
  putItemLocalOnly,
  StoreName,
} from './db';
import { CloudUserSession, isProxiedSupabase, supabase } from './supabaseClient';

const BUCKET_NAME = 'edubridge-files';
const SYNCABLE_STORES: StoreName[] = ALL_STORES.filter((s) => s !== 'files' && s !== 'meta');
const STUDENT_BLOCKED_STORES: StoreName[] = ['fees', 'activityLogs', 'studentProfiles'];

export interface CloudSyncState {
  connected: boolean;
  schemaReady: boolean;
  schemaError: string | null;
  lastCloudSyncAt: string | null;
}

let activeCloudSession: CloudUserSession | null = null;
let schemaReady = true;
let schemaError: string | null = null;
let lastCloudSyncAt: string | null = null;

export function setCloudSyncContext(session: CloudUserSession | null): void {
  activeCloudSession = session;
}

export function getCloudSyncState(): CloudSyncState {
  return {
    connected: Boolean(activeCloudSession),
    schemaReady,
    schemaError,
    lastCloudSyncAt,
  };
}

function getKeyField(storeName: StoreName): string {
  return storeName === 'meta' ? 'key' : 'id';
}

export async function pushRecordToCloud(storeName: StoreName, item: Record<string, unknown>): Promise<void> {
  if (!activeCloudSession || storeName === 'meta' || storeName === 'files') return;
  const id = String(item[getKeyField(storeName)] ?? '');
  if (!id) return;

  const { error } = await supabase.rpc('upsert_role_record', {
    p_username: activeCloudSession.username,
    p_password: activeCloudSession.password,
    p_store_name: storeName,
    p_id: id,
    p_data: item,
  });

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42883' || error.code === 'PGRST202') {
      schemaReady = false;
      schemaError = 'Run supabase/schema.sql in Supabase SQL Editor to create cloud tables.';
    } else {
      console.warn(`Cloud push skipped (${storeName}):`, error.message);
    }
  } else {
    schemaReady = true;
    schemaError = null;
  }
}

export async function deleteRecordFromCloud(storeName: StoreName, key: string): Promise<void> {
  if (!activeCloudSession || storeName === 'meta') return;
  if (storeName === 'files') {
    const file = await getByKey<StoredFile>('files', key);
    if (file) {
      await supabase.storage.from(BUCKET_NAME).remove([`${file.id}/${file.name}`]);
    }
    await supabase.from('edu_files').delete().eq('id', key);
    return;
  }
  await supabase.rpc('delete_role_record', {
    p_username: activeCloudSession.username,
    p_password: activeCloudSession.password,
    p_store_name: storeName,
    p_id: key,
  });
}

export async function uploadFileToCloud(fileRecord: StoredFile): Promise<void> {
  if (!activeCloudSession) return;
  const storagePath = `${fileRecord.id}/${fileRecord.name}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, fileRecord.blob, {
      contentType: fileRecord.mimeType,
      upsert: true,
    });

  if (uploadError) {
    console.warn('Supabase storage upload warning:', uploadError.message);
    return;
  }

  await supabase.from('edu_files').upsert({
    id: fileRecord.id,
    name: fileRecord.name,
    mime_type: fileRecord.mimeType,
    size_bytes: fileRecord.size,
    storage_path: storagePath,
    category: fileRecord.category,
    uploaded_by: fileRecord.uploadedBy,
    created_at: fileRecord.createdAt,
  });
}

export async function pullAllFromCloud(): Promise<{ pulledRecords: number; pulledFiles: number }> {
  if (!activeCloudSession) return { pulledRecords: 0, pulledFiles: 0 };

  const { data: records, error } = await supabase.rpc('fetch_role_records', {
    p_username: activeCloudSession.username,
    p_password: activeCloudSession.password,
  });

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42883' || error.code === 'PGRST202') {
      schemaReady = false;
      schemaError = 'Run supabase/schema.sql in Supabase SQL Editor to initialize cloud tables.';
      return { pulledRecords: 0, pulledFiles: 0 };
    }
    throw new Error(error.message);
  }

  schemaReady = true;
  schemaError = null;

  const grouped: Partial<Record<StoreName, Record<string, unknown>[]>> = {};
  for (const row of (records as { store_name: string; id: string; data: Record<string, unknown> }[]) ?? []) {
    const sName = row.store_name as StoreName;
    if (!SYNCABLE_STORES.includes(sName)) continue;
    if (activeCloudSession.role === 'student' && STUDENT_BLOCKED_STORES.includes(sName)) continue;
    grouped[sName] = grouped[sName] ?? [];
    grouped[sName]!.push(row.data);
  }

  let pulledRecords = 0;
  for (const storeName of SYNCABLE_STORES) {
    if (activeCloudSession.role === 'student' && STUDENT_BLOCKED_STORES.includes(storeName)) {
      await clearStoreLocalOnly(storeName);
      continue;
    }
    const items = grouped[storeName] ?? [];
    if (storeName === 'subjects' && items.length === 0 && activeCloudSession.role === 'teacher') {
      const localSubjects = await getAll<Record<string, unknown>>('subjects');
      for (const s of localSubjects) {
        await pushRecordToCloud('subjects', s);
      }
      continue;
    }
    await clearStoreLocalOnly(storeName);
    if (items.length > 0) {
      await bulkPutLocalOnly(storeName, items);
      pulledRecords += items.length;
    }
  }

  let pulledFiles = 0;
  const { data: remoteFiles } = await supabase.from('edu_files').select('*');
  if (remoteFiles) {
    for (const rf of remoteFiles) {
      const existing = await getByKey<StoredFile>('files', rf.id);
      if (existing) continue;
      const { data: downloadedBlob } = await supabase.storage
        .from(BUCKET_NAME)
        .download(rf.storage_path);
      if (downloadedBlob) {
        const localFile: StoredFile = {
          id: rf.id,
          name: rf.name,
          mimeType: rf.mime_type,
          size: Number(rf.size_bytes) || downloadedBlob.size,
          blob: downloadedBlob,
          category: rf.category,
          uploadedBy: rf.uploaded_by,
          createdAt: rf.created_at,
        };
        await putItemLocalOnly('files', localFile);
        pulledFiles += 1;
      }
    }
  }

  lastCloudSyncAt = new Date().toISOString();
  return { pulledRecords, pulledFiles };
}

export function subscribeToCloudChanges(onChange: () => void): () => void {
  if (!activeCloudSession || isProxiedSupabase) return () => undefined;

  const channel = supabase
    .channel('edubridge-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'edu_records' }, () => {
      onChange();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'edu_files' }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function wipeAcademicYearData(
  role: UserRole,
  keepSubjectsAndProfile = true
): Promise<void> {
  if (role !== 'teacher') {
    throw new Error('Only the Teacher account can reset an academic year.');
  }

  const storesToWipe: StoreName[] = [
    'chapters',
    'textbookPages',
    'lessonNotes',
    'revisionNotes',
    'enrichmentLectures',
    'schoolUpdates',
    'homework',
    'weeklyTests',
    'modelPapers',
    'mockTests',
    'classSummaries',
    'rewards',
    'quizzes',
    'meetings',
    'messages',
    'presentations',
    'customAssessments',
    'dailyProgress',
    'notifications',
    'activityLogs',
    'fees',
  ];

  if (!keepSubjectsAndProfile) {
    storesToWipe.push('subjects', 'timetable', 'studentProfiles');
  }

  const localFiles = await getAll<StoredFile>('files');
  await clearStoreLocalOnly('files');
  for (const s of storesToWipe) {
    await clearStoreLocalOnly(s);
  }

  if (activeCloudSession) {
    await supabase.rpc('wipe_academic_year', {
      p_username: activeCloudSession.username,
      p_password: activeCloudSession.password,
      p_stores: storesToWipe,
    });
    const paths = localFiles.map((f) => `${f.id}/${f.name}`);
    if (paths.length > 0) {
      await supabase.storage.from(BUCKET_NAME).remove(paths);
    }
    const { data: remoteFiles } = await supabase.from('edu_files').select('id, storage_path');
    if (remoteFiles && remoteFiles.length > 0) {
      await supabase.storage.from(BUCKET_NAME).remove(remoteFiles.map((r) => r.storage_path));
      await supabase.from('edu_files').delete().neq('id', '');
    }
  }
}
