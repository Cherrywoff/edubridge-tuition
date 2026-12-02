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
import { supabase } from './supabaseClient';

const BUCKET_NAME = 'edubridge-files';
const SYNCABLE_STORES: StoreName[] = ALL_STORES.filter((s) => s !== 'files' && s !== 'meta');
const STUDENT_BLOCKED_STORES: StoreName[] = ['fees', 'activityLogs', 'studentProfiles'];

export interface CloudSyncState {
  connected: boolean;
  schemaReady: boolean;
  schemaError: string | null;
  lastCloudSyncAt: string | null;
}

let cloudSyncEnabled = false;
let currentCloudRole: UserRole | null = null;
let schemaReady = true;
let schemaError: string | null = null;
let lastCloudSyncAt: string | null = null;

export function setCloudSyncContext(enabled: boolean, role: UserRole | null): void {
  cloudSyncEnabled = enabled && Boolean(supabase);
  currentCloudRole = role;
}

export function getCloudSyncState(): CloudSyncState {
  return {
    connected: cloudSyncEnabled,
    schemaReady,
    schemaError,
    lastCloudSyncAt,
  };
}

function getKeyField(storeName: StoreName): string {
  return storeName === 'meta' ? 'key' : 'id';
}

export async function pushRecordToCloud(storeName: StoreName, item: Record<string, unknown>): Promise<void> {
  if (!cloudSyncEnabled || !supabase || storeName === 'meta' || storeName === 'files') return;
  const id = String(item[getKeyField(storeName)] ?? '');
  if (!id) return;

  const { error } = await supabase.from('edu_records').upsert({
    store_name: storeName,
    id,
    student_id: 'student-primary',
    data: item,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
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
  if (!cloudSyncEnabled || !supabase || storeName === 'meta') return;
  if (storeName === 'files') {
    const file = await getByKey<StoredFile>('files', key);
    if (file) {
      await supabase.storage.from(BUCKET_NAME).remove([`${file.id}/${file.name}`]);
    }
    await supabase.from('edu_files').delete().eq('id', key);
    return;
  }
  await supabase.from('edu_records').delete().eq('store_name', storeName).eq('id', key);
}

export async function uploadFileToCloud(fileRecord: StoredFile): Promise<void> {
  if (!cloudSyncEnabled || !supabase) return;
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
  if (!cloudSyncEnabled || !supabase) return { pulledRecords: 0, pulledFiles: 0 };

  const { data: records, error } = await supabase
    .from('edu_records')
    .select('store_name, id, data');

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
      schemaReady = false;
      schemaError = 'Run supabase/schema.sql in Supabase SQL Editor to create cloud tables.';
      return { pulledRecords: 0, pulledFiles: 0 };
    }
    throw new Error(error.message);
  }

  schemaReady = true;
  schemaError = null;

  const grouped: Partial<Record<StoreName, Record<string, unknown>[]>> = {};
  for (const row of records ?? []) {
    const sName = row.store_name as StoreName;
    if (!SYNCABLE_STORES.includes(sName)) continue;
    if (currentCloudRole === 'student' && STUDENT_BLOCKED_STORES.includes(sName)) continue;
    grouped[sName] = grouped[sName] ?? [];
    grouped[sName]!.push(row.data as Record<string, unknown>);
  }

  // Replace local store cache with authoritative cloud state for synced stores
  let pulledRecords = 0;
  for (const storeName of SYNCABLE_STORES) {
    if (currentCloudRole === 'student' && STUDENT_BLOCKED_STORES.includes(storeName)) {
      await clearStoreLocalOnly(storeName);
      continue;
    }
    const items = grouped[storeName] ?? [];
    // If cloud has 0 subjects on first setup, preserve local starter subjects and push them
    if (storeName === 'subjects' && items.length === 0 && currentCloudRole === 'teacher') {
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

  // Sync file attachments not yet cached locally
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
  const client = supabase;
  if (!cloudSyncEnabled || !client) return () => undefined;

  const channel = client
    .channel('edubridge-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'edu_records' }, () => {
      onChange();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'edu_files' }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

/**
 * Teacher-only: Clears current academic year's transactions & files so free storage resets to 0%,
 * optionally preserving subjects, weekly timetable, and student profile info.
 */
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

  // Wipe local stores and files
  const localFiles = await getAll<StoredFile>('files');
  await clearStoreLocalOnly('files');
  for (const s of storesToWipe) {
    await clearStoreLocalOnly(s);
  }

  // Wipe cloud stores and Storage files if connected
  if (cloudSyncEnabled && supabase) {
    for (const s of storesToWipe) {
      await supabase.from('edu_records').delete().eq('store_name', s);
    }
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
