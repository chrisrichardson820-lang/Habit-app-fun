import { useEffect, useId } from 'react';
import type { VisualMode } from './ModeToggle';

export const CLOSED_EYE_GUY_SRC = '/assets/guy-eyes-closed-cutout.png';
export const GEEKED_AFTERGLOW_MS = 7800;

interface GeekedAfterglowProps {
  active: boolean;
  mode: VisualMode;
  seq: number;
  onComplete: () => void;
}

const STREAM_COUNT_PER_SIDE = 14;
const STREAM_STAGGER_SEC = 0.19;

function ToonClosedEyeFace({ idPrefix, className }: { idPrefix: string; className?: string }) {
  const gradId = `${idPrefix}-sk`;
  return (
    <svg
      viewBox="12 2 76 98"
      aria-hidden="true"
      className={className}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={gradId} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#e3b08c" />
          <stop offset="0.6" stopColor="#bd8462" />
          <stop offset="1" stopColor="#7d4f3a" />
        </radialGradient>
      </defs>
      <g stroke="none">
        <g fill="#a8714f">
          <ellipse cx="21" cy="55" rx="6" ry="10" />
          <ellipse cx="79" cy="55" rx="6" ry="10" />
        </g>
        <path
          d="M22 44Q22 6 50 6Q78 6 78 44Q79 68 70 84Q61 96 50 96Q39 96 30 84Q21 68 22 44Z"
          fill={`url(#${gradId})`}
        />
        <ellipse cx="40" cy="20" rx="10" ry="5.5" fill="#fff" opacity="0.28" />
        {/* Soft shaded hollows behind closed eyelids */}
        <g fill="#3d1f1c" opacity="0.46">
          <ellipse cx="32" cy="53" rx="10.5" ry="5.5" />
          <ellipse cx="68" cy="53" rx="10.5" ry="5.5" />
        </g>
        {/* Closed relaxed eyelids + subtle lashes */}
        <g fill="none" strokeLinecap="round">
          <path d="M23 52.5Q32 58 41 53" stroke="#2c1610" strokeWidth="2.4" />
          <path d="M77 52.5Q68 58 59 53" stroke="#2c1610" strokeWidth="2.4" />
          <path d="M25 54.5Q32 59.2 39 55" stroke="#5b3627" strokeWidth="1.2" opacity="0.8" />
          <path d="M75 54.5Q68 59.2 61 55" stroke="#5b3627" strokeWidth="1.2" opacity="0.8" />
          {/* Relaxed brows */}
          <path d="M21 44.5Q32 42.5 44 48" stroke="#6a4a3a" strokeWidth="2" />
          <path d="M79 44.5Q68 42.5 56 48" stroke="#6a4a3a" strokeWidth="2" />
          {/* Nose & forehead creases */}
          <path d="M48 52Q47 62 44 68Q50 73 56 68" stroke="#7d4f3a" strokeWidth="1.4" />
          <path d="M34 29q16-4 32 0M36 36q14-3 28 0" stroke="#8d5c43" strokeWidth="0.8" />
        </g>
        <path d="M40 80Q46 77 50 79Q54 77 60 80Q50 88 40 80Z" fill="#a0605a" />
      </g>
    </svg>
  );
}

export function GeekedAfterglow({ active, mode, seq, onComplete }: GeekedAfterglowProps) {
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onComplete]);

  if (!active) return null;

  const isReal = mode === 'realistic';
  const indices = Array.from({ length: STREAM_COUNT_PER_SIDE }, (_, i) => i);

  const renderFace = (idSuffix: string, className: string) =>
    isReal ? (
      <img
        src={CLOSED_EYE_GUY_SRC}
        alt=""
        className={className}
        draggable={false}
      />
    ) : (
      <ToonClosedEyeFace idPrefix={`${uid}-${idSuffix}`} className={className} />
    );

  return (
    <div
      key={`afterglow-${seq}`}
      className={`geeked-afterglow${isReal ? ' is-real' : ' is-toon'}`}
      role="presentation"
      aria-label="Eyes closed face split finale"
      onClick={onComplete}
    >
      <div className="afterglow-halo" aria-hidden="true" />

      {/* Symmetrical double-splitting stream of closed-eye faces coming forward, twirling, and returning to center */}
      <div className="afterglow-stream-layer" aria-hidden="true">
        {indices.map((i) => {
          const delay = `${(0.26 + i * STREAM_STAGGER_SEC).toFixed(2)}s`;
          const arcScale = (0.94 + (i % 3) * 0.08).toFixed(2);
          const liftY = `${-20 - (i % 3) * 6}vmin`;
          return (
            <div key={`pair-${i}`} className="afterglow-pair">
              <div
                className="afterglow-ghost afterglow-ghost-left"
                style={{
                  animationDelay: delay,
                  ['--ag-arc' as string]: arcScale,
                  ['--ag-lift' as string]: liftY,
                }}
              >
                {renderFace(`l${i}`, 'afterglow-face-media')}
              </div>
              <div
                className="afterglow-ghost afterglow-ghost-right"
                style={{
                  animationDelay: delay,
                  ['--ag-arc' as string]: arcScale,
                  ['--ag-lift' as string]: liftY,
                }}
              >
                {renderFace(`r${i}`, 'afterglow-face-media')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main center guy staying steady with his eyes closed so his whole face is visible, then fading away */}
      <div className="afterglow-center-guy">
        {renderFace('center', 'afterglow-face-media afterglow-center-media')}
      </div>
    </div>
  );
}
