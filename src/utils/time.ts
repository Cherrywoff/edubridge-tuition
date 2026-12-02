import { UserRole } from '../types';

export const DUBAI_TZ = 'Asia/Dubai';
export const INDIA_TZ = 'Asia/Kolkata';

export function nowUtcIso(): string {
  return new Date().toISOString();
}

export function todayDateInTz(timeZone: string = DUBAI_TZ): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(new Date()); // YYYY-MM-DD
}

export function formatInTz(
  utcIsoOrDate: string | Date,
  timeZone: string,
  includeSeconds = false
): string {
  const date = typeof utcIsoOrDate === 'string' ? new Date(utcIsoOrDate) : utcIsoOrDate;
  if (Number.isNaN(date.getTime())) return String(utcIsoOrDate);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: true,
  }).format(date);
}

export function formatDualTime(utcIso: string): {
  india: string;
  dubai: string;
} {
  return {
    india: `${formatInTz(utcIso, INDIA_TZ)} IST`,
    dubai: `${formatInTz(utcIso, DUBAI_TZ)} GST`,
  };
}

export function formatTimeForRole(utcIso: string, role: UserRole): string {
  if (role === 'student') {
    return `${formatInTz(utcIso, DUBAI_TZ)} (Dubai)`;
  }
  const { india, dubai } = formatDualTime(utcIso);
  return `IST: ${india} | Dubai: ${dubai}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00Z` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: DUBAI_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
