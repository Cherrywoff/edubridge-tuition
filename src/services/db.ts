import { StoredFile } from '../types';

const DB_NAME = 'edubridge_db';
const DB_VERSION = 2;

export const ALL_STORES = [
  'files',
  'subjects',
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
  'timetable',
  'customAssessments',
  'dailyProgress',
  'notifications',
  'activityLogs',
  'fees',
  'studentProfiles',
  'meta',
] as const;

export type StoreName = (typeof ALL_STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of ALL_STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          const keyPath = storeName === 'meta' ? 'key' : 'id';
          db.createObjectStore(storeName, { keyPath });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

export async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result ?? []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function getByKey<T>(storeName: StoreName, key: string): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function putItemLocalOnly<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function putItem<T>(storeName: StoreName, item: T): Promise<void> {
  await putItemLocalOnly(storeName, item);
  if (storeName !== 'meta' && storeName !== 'files') {
    import('./cloudSync')
      .then((m) => m.pushRecordToCloud(storeName, item as unknown as Record<string, unknown>))
      .catch(() => undefined);
  }
}

export async function bulkPutLocalOnly<T>(storeName: StoreName, items: T[]): Promise<void> {
  if (items.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function bulkPut<T>(storeName: StoreName, items: T[]): Promise<void> {
  await bulkPutLocalOnly(storeName, items);
  if (storeName !== 'meta' && storeName !== 'files' && items.length > 0) {
    import('./cloudSync')
      .then(async (m) => {
        for (const item of items) {
          await m.pushRecordToCloud(storeName, item as unknown as Record<string, unknown>);
        }
      })
      .catch(() => undefined);
  }
}

export async function deleteItem(storeName: StoreName, key: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (storeName !== 'meta') {
    import('./cloudSync')
      .then((m) => m.deleteRecordFromCloud(storeName, key))
      .catch(() => undefined);
  }
}

export async function clearStoreLocalOnly(storeName: StoreName): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearStore(storeName: StoreName): Promise<void> {
  await clearStoreLocalOnly(storeName);
}

export async function clearAllStores(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([...ALL_STORES], 'readwrite');
    for (const name of ALL_STORES) {
      tx.objectStore(name).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStorageStats(): Promise<{
  totalFiles: number;
  filesBytes: number;
  quotaBytes: number | null;
  usageBytes: number | null;
  percentUsed: number | null;
  nearCapacity: boolean;
}> {
  const files = await getAll<StoredFile>('files');
  const filesBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);

  let quotaBytes: number | null = null;
  let usageBytes: number | null = null;
  let percentUsed: number | null = null;
  let nearCapacity = false;

  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
      usageBytes = est.usage ?? filesBytes;
      if (quotaBytes && quotaBytes > 0) {
        percentUsed = Math.round((usageBytes / quotaBytes) * 1000) / 10;
        nearCapacity = percentUsed >= 75;
      }
    } catch {
      // Ignore storage estimate failure
    }
  }

  return {
    totalFiles: files.length,
    filesBytes,
    quotaBytes,
    usageBytes,
    percentUsed,
    nearCapacity,
  };
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  const mime = blob.type || 'application/octet-stream';
  return `data:${mime};base64,${btoa(binary)}`;
}

function dataUrlToBlob(dataUrl: string, fallbackMime = 'application/octet-stream'): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export interface BackupPayload {
  app: 'EduBridge' | 'VidyaBridge';
  version: 1;
  exportedAt: string;
  stores: Record<string, unknown[]>;
}

export async function exportFullBackup(): Promise<BackupPayload> {
  const stores: Record<string, unknown[]> = {};
  for (const storeName of ALL_STORES) {
    const items = await getAll<Record<string, unknown>>(storeName);
    if (storeName === 'files') {
      const serializedFiles = [];
      for (const f of items as unknown as StoredFile[]) {
        const dataUrl = await blobToBase64(f.blob);
        serializedFiles.push({
          id: f.id,
          name: f.name,
          mimeType: f.mimeType,
          size: f.size,
          category: f.category,
          uploadedBy: f.uploadedBy,
          createdAt: f.createdAt,
          isDemo: f.isDemo ?? false,
          dataUrl,
        });
      }
      stores[storeName] = serializedFiles;
    } else {
      stores[storeName] = items;
    }
  }

  return {
    app: 'EduBridge',
    version: 1,
    exportedAt: new Date().toISOString(),
    stores,
  };
}

export async function importFullBackup(payload: unknown): Promise<{ restoredRecords: number; restoredFiles: number }> {
  const candidate = payload as BackupPayload | null;
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    (candidate.app !== 'EduBridge' && candidate.app !== 'VidyaBridge') ||
    candidate.version !== 1 ||
    !candidate.stores
  ) {
    throw new Error('Invalid EduBridge backup file format.');
  }

  const backup = payload as BackupPayload;
  await clearAllStores();

  let restoredRecords = 0;
  let restoredFiles = 0;

  for (const storeName of ALL_STORES) {
    const rawItems = backup.stores[storeName];
    if (!Array.isArray(rawItems) || rawItems.length === 0) continue;

    if (storeName === 'files') {
      const hydratedFiles: StoredFile[] = rawItems.map((entry) => {
        const item = entry as {
          id: string;
          name: string;
          mimeType: string;
          size: number;
          category: string;
          uploadedBy: 'teacher' | 'student';
          createdAt: string;
          isDemo?: boolean;
          dataUrl: string;
        };
        const blob = dataUrlToBlob(item.dataUrl, item.mimeType);
        restoredFiles += 1;
        return {
          id: item.id,
          name: item.name,
          mimeType: item.mimeType,
          size: item.size || blob.size,
          blob,
          category: item.category,
          uploadedBy: item.uploadedBy,
          createdAt: item.createdAt,
          isDemo: item.isDemo,
        };
      });
      await bulkPut('files', hydratedFiles);
    } else {
      await bulkPut(storeName, rawItems);
      restoredRecords += rawItems.length;
    }
  }

  await putItem('meta', { key: 'lastRestoredAt', value: new Date().toISOString() });
  return { restoredRecords, restoredFiles };
}
