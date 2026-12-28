import { useEffect, useState } from 'react';
import { useCutoutImage } from '../hooks/useCutoutImage';

interface April20OverlayProps {
  visible: boolean;
  onDismiss: () => void;
}

const ROSIN_BG_SRC = '/assets/aistudio/images__7__b2e83935.jpg';
const ROSIN_STICK_SRC = '/assets/aistudio/images__5__d02d2949.jpg';

export function April20Overlay({ visible, onDismiss }: April20OverlayProps) {
  const { src: stickCutout } = useCutoutImage(ROSIN_STICK_SRC);
  const [canDismiss, setCanDismiss] = useState(false);

  useEffect(() => {
    if (!visible) {
      setCanDismiss(false);
      return;
    }
    const timer = window.setTimeout(() => setCanDismiss(true), 700);
    return () => window.clearTimeout(timer);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (canDismiss && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, canDismiss, onDismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Surprise! It's April 20th"
      onClick={() => {
        if (canDismiss) onDismiss();
      }}
      className="april20-overlay"
    >
      {/* User's golden dripping rosin photo background */}
      <div className="april20-bg-wrap" aria-hidden="true">
        <img
          src={ROSIN_BG_SRC}
          alt=""
          className="april20-bg-img"
        />
        <div className="april20-bg-tint" />
      </div>

      {/* Clean scalloped golden rosin top bar */}
      <svg
        viewBox="0 0 100 22"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="april20-top-svg"
      >
        <defs>
          <linearGradient id="rosin-top-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe169" />
            <stop offset="48%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 H100 V8.5 Q92 14.5 84 8.5 Q75 18 66 9.5 Q56 15.5 47 9 Q38 17 29 9 Q19 14.5 10 9.5 Q4 13 0 8.5 Z"
          fill="url(#rosin-top-grad)"
          stroke="#1a0b22"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M6 3.5 H94"
          stroke="#fff6c2"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Center surprise message */}
      <div className="april20-text-wrap">
        <div className="april20-title">
          Surprise!
          <br />
          It&apos;s April 20th!
        </div>
        {canDismiss && (
          <div className="april20-hint">Tap anywhere to return</div>
        )}
      </div>

      {/* Subtle golden pool along bottom edge */}
      <div className="april20-puddle" aria-hidden="true" />

      {/* User's cutout rosin dab stick rising from bottom-middle where #hit sits */}
      <div className="april20-stick-wrap" aria-hidden="true">
        <div className="april20-stick-glow" />
        {stickCutout && (
          <img
            src={stickCutout}
            alt="Rosin dabber stick"
            className="april20-stick-img"
          />
        )}
      </div>
    </div>
  );
}
