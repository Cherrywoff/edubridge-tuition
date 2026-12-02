import React, { useRef, useState } from 'react';
import { CalendarX2, Cloud, Database, Download, HardDrive, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportFullBackup, importFullBackup } from '../../services/db';
import { formatFileSize } from '../../utils/time';
import { Badge, ConfirmModal, PageHeader } from '../common/UI';

export const SettingsBackupView: React.FC = () => {
  const {
    role,
    authMode,
    cloudConfigured,
    cloudState,
    cloudUser,
    storageStats,
    refreshAll,
    resetDemo,
    startNewAcademicYear,
    showToast,
  } = useApp();
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [confirmResetDemo, setConfirmResetDemo] = useState(false);
  const [confirmNewYear, setConfirmNewYear] = useState(false);
  const [keepSubjectsAndProfile, setKeepSubjectsAndProfile] = useState(true);
  const [pendingRestorePayload, setPendingRestorePayload] = useState<unknown | null>(null);
  const [busy, setBusy] = useState(false);

  if (!role) return null;

  const handleExportBackup = async () => {
    setBusy(true);
    try {
      const payload = await exportFullBackup();
      const json = JSON.stringify(payload);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `edubridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Full database & files exported.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setPendingRestorePayload(parsed);
    } catch {
      showToast('Could not parse backup JSON file.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Database Backup, Cloud Sync & Academic Year Reset"
        subtitle="Manage Supabase Cloud Sync, export portable offline archives (with all photos & PDFs), and start a fresh academic year."
      />

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            <Cloud size={18} color="var(--primary)" /> Supabase Cloud Connection
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
            <Badge variant={authMode === 'cloud' && cloudState.schemaReady ? 'green' : 'amber'}>
              {authMode === 'cloud'
                ? cloudState.schemaReady
                  ? 'Live Cloud Synced'
                  : 'Schema SQL Needed'
                : cloudConfigured
                  ? 'Configured (Sign in with Cloud account)'
                  : 'Offline Local Only'}
            </Badge>
            {cloudUser && <Badge variant="blue">{cloudUser.fullName} (@{cloudUser.username})</Badge>}
          </div>
          {cloudState.schemaError ? (
            <div style={{ padding: '0.65rem', background: 'var(--amber-soft)', color: 'var(--demo-strip-text)', borderRadius: 8, fontSize: '0.85rem', marginBottom: '0.6rem' }}>
              {cloudState.schemaError} Open <code>supabase/schema.sql</code> and run it once in Supabase → SQL Editor.
            </div>
          ) : (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 0 }}>
              Uploaded photos are automatically compressed before upload (~150–250 KB each) so Supabase&apos;s free 1 GB tier holds a full academic year effortlessly.
            </p>
          )}
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            <HardDrive size={18} color="var(--primary)" /> Local Cache &amp; File Usage
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem' }}>
            <div>Stored Files: <strong>{storageStats.totalFiles}</strong></div>
            <div>Files Size: <strong>{formatFileSize(storageStats.filesBytes)}</strong></div>
            {storageStats.quotaBytes && (
              <div>
                Browser Quota Usage: <strong>{formatFileSize(storageStats.usageBytes ?? 0)}</strong> / {formatFileSize(storageStats.quotaBytes)} ({storageStats.percentUsed}%)
              </div>
            )}
          </div>
          {storageStats.nearCapacity && (
            <div style={{ marginTop: '0.75rem', padding: '0.65rem', background: 'var(--rose-soft)', color: 'var(--rose)', borderRadius: 8, fontWeight: 600 }}>
              Storage Warning: Approaching browser quota limit. Export a backup now.
            </div>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
            <Database size={18} color="var(--emerald)" /> Full Database Backup &amp; Restore
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            Download every record, mark, message, and uploaded photo/PDF into one <code>.json</code> archive, or restore from an exported file.
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" disabled={busy} onClick={handleExportBackup}>
              <Download size={15} /> Export Full Backup (.json)
            </button>
            <button className="btn btn-outline" disabled={busy} onClick={() => restoreInputRef.current?.click()}>
              <Upload size={15} /> Restore from Backup
            </button>
            <input ref={restoreInputRef} type="file" accept="application/json,.json" hidden onChange={handleSelectRestoreFile} />
            {role === 'teacher' && (
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmResetDemo(true)}>
                <RefreshCw size={14} /> Load Sample Demo Data
              </button>
            )}
          </div>
        </div>

        {role === 'teacher' ? (
          <div className="card" style={{ borderColor: 'var(--amber)' }}>
            <h3 className="card-title" style={{ marginBottom: '0.65rem', color: 'var(--amber)' }}>
              <CalendarX2 size={18} /> Start New Academic Year (Archive &amp; Reset)
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 0 }}>
              At the end of the school year, automatically download a complete offline archive first, then wipe all homework, tests, notes, photos, and fees so your free storage resets to 0%.
            </p>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', marginBottom: '0.85rem' }}>
              <input
                type="checkbox"
                checked={keepSubjectsAndProfile}
                onChange={(e) => setKeepSubjectsAndProfile(e.target.checked)}
              />
              Keep Subjects, Timetable &amp; Student Birthday Profile
            </label>
            <button className="btn btn-danger" onClick={() => setConfirmNewYear(true)}>
              <Download size={15} /> Download Archive &amp; Reset Year
            </button>
          </div>
        ) : (
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '0.65rem' }}>
              <ShieldCheck size={18} color="var(--primary)" /> Privacy &amp; PWA App Installation
            </h3>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <li>Private fee records, student vault info, and teacher remarks are strictly restricted to Teacher accounts.</li>
              <li><strong>Install on Tablet:</strong> In Safari (iPad) tap Share → <em>Add to Home Screen</em>; in Chrome tap <em>Install EduBridge</em>.</li>
            </ul>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmNewYear}
        title="Archive & Reset for New Academic Year?"
        message="This will immediately download your full offline backup (.json) and then permanently delete the current year's homework, tests, notes, textbook photos, fees, and files from local and cloud storage so you start from zero."
        confirmLabel="Download Archive & Wipe Year"
        danger
        onCancel={() => setConfirmNewYear(false)}
        onConfirm={async () => {
          setConfirmNewYear(false);
          await startNewAcademicYear(keepSubjectsAndProfile);
        }}
      />

      <ConfirmModal
        open={confirmResetDemo}
        title="Load Sample Demo Data?"
        message="This replaces current local records with sample [DEMO] entries for previewing features."
        confirmLabel="Load Sample Data"
        danger
        onCancel={() => setConfirmResetDemo(false)}
        onConfirm={async () => {
          setConfirmResetDemo(false);
          await resetDemo();
        }}
      />

      <ConfirmModal
        open={Boolean(pendingRestorePayload)}
        title="Restore Database Backup"
        message="Restoring a backup replaces current local records and files with the selected backup file."
        confirmLabel="Restore Backup"
        danger
        onCancel={() => setPendingRestorePayload(null)}
        onConfirm={async () => {
          if (!pendingRestorePayload) return;
          try {
            const res = await importFullBackup(pendingRestorePayload);
            setPendingRestorePayload(null);
            await refreshAll();
            showToast(`Restored ${res.restoredRecords} records and ${res.restoredFiles} files.`, 'success');
          } catch (err) {
            setPendingRestorePayload(null);
            showToast((err as Error).message, 'error');
          }
        }}
      />
    </div>
  );
};
