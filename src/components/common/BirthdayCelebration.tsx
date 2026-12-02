import React, { useMemo, useState } from 'react';
import { PartyPopper, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const GLITTER_COLORS = ['#FCD34D', '#F472B6', '#60A5FA', '#34D399', '#A78BFA', '#FB7185', '#FBBF24'];

export const BirthdayCelebration: React.FC = () => {
  const { role, birthdayStatus } = useApp();
  const [showGlitter, setShowGlitter] = useState(true);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  const pieces = useMemo(
    () =>
      Array.from({ length: 42 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 23) % 100}%`,
        size: 7 + (idx % 7),
        delay: `${((idx * 0.37) % 4).toFixed(2)}s`,
        duration: `${(3.6 + (idx % 5) * 0.7).toFixed(2)}s`,
        color: GLITTER_COLORS[idx % GLITTER_COLORS.length],
      })),
    []
  );

  if (role !== 'student' || !birthdayStatus.isBirthdayToday) return null;

  return (
    <>
      {showGlitter && (
        <div className="glitter-overlay no-print" aria-hidden="true">
          {pieces.map((p) => (
            <div
              key={p.id}
              className="glitter-piece"
              style={{
                left: p.left,
                width: p.size,
                height: p.size * 1.4,
                backgroundColor: p.color,
                animationDelay: p.delay,
                animationDuration: p.duration,
                boxShadow: `0 0 8px ${p.color}`,
              }}
            />
          ))}
        </div>
      )}

      {!dismissedBanner && (
        <div className="birthday-banner no-print">
          <div className="birthday-bunting" aria-hidden="true">
            <span className="bunting-flag">🎉</span>
            <span className="bunting-flag">✨</span>
            <span className="bunting-flag">🎈</span>
            <span className="bunting-flag">🎂</span>
            <span className="bunting-flag">🌟</span>
            <span className="bunting-flag">🎁</span>
            <span className="bunting-flag">🎊</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.08em', color: '#FDE68A', textTransform: 'uppercase' }}>
                {birthdayStatus.isPreviewActive ? 'Birthday Mode Preview' : 'Special Birthday Celebration'}
              </div>
              <h2 style={{ margin: '0.2rem 0 0.4rem', fontSize: '1.55rem', fontWeight: 800 }}>
                <PartyPopper size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                Happy {birthdayStatus.turningAge ? `${birthdayStatus.turningAge}th ` : ''}Birthday, {birthdayStatus.studentName}!
              </h2>
              <p style={{ margin: 0, color: '#FEF3C7', fontSize: '0.98rem', maxWidth: 680 }}>
                {birthdayStatus.wishMessage}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}
                onClick={() => setShowGlitter((v) => !v)}
              >
                <Sparkles size={14} /> {showGlitter ? 'Pause Glitter' : 'Replay Glitter'}
              </button>
              <button
                className="btn btn-sm"
                style={{ background: 'rgba(15,23,42,0.35)', color: '#fff' }}
                onClick={() => {
                  setShowGlitter(false);
                  setDismissedBanner(true);
                }}
                title="Hide Birthday Banner"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
