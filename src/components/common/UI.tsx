import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Maximize2,
  Paperclip,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { StoredFile, UserRole } from '../../types';
import { formatDualTime, formatFileSize, formatInTz, DUBAI_TZ } from '../../utils/time';

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'slate';
}> = ({ children, variant = 'slate' }) => (
  <span className={`badge badge-${variant}`}>{children}</span>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  let variant: 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'slate' = 'slate';
  if (['approved', 'evaluated', 'paid', 'completed', 'acknowledged', 'eligible', 'unlocked'].some((k) => s.includes(k))) {
    variant = 'green';
  } else if (['rejected', 'overdue', 'cancelled', 'locked', 'not eligible'].some((k) => s.includes(k))) {
    variant = 'red';
  } else if (['submitted', 'under review', 'partially paid', 'in progress', 'pending'].some((k) => s.includes(k))) {
    variant = 'amber';
  } else if (['assigned', 'open', 'scheduled', 'live'].some((k) => s.includes(k))) {
    variant = 'blue';
  }
  return <Badge variant={variant}>{status}</Badge>;
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: '1rem',
      marginBottom: '1.25rem',
      flexWrap: 'wrap',
    }}
  >
    <div>
      <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>{title}</h1>
      {subtitle && (
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div
    className="card"
    style={{ textAlign: 'center', padding: '2.5rem 1.25rem', color: 'var(--text-secondary)' }}
  >
    {icon && <div style={{ marginBottom: '0.75rem', color: 'var(--text-muted)' }}>{icon}</div>}
    <h3 style={{ margin: '0 0 0.35rem', color: 'var(--text-primary)' }}>{title}</h3>
    <p style={{ margin: '0 auto 1rem', maxWidth: 420, fontSize: '0.9rem' }}>{description}</p>
    {action}
  </div>
);

export const TimestampDisplay: React.FC<{ utcIso: string | null | undefined; role: UserRole; label?: string }> = ({
  utcIso,
  role,
  label,
}) => {
  if (!utcIso) return <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>;
  if (role === 'student') {
    return (
      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        {label ? `${label}: ` : ''}
        {formatInTz(utcIso, DUBAI_TZ)} (Dubai)
      </span>
    );
  }
  const dual = formatDualTime(utcIso);
  return (
    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      {label && <strong>{label}:</strong>}
      <span>🇮🇳 {dual.india}</span>
      <span>•</span>
      <span>🇦🇪 {dual.dubai}</span>
    </span>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel" style={{ maxWidth: 440 }}>
        <h3 style={{ margin: '0 0 0.5rem' }}>{title}</h3>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const FilePicker: React.FC<{
  accept?: string;
  multiple?: boolean;
  allowCamera?: boolean;
  label?: string;
  files: File[];
  onChange: (files: File[]) => void;
}> = ({ accept = 'image/*,application/pdf', multiple = true, allowCamera = true, label = 'Attach Files', files, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const fallbackCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedInSession, setCapturedInSession] = useState(0);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async (mode: 'environment' | 'user') => {
    stopCameraStream();
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera preview is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch (err) {
      setCameraError(
        `Camera permission denied or no camera detected (${(err as Error).message}). Allow camera permission in browser address bar or use Browse Files.`
      );
    }
  };

  useEffect(() => {
    if (cameraOpen) {
      startCamera(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOpen, facingMode]);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    onChange(multiple ? [...files, ...selected] : [selected[0]]);
    e.target.value = '';
  };

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
    );
    if (!blob) return;

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const photoFile = new File([blob], `camera_${stamp}.jpg`, { type: 'image/jpeg' });
    onChange(multiple ? [...files, photoFile] : [photoFile]);
    setCapturedInSession((c) => c + 1);
    if (!multiple) {
      setCameraOpen(false);
    }
  };

  return (
    <div style={{ border: '1.5px dashed var(--border-strong)', borderRadius: 10, padding: '0.85rem', background: 'var(--bg-app)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          <Paperclip size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          {label}
        </span>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => inputRef.current?.click()}>
            <Upload size={14} /> Browse Files
          </button>
          {allowCamera && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCapturedInSession(0);
                setCameraOpen(true);
              }}
            >
              <Camera size={14} /> Open Camera
            </button>
          )}
        </div>
      </div>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} hidden onChange={handleSelect} />
      {allowCamera && (
        <input
          ref={fallbackCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={handleSelect}
        />
      )}

      {cameraOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setCameraOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Camera size={20} color="var(--primary)" /> Live Camera Capture
              </h3>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                {capturedInSession > 0 && <Badge variant="green">{capturedInSession} captured</Badge>}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                >
                  <RefreshCw size={14} /> Flip Camera
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCameraOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {cameraError ? (
              <div style={{ padding: '1rem', background: 'var(--rose-soft)', color: 'var(--rose)', borderRadius: 10, marginBottom: '0.85rem' }}>
                <p style={{ margin: '0 0 0.65rem' }}>{cameraError}</p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setCameraOpen(false);
                    fallbackCameraInputRef.current?.click();
                  }}
                >
                  Try Device Camera Picker Instead
                </button>
              </div>
            ) : (
              <div style={{ background: '#000', borderRadius: 12, overflow: 'hidden', marginBottom: '0.85rem', textAlign: 'center' }}>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  style={{ width: '100%', maxHeight: '55vh', objectFit: 'contain', display: 'block' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setCameraOpen(false)}>
                Done
              </button>
              {!cameraError && (
                <button type="button" className="btn btn-emerald" onClick={handleCapturePhoto}>
                  <Camera size={16} /> Capture Photo
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div style={{ marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {files.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '0.35rem 0.6rem',
                fontSize: '0.82rem',
              }}
            >
              <span>
                {f.name} <span style={{ color: 'var(--text-muted)' }}>({formatFileSize(f.size)})</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onChange(files.filter((_, i) => i !== idx))}
                aria-label="Remove file"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

function isAudioFile(f: StoredFile): boolean {
  return (
    f.mimeType.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a|aac|opus)$/i.test(f.name)
  );
}

function isVideoFile(f: StoredFile): boolean {
  return (
    f.mimeType.startsWith('video/') ||
    /\.(mp4|mov|m4v|webm)$/i.test(f.name)
  );
}

export const FileAttachmentList: React.FC<{
  fileIds?: string[];
  filesMap: Record<string, StoredFile>;
  onDeleteFileId?: (fileId: string) => void;
  onReplaceFileId?: (fileId: string, newFile: File) => void;
}> = ({ fileIds = [], filesMap, onDeleteFileId, onReplaceFileId }) => {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const items = useMemo(
    () => (Array.isArray(fileIds) ? fileIds : []).map((id) => filesMap[id]).filter((f): f is StoredFile => Boolean(f)),
    [fileIds, filesMap]
  );

  const urls = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of items) {
      map[f.id] = URL.createObjectURL(f.blob);
    }
    return map;
  }, [items]);

  useEffect(() => {
    return () => {
      Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [urls]);

  if (items.length === 0) return null;

  const activeFile = previewIndex !== null ? items[previewIndex] : null;
  const activeUrl = activeFile ? urls[activeFile.id] : '';

  const downloadFile = (f: StoredFile) => {
    const a = document.createElement('a');
    a.href = urls[f.id];
    a.download = f.name;
    a.click();
  };

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.5rem' }}>
        {items.map((f, idx) => {
          const isImg = f.mimeType.startsWith('image/');
          const isPdf = f.mimeType === 'application/pdf';
          const isAudio = isAudioFile(f);
          return (
            <div
              key={f.id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '0.5rem',
                background: 'var(--bg-app)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                maxWidth: isAudio ? 340 : 310,
                width: isAudio ? '100%' : undefined,
              }}
            >
              {isImg ? (
                <img
                  src={urls[f.id]}
                  alt={f.name}
                  onClick={() => {
                    setZoom(1);
                    setPreviewIndex(idx);
                  }}
                  style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 6, cursor: 'pointer', border: '1px solid var(--border)' }}
                />
              ) : (
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 8,
                    background: isPdf ? 'var(--rose-soft)' : isAudio ? 'var(--emerald-soft)' : 'var(--primary-soft)',
                    color: isPdf ? 'var(--rose)' : isAudio ? 'var(--emerald)' : 'var(--primary)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {isAudio ? <Volume2 size={20} /> : <FileText size={20} />}
                </div>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {f.name}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                  {formatFileSize(f.size)}
                </div>
                {isAudio && (
                  <audio
                    controls
                    preload="metadata"
                    src={urls[f.id]}
                    style={{ width: '100%', height: 32, marginTop: '0.35rem' }}
                  />
                )}
                <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.2rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '2px 6px', fontSize: '0.74rem' }}
                    onClick={() => {
                      setZoom(1);
                      setPreviewIndex(idx);
                    }}
                  >
                    <Eye size={12} /> View
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '2px 6px', fontSize: '0.74rem' }}
                    onClick={() => downloadFile(f)}
                  >
                    <Download size={12} /> Save
                  </button>
                  {onReplaceFileId && (
                    <label className="btn btn-ghost btn-sm" style={{ padding: '2px 6px', fontSize: '0.74rem', cursor: 'pointer' }}>
                      <RefreshCw size={12} />
                      <input
                        type="file"
                        hidden
                        onChange={(e) => {
                          const nf = e.target.files?.[0];
                          if (nf) onReplaceFileId(f.id, nf);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                  {onDeleteFileId && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 6px', color: 'var(--rose)' }}
                      onClick={() => onDeleteFileId(f.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {activeFile && previewIndex !== null && (
        <div className="modal-backdrop" onClick={() => setPreviewIndex(null)}>
          <div className="modal-panel modal-xl" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <strong style={{ fontSize: '1rem' }}>{activeFile.name}</strong>
                <span style={{ marginLeft: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  ({formatFileSize(activeFile.size)})
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                {items.length > 1 && (
                  <>
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={previewIndex === 0}
                      onClick={() => setPreviewIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <span style={{ fontSize: '0.82rem' }}>
                      {previewIndex + 1} / {items.length}
                    </span>
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={previewIndex === items.length - 1}
                      onClick={() => setPreviewIndex((i) => (i !== null && i < items.length - 1 ? i + 1 : i))}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </>
                )}
                {activeFile.mimeType.startsWith('image/') && (
                  <>
                    <button className="btn btn-outline btn-sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
                      <ZoomOut size={15} />
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}>
                      <ZoomIn size={15} />
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={() => setZoom(1)}>
                      <Maximize2 size={15} />
                    </button>
                  </>
                )}
                <button className="btn btn-primary btn-sm" onClick={() => downloadFile(activeFile)}>
                  <Download size={14} /> Download
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setPreviewIndex(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ background: '#0F172A', borderRadius: 12, padding: '1rem', textAlign: 'center', minHeight: 420, overflow: 'auto' }}>
              {activeFile.mimeType.startsWith('image/') ? (
                <img
                  src={activeUrl}
                  alt={activeFile.name}
                  style={{ maxWidth: '100%', transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.15s ease', borderRadius: 8 }}
                />
              ) : activeFile.mimeType === 'application/pdf' ? (
                <iframe
                  title={activeFile.name}
                  src={activeUrl}
                  style={{ width: '100%', height: '65vh', border: 'none', borderRadius: 8, background: '#fff' }}
                />
              ) : activeFile.mimeType === 'text/html' ? (
                <SafeHtmlPreview blob={activeFile.blob} title={activeFile.name} />
              ) : isAudioFile(activeFile) ? (
                <div style={{ color: '#E2E8F0', padding: '4rem 1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                  <Volume2 size={44} style={{ color: '#34D399' }} />
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{activeFile.name}</div>
                  <audio controls autoPlay src={activeUrl} style={{ width: '100%', maxWidth: 460 }} />
                </div>
              ) : isVideoFile(activeFile) ? (
                <video
                  controls
                  src={activeUrl}
                  style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: 8 }}
                />
              ) : (
                <div style={{ color: '#E2E8F0', padding: '3rem' }}>
                  <p>Preview not supported for {activeFile.mimeType}. Use Download to open locally.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const SafeHtmlPreview: React.FC<{ blob: Blob; title: string }> = ({ blob, title }) => {
  const [htmlContent, setHtmlContent] = useState<string>('');
  useEffect(() => {
    blob.text().then(setHtmlContent);
  }, [blob]);

  const sanitizedHtml = useMemo(() => {
    // Strip inline scripts & external links to enforce safe offline preview inside sandbox=""
    const withoutScripts = htmlContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    return `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:;" />${withoutScripts}`;
  }, [htmlContent]);

  return (
    <div style={{ textAlign: 'left' }}>
      <div style={{ background: '#1E293B', color: '#93C5FD', padding: '0.4rem 0.75rem', fontSize: '0.78rem', borderRadius: '8px 8px 0 0' }}>
        Sandboxed HTML Presentation Preview (Scripts & external requests disabled for safety)
      </div>
      <iframe
        title={title}
        sandbox=""
        srcDoc={sanitizedHtml}
        style={{ width: '100%', height: '60vh', border: 'none', background: '#fff', borderRadius: '0 0 8px 8px' }}
      />
    </div>
  );
};

export const SimpleBarChart: React.FC<{
  data: { label: string; value: number; color?: string; subtitle?: string }[];
  maxVal?: number;
  unit?: string;
}> = ({ data, maxVal = 100, unit = '%' }) => {
  if (data.length === 0) return <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No records yet.</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      {data.map((d) => {
        const pct = Math.max(0, Math.min(100, (d.value / maxVal) * 100));
        return (
          <div key={d.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
              <span style={{ fontWeight: 600 }}>
                {d.label}
                {d.subtitle && <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>({d.subtitle})</span>}
              </span>
              <span style={{ fontWeight: 700 }}>{d.value.toFixed(1)}{unit}</span>
            </div>
            <div style={{ height: 10, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: d.color || 'var(--primary)', borderRadius: 99 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const SimpleTrendSvg: React.FC<{
  points: { label: string; value: number }[];
  height?: number;
}> = ({ points, height = 160 }) => {
  if (points.length < 2) {
    return (
      <div style={{ padding: '1.25rem', color: 'var(--text-muted)', fontSize: '0.88rem', background: 'var(--bg-app)', borderRadius: 10 }}>
        At least 2 evaluated records are needed to plot a trend line.
      </div>
    );
  }
  const width = 560;
  const padX = 34;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((p, idx) => {
    const x = padX + (idx / (points.length - 1)) * innerW;
    const y = padY + (1 - Math.max(0, Math.min(100, p.value)) / 100) * innerH;
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = padY + (1 - tick / 100) * innerH;
        return (
          <g key={tick}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={4} y={y + 4} fontSize="10" fill="var(--text-muted)">
              {tick}%
            </text>
          </g>
        );
      })}
      <polyline fill="none" stroke="var(--primary)" strokeWidth="3" points={polyline} />
      {coords.map((c, idx) => (
        <g key={`${c.label}-${idx}`}>
          <circle cx={c.x} cy={c.y} r="5" fill="var(--primary)" stroke="var(--bg-surface)" strokeWidth="2" />
          <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--text-primary)">
            {c.value.toFixed(0)}%
          </text>
          <text x={c.x} y={height - 4} textAnchor="middle" fontSize="9.5" fill="var(--text-muted)">
            {c.label.slice(0, 10)}
          </text>
        </g>
      ))}
    </svg>
  );
};
