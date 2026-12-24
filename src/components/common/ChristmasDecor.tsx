import React, { useEffect, useMemo, useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import { DUBAI_TZ } from '../../utils/time';
import { UserRole } from '../../types';

export function isChristmasSeason(date: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DUBAI_TZ,
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return m === '12' && d === '25';
}

const LIGHT_COLORS = ['#EF4444', '#22C55E', '#FBBF24', '#38BDF8', '#EC4899'];
const FLAKES = ['❄', '❅', '❆'];
const GIFT_STORAGE_KEY = 'edubridge_xmas_gift_opened_2026_12_25';

interface ChristmasDecorProps {
  role: UserRole;
  teacherPreviewTheme?: boolean;
  forceOpenGift?: number;
}

export const ChristmasDecor: React.FC<ChristmasDecorProps> = ({
  role,
  teacherPreviewTheme = false,
  forceOpenGift = 0,
}) => {
  const isDec25 = isChristmasSeason();
  const active = isDec25 || (role === 'teacher' && teacherPreviewTheme);

  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftStage, setGiftStage] = useState<'closed' | 'opening' | 'opened'>('closed');

  // Auto-open Mystery Gift popup for student on 25 Dec (Dubai time) if not yet opened today
  useEffect(() => {
    if (role === 'student' && isDec25) {
      const alreadyOpened = localStorage.getItem(GIFT_STORAGE_KEY) === '1';
      if (!alreadyOpened) {
        setGiftStage('closed');
        setGiftModalOpen(true);
      }
    }
  }, [role, isDec25]);

  // Allow teacher to trigger Mystery Gift popup on demand for testing
  useEffect(() => {
    if (role === 'teacher' && forceOpenGift > 0) {
      setGiftStage('closed');
      setGiftModalOpen(true);
    }
  }, [role, forceOpenGift]);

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
      Array.from({ length: 42 }, (_, idx) => ({
        id: idx,
        char: FLAKES[idx % FLAKES.length],
        left: `${(idx * 23 + 5) % 100}%`,
        size: 11 + (idx % 10),
        delay: `${((idx * 0.37) % 6).toFixed(2)}s`,
        duration: `${(6.0 + (idx % 5) * 1.35).toFixed(2)}s`,
        opacity: 0.45 + (idx % 4) * 0.14,
      })),
    []
  );

  const handleOpenGiftBox = () => {
    if (giftStage !== 'closed') return;
    setGiftStage('opening');
    window.setTimeout(() => {
      setGiftStage('opened');
      if (role === 'student' && isDec25) {
        localStorage.setItem(GIFT_STORAGE_KEY, '1');
      }
    }, 650);
  };

  return (
    <>
      {active && (
        <>
          {/* Full 24-hour non-dismissible snowfall */}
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
                {f.char}
              </span>
            ))}
          </div>

          {/* Twinkling Christmas String Lights */}
          <div className="christmas-lights no-print" aria-hidden="true">
            {Array.from({ length: 30 }, (_, i) => (
              <span
                key={i}
                className="christmas-bulb"
                style={{
                  backgroundColor: LIGHT_COLORS[i % LIGHT_COLORS.length],
                  color: LIGHT_COLORS[i % LIGHT_COLORS.length],
                  animationDelay: `${(i % 5) * 0.28}s`,
                }}
              />
            ))}
          </div>

          {/* Santa & Reindeer Sleigh Sky Track */}
          <div className="christmas-santa-track no-print" aria-hidden="true">
            <div className="santa-stars">✨ ⭐ ❄️ 🌟 ✨ ❄️ ⭐ ✨</div>
            <div className="santa-sleigh">
              <span className="santa-trail">✨❄️</span>
              <span>🛷</span>
              <span>🎅</span>
              <span>🦌</span>
              <span>🦌</span>
              <span>🦌</span>
            </div>
          </div>

          {/* Full-day Christmas Festive Banner (no turn-off button) */}
          <div className="christmas-banner no-print" role="status">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: 700, flexWrap: 'wrap' }}>
              <Sparkles size={16} />
              <span>🎄 Merry Christmas! 🎅 Wishing Rudra joy, curiosity &amp; bright learning! 🔔❄️</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{
                  background: 'linear-gradient(135deg, #FBBF24, #D97706)',
                  color: '#1E1B4B',
                  fontWeight: 800,
                  border: '1px solid rgba(255,255,255,0.55)',
                }}
                onClick={() => {
                  setGiftStage('closed');
                  setGiftModalOpen(true);
                }}
              >
                <Gift size={14} /> Mystery Gift
              </button>
            </div>
          </div>
        </>
      )}

      {/* Christmas Mystery Gift Box Popup */}
      {giftModalOpen && (
        <div className="mystery-gift-backdrop no-print" role="dialog" aria-modal="true" aria-label="Christmas Mystery Gift">
          <div className="mystery-gift-modal">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', color: '#FDE68A' }}
              onClick={() => setGiftModalOpen(false)}
              aria-label="Close Mystery Gift Popup"
            >
              <X size={18} />
            </button>

            {role === 'teacher' && (
              <div
                style={{
                  display: 'inline-block',
                  padding: '0.2rem 0.65rem',
                  borderRadius: 999,
                  background: 'rgba(251, 191, 36, 0.2)',
                  border: '1px solid rgba(251, 191, 36, 0.5)',
                  color: '#FDE68A',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  marginBottom: '0.65rem',
                }}
              >
                Teacher-Only Test Mode
              </div>
            )}

            {giftStage !== 'opened' ? (
              <>
                <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.35rem', color: '#FEF3C7' }}>
                  🎄 Christmas Mystery Gift Box!
                </h2>
                <p style={{ margin: '0 0 1.25rem', color: '#E2E8F0', fontSize: '0.94rem', lineHeight: 1.5 }}>
                  Santa dropped a special Mystery Gift for you this Christmas! Click the gift box below to open it.
                </p>

                <button
                  type="button"
                  className={`mystery-gift-box ${giftStage === 'opening' ? 'opening' : ''}`}
                  onClick={handleOpenGiftBox}
                  aria-label="Open Christmas Mystery Gift Box"
                >
                  <span style={{ fontSize: '4.4rem', lineHeight: 1 }}>🎁</span>
                  <span className="mystery-gift-cta">
                    {giftStage === 'opening' ? 'Opening...' : '✨ Tap to Open Gift! ✨'}
                  </span>
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: '3.6rem', lineHeight: 1, marginBottom: '0.65rem' }}>📭</div>
                <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', color: '#FCA5A5' }}>
                  Oh no! You Lost Your Christmas Mystery Gift!
                </h2>
                <p style={{ margin: '0 0 0.75rem', color: '#F8FAFC', fontSize: '0.95rem', lineHeight: 1.55 }}>
                  Better luck next time! You lost your gift because of pending and incomplete assigned homework &amp; classwork.
                </p>
                <p style={{ margin: '0 0 1.25rem', color: '#FDE68A', fontSize: '0.86rem', lineHeight: 1.45 }}>
                  Complete all your assigned work on time to unlock future Christmas &amp; reward surprises!
                </p>
                <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {role === 'teacher' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: '#FDE68A', borderColor: 'rgba(253,230,138,0.45)' }}
                      onClick={() => setGiftStage('closed')}
                    >
                      Test Again
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      background: 'linear-gradient(135deg, #DC2626, #991B1B)',
                      color: '#fff',
                      fontWeight: 700,
                      padding: '0.55rem 1.15rem',
                      border: '1px solid rgba(253, 224, 71, 0.45)',
                    }}
                    onClick={() => setGiftModalOpen(false)}
                  >
                    Okay, I&apos;ll Complete My Work
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
