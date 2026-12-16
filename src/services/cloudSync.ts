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

interface RemoteFileMeta {
  id: string;
  name?: string;
  mimeType?: string;
  size?: number;
  storagePath?: string;
  category: string;
  uploadedBy: UserRole;
  createdAt?: string;
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
  html: 'text/html',
  htm: 'text/html',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  opus: 'audio/opus',
  webm: 'audio/webm',
  mp4: 'video/mp4',
  csv: 'text/csv',
  txt: 'text/plain',
};

function inferMimeType(fileName: string, candidate?: string): string {
  if (candidate && candidate !== 'application/octet-stream') {
    return candidate;
  }
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXT[ext] || candidate || 'application/octet-stream';
}

function collectFileIdsFromValue(value: unknown, out: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith('file-')) out.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectFileIdsFromValue(item, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectFileIdsFromValue(v, out);
    }
  }
}

function collectReferencedRemoteFiles(
  grouped: Partial<Record<StoreName, Record<string, unknown>[]>>
): Map<string, RemoteFileMeta> {
  const refs = new Map<string, RemoteFileMeta>();
  for (const [storeName, records] of Object.entries(grouped)) {
    if (!records) continue;
    for (const rec of records) {
      const subIds = Array.isArray(rec.submissionFileIds) ? (rec.submissionFileIds as unknown[]) : [];
      for (const sid of subIds) {
        if (typeof sid === 'string' && sid.startsWith('file-')) {
          refs.set(sid, { id: sid, category: 'Homework Submission', uploadedBy: 'student' });
        }
      }

      const found = new Set<string>();
      collectFileIdsFromValue(rec, found);
      const defaultRole: UserRole =
        rec.uploadedBy === 'student' || rec.senderRole === 'student' ? 'student' : 'teacher';
      const defaultCategory =
        storeName === 'textbookPages'
          ? 'Textbook Page'
          : storeName === 'messages'
          ? 'Chat Attachment'
          : storeName;

      for (const fid of found) {
        if (!refs.has(fid)) {
          refs.set(fid, {
            id: fid,
            category: defaultCategory,
            uploadedBy: defaultRole,
            createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : undefined,
          });
        }
      }
    }
  }
  return refs;
}

async function resolveAndDownloadRemoteFile(meta: RemoteFileMeta): Promise<StoredFile | null> {
  let fileName = meta.name;
  let storagePath = meta.storagePath;
  let storageMime: string | undefined;
  let storageCreatedAt: string | undefined;

  if (!storagePath || !fileName) {
    const { data: listed, error: listErr } = await supabase.storage
      .from(BUCKET_NAME)
      .list(meta.id, { limit: 10 });
    if (listErr || !listed || listed.length === 0) return null;
    const fileObj = listed.find((o) => o.name && !o.name.startsWith('.') && o.name !== '.emptyFolderPlaceholder');
    if (!fileObj) return null;
    fileName = fileObj.name;
    storagePath = `${meta.id}/${fileName}`;
    storageMime = typeof fileObj.metadata?.mimetype === 'string' ? fileObj.metadata.mimetype : undefined;
    storageCreatedAt = fileObj.created_at ?? undefined;
  }

  const { data: downloadedBlob, error: dlErr } = await supabase.storage
    .from(BUCKET_NAME)
    .download(storagePath);
  if (dlErr || !downloadedBlob) return null;

  const mimeType = inferMimeType(fileName, meta.mimeType || storageMime || downloadedBlob.type);
  const typedBlob =
    downloadedBlob.type === mimeType ? downloadedBlob : new Blob([downloadedBlob], { type: mimeType });

  return {
    id: meta.id,
    name: fileName,
    mimeType,
    size: meta.size || typedBlob.size,
    blob: typedBlob,
    category: meta.category,
    uploadedBy: meta.uploadedBy,
    createdAt: meta.createdAt || storageCreatedAt || new Date().toISOString(),
  };
}

export async function pullAllFromCloud(): Promise<{ pulledRecords: number; pulledFiles: number }> {
  if (!activeCloudSession) return { pulledRecords: 0, pulledFiles: 0 };

  const records: { store_name: string; id: string; data: Record<string, unknown> }[] = [];
  let offset = 0;
  while (true) {
    const { data: batch, error } = await supabase
      .rpc('fetch_role_records', {
        p_username: activeCloudSession.username,
        p_password: activeCloudSession.password,
      })
      .range(offset, offset + 999);

    if (error) {
      if (error.message.includes('does not exist') || error.code === '42883' || error.code === 'PGRST202') {
        schemaReady = false;
        schemaError = 'Run supabase/schema.sql in Supabase SQL Editor to initialize cloud tables.';
        return { pulledRecords: 0, pulledFiles: 0 };
      }
      throw new Error(error.message);
    }

    const page = (batch as { store_name: string; id: string; data: Record<string, unknown> }[]) ?? [];
    records.push(...page);
    if (page.length < 1000) break;
    offset += 1000;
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

  // Merge file metadata from edu_files (when readable) AND all file-* IDs referenced in synced records,
  // falling back to Storage bucket listing so peer-uploaded files sync even if edu_files REST returns 401.
  const remoteCandidates = collectReferencedRemoteFiles(grouped);
  try {
    const { data: remoteFiles } = await supabase.from('edu_files').select('*');
    if (remoteFiles) {
      for (const rf of remoteFiles) {
        remoteCandidates.set(rf.id, {
          id: rf.id,
          name: rf.name,
          mimeType: rf.mime_type,
          size: Number(rf.size_bytes) || undefined,
          storagePath: rf.storage_path,
          category: rf.category,
          uploadedBy: rf.uploaded_by,
          createdAt: rf.created_at,
        });
      }
    }
  } catch {
    // Fallback to Storage lookup for referenced files continues below
  }

  const missingMetas: RemoteFileMeta[] = [];
  for (const meta of remoteCandidates.values()) {
    const existing = await getByKey<StoredFile>('files', meta.id);
    if (!existing) missingMetas.push(meta);
  }

  let pulledFiles = 0;
  const BATCH_SIZE = 5;
  for (let i = 0; i < missingMetas.length; i += BATCH_SIZE) {
    const batch = missingMetas.slice(i, i + BATCH_SIZE);
    const downloaded = await Promise.all(batch.map((meta) => resolveAndDownloadRemoteFile(meta).catch(() => null)));
    for (const localFile of downloaded) {
      if (localFile) {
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
