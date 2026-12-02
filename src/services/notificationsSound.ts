let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

/**
 * Call inside a user click handler (like Login or Test Sound) so browser audio autoplay allows notification chimes.
 */
export function unlockNotificationAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
  } catch {
    // Ignore audio context restriction
  }
}

/**
 * Plays a pleasant two-tone notification chime offline via Web Audio API.
 */
export function playNotificationSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }

    const now = ctx.currentTime;
    const tones = [
      { freq: 659.25, start: 0, dur: 0.14 }, // E5
      { freq: 880.0, start: 0.12, dur: 0.24 }, // A5
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(t.freq, now + t.start);

      gain.gain.setValueAtTime(0.001, now + t.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t.start + t.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.02);
    }
  } catch {
    // Ignore audio playback errors
  }
}

/**
 * Requests Notification and Camera permissions upfront when user logs in.
 * Never blocks login if a device lacks a camera or user declines.
 */
export async function requestAppPermissionsOnLogin(): Promise<{
  notifications: NotificationPermission | 'unsupported';
  camera: 'granted' | 'denied' | 'unsupported';
}> {
  unlockNotificationAudio();

  let notifStatus: NotificationPermission | 'unsupported' = 'unsupported';
  if (typeof Notification !== 'undefined') {
    notifStatus = Notification.permission;
    if (Notification.permission === 'default') {
      try {
        notifStatus = await Notification.requestPermission();
      } catch {
        notifStatus = Notification.permission;
      }
    }
  }

  let cameraStatus: 'granted' | 'denied' | 'unsupported' = 'unsupported';
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      stream.getTracks().forEach((track) => track.stop());
      cameraStatus = 'granted';
    } catch {
      cameraStatus = 'denied';
    }
  }

  return { notifications: notifStatus, camera: cameraStatus };
}

/**
 * Displays a notification in the OS / Device notification bar and updates the PWA app badge.
 */
export async function showOsNotification(
  title: string,
  body: string,
  tag: string,
  unreadCount: number
): Promise<void> {
  if (typeof navigator !== 'undefined') {
    const navWithBadge = navigator as Navigator & {
      setAppBadge?: (count?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    try {
      if (unreadCount > 0) {
        await navWithBadge.setAppBadge?.(unreadCount);
      } else {
        await navWithBadge.clearAppBadge?.();
      }
    } catch {
      // App badge unsupported on this browser
    }
  }

  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }

  const options: NotificationOptions = {
    body,
    icon: './icons/icon-192.svg',
    badge: './icons/icon-192.svg',
    tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return;
      }
    }
  } catch {
    // Fallback to window.Notification
  }

  try {
    new Notification(title, options);
  } catch {
    // Ignore if blocked by browser
  }
}
