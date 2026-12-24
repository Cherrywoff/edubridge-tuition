import React, { useEffect, useMemo, useState } from 'react';
import { Snowflake, Sparkles, X } from 'lucide-react';
import { DUBAI_TZ } from '../../utils/time';

export function isChristmasSeason(date: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DUBAI_TZ,
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return m === '12' && (d === '24' || d === '25' || d === '26');
}

const LIGHT_COLORS = ['#EF4444', '#22C55E', '#FBBF24', '#38BDF8', '#EC4899'];

export const ChristmasDecor: React.FC = () => {
  const active = isChristmasSeason();
  const [showSnow, setShowSnow] = useState(true);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  useEffect(() => {
    if (!active) {
      document.documentElement.removeAttribute('data-festive');
      return;
    }
    document.documentElement.setAttribute('data-festive', 'christmas');
    return () => {
      document.documentElement.removeAttribute('data-festive');
    };
  }, [active]);

  const flakes = useMemo(
    () =>
      Array.from({ length: 34 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 29 + 3) % 100}%`,
        size: 10 + (idx % 9),
        delay: `${((idx * 0.41) % 6).toFixed(2)}s`,
        duration: `${(6.5 + (idx % 5) * 1.4).toFixed(2)}s`,
        opacity: 0.45 + (idx % 4) * 0.13,
      })),
    []
  );

  if (!active) return null;

  return (
    <>
      {showSnow && (
        <div className="snow-overlay no-print" aria-hidden="true">
          {flakes.map((f) => (
            <span
              key={f.id}
              className="snowflake"
              style={{
                left: f.left,
                fontSize: `${f.size}px`,
                animationDelay: f.delay,
                animationDuration: f.duration,
                opacity: f.opacity,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      )}

      <div className="christmas-lights no-print" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className="christmas-bulb"
            style={{
              backgroundColor: LIGHT_COLORS[i % LIGHT_COLORS.length],
              color: LIGHT_COLORS[i % LIGHT_COLORS.length],
              animationDelay: `${(i % 5) * 0.3}s`,
            }}
          />
        ))}
      </div>

      {!dismissedBanner && (
        <div className="christmas-banner no-print" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700 }}>
            <Sparkles size={16} />
            <span>🎄 Merry Christmas! Wishing Rudra joy, curiosity &amp; bright learning! ✨</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}
              onClick={() => setShowSnow((s) => !s)}
            >
              <Snowflake size={14} /> {showSnow ? 'Pause Snow' : 'Show Snow'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'transparent', color: '#fff', padding: '0.25rem' }}
              onClick={() => setDismissedBanner(true)}
              aria-label="Dismiss Christmas banner"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
