import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_HAND_OIL_WINDOW,
  detectOilWindow,
  getVapeGripPlacement,
  type OilWindowBox,
} from '../utils/oilWindow';
import { TGIF_SRC } from './TgifPopup';

export const SMOKING_SCENE_SRC = '/assets/aistudio/smoking_4cf63407.webp';
export const SMOKING_HAND_BACK_SRC = '/assets/smoking-hand-back.png';
export const SMOKING_HAND_FRONT_SRC = '/assets/smoking-hand-front.png';
export const PHONE_FRAME_SRC = '/assets/cam-phone-frame.png';

/**
 * Computes full-cart hit capacity directly from the menu gram/ml size.
 * 1g / 1ml = 5 hits, 2g = 10 hits (double), etc.
 */
export function getHitsCapacityForSize(sizeLabel: string): number {
  const m = /(\d+(?:\.\d+)?)/.exec(sizeLabel || '');
  const amount = m ? parseFloat(m[1]) : 1;
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 1;
  return Math.max(1, Math.round(safeAmount * 5));
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  curlAmp: number;
  curlFreq: number;
  tint: string;
}

function createSmokePuff(w: number, h: number, seedProgress = 0, isEmpty = false): SmokePuff {
  // Mouthpiece tip of the disposable sits right around (52%, 42.5%) of the smoking image
  const originX = w * (0.515 + (Math.random() - 0.5) * 0.035);
  const originY = h * (0.43 + (Math.random() - 0.5) * 0.025);
  const maxLife = 4.2 + Math.random() * 4.4;
  const life = seedProgress * maxLife;
  const vy = -(h * (0.048 + Math.random() * 0.046));
  const vx = w * (0.006 + Math.random() * 0.018) * (Math.random() < 0.72 ? 1 : -0.65);
  const radius = Math.max(4, Math.min(w, h) * (0.03 + Math.random() * 0.038));
  const choice = Math.random();
  const tint = isEmpty
    ? choice < 0.5
      ? '88, 174, 255'
      : choice < 0.82
        ? '56, 138, 255'
        : '150, 214, 255'
    : choice < 0.62
      ? '216, 224, 236'
      : choice < 0.85
        ? '196, 206, 222'
        : '234, 214, 184';

  return {
    x: originX + vx * life * 0.45,
    y: originY + vy * life,
    vx,
    vy,
    radius,
    grow: Math.min(w, h) * (0.022 + Math.random() * 0.022),
    alpha: (isEmpty ? 0.16 : 0.1) + Math.random() * (isEmpty ? 0.14 : 0.12),
    life,
    maxLife,
    phase: Math.random() * Math.PI * 2,
    curlAmp: w * (0.014 + Math.random() * 0.022),
    curlFreq: 0.85 + Math.random() * 0.9,
    tint,
  };
}

export type OilBubbleLevel = 'none' | 'med-low' | 'med' | 'high';

export function getOilState(hitsUsed: number, capacity: number): {
  liquidPct: number;
  drainPct: number;
  isEmpty: boolean;
  zeroRipCount: number;
  bubbleLevel: OilBubbleLevel;
} {
  const safeCap = Math.max(1, capacity);
  const remaining = Math.max(0, safeCap - hitsUsed);
  const liquidPct = remaining / safeCap;
  const drainPct = (1 - liquidPct) * 100;
  const isEmpty = liquidPct <= 0;
  const zeroRipCount = Math.max(0, hitsUsed - safeCap);

  let bubbleLevel: OilBubbleLevel = 'none';
  if (isEmpty) {
    if (zeroRipCount === 1) {
      bubbleLevel = 'high';
    } else if (zeroRipCount === 2) {
      bubbleLevel = 'med';
    } else {
      bubbleLevel = 'med-low';
    }
  } else if (drainPct >= 60) {
    bubbleLevel = 'med-low';
  }

  return { liquidPct, drainPct, isEmpty, zeroRipCount, bubbleLevel };
}

interface OilBubbleSpec {
  left: string;
  size: number;
  delay: string;
  duration: string;
  drift: number;
}

const CHAMBER_BUBBLES_HIGH: OilBubbleSpec[] = Array.from({ length: 18 }, (_, i) => ({
  left: `${8 + ((i * 19 + (i % 3) * 7) % 82)}%`,
  size: 2.2 + (i % 4) * 1.15,
  delay: `-${((i * 0.17) % 1.4).toFixed(2)}s`,
  duration: `${(0.55 + (i % 5) * 0.12).toFixed(2)}s`,
  drift: (i % 2 === 0 ? 1 : -1) * (2 + (i % 3)),
}));

const CHAMBER_BUBBLES_MED = CHAMBER_BUBBLES_HIGH.slice(0, 10).map((b, i) => ({
  ...b,
  size: 2 + (i % 3) * 1.0,
  duration: `${(1.0 + (i % 4) * 0.22).toFixed(2)}s`,
}));

const CHAMBER_BUBBLES_MED_LOW = CHAMBER_BUBBLES_HIGH.slice(0, 5).map((b, i) => ({
  ...b,
  size: 1.8 + (i % 3) * 0.85,
  duration: `${(1.7 + (i % 3) * 0.4).toFixed(2)}s`,
}));

const VIAL_BUBBLES_HIGH: OilBubbleSpec[] = Array.from({ length: 16 }, (_, i) => ({
  left: `${4 + ((i * 23 + (i % 4) * 5) % 90)}%`,
  size: 3.2 + (i % 4) * 1.5,
  delay: `-${((i * 0.14) % 1.2).toFixed(2)}s`,
  duration: `${(0.5 + (i % 5) * 0.11).toFixed(2)}s`,
  drift: (i % 2 === 0 ? 1 : -1) * (3 + (i % 3)),
}));

const VIAL_BUBBLES_MED = VIAL_BUBBLES_HIGH.slice(0, 9).map((b, i) => ({
  ...b,
  size: 2.8 + (i % 3) * 1.2,
  duration: `${(0.95 + (i % 4) * 0.2).toFixed(2)}s`,
}));

const VIAL_BUBBLES_MED_LOW = VIAL_BUBBLES_HIGH.slice(0, 5).map((b, i) => ({
  ...b,
  size: 2.4 + (i % 3) * 0.9,
  duration: `${(1.65 + (i % 3) * 0.35).toFixed(2)}s`,
}));

function getChamberBubbles(level: OilBubbleLevel): OilBubbleSpec[] {
  if (level === 'high') return CHAMBER_BUBBLES_HIGH;
  if (level === 'med') return CHAMBER_BUBBLES_MED;
  if (level === 'med-low') return CHAMBER_BUBBLES_MED_LOW;
  return [];
}

function getVialBubbles(level: OilBubbleLevel): OilBubbleSpec[] {
  if (level === 'high') return VIAL_BUBBLES_HIGH;
  if (level === 'med') return VIAL_BUBBLES_MED;
  if (level === 'med-low') return VIAL_BUBBLES_MED_LOW;
  return [];
}

interface SmokingCanvasProps {
  compact?: boolean;
  paused?: boolean;
  liquidPct: number;
  bubbleLevel?: OilBubbleLevel;
  ripPulse?: boolean;
  hitSeq?: number;
  zoomed?: boolean;
  onHitCart?: () => void;
  vapeImageSrc?: string;
  vapeCategory?: string;
  cartKey?: string;
}

export function SmokingScene({
  compact = false,
  paused = false,
  liquidPct,
  bubbleLevel = 'none',
  ripPulse = false,
  hitSeq = 0,
  zoomed = false,
  onHitCart,
  vapeImageSrc,
  vapeCategory = '',
  cartKey = 'default-hand',
}: SmokingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isEmpty = liquidPct <= 0;
  const isEmptyRef = useRef(isEmpty);
  isEmptyRef.current = isEmpty;

  const isSwitchedCart = Boolean(vapeImageSrc);
  const [detectedWindow, setDetectedWindow] = useState<OilWindowBox | null>(null);

  useEffect(() => {
    if (!vapeImageSrc) {
      setDetectedWindow(null);
      return;
    }
    let cancelled = false;
    void detectOilWindow(vapeImageSrc, cartKey).then((box) => {
      if (!cancelled) setDetectedWindow(box);
    });
    return () => {
      cancelled = true;
    };
  }, [vapeImageSrc, cartKey]);

  const oilWindow: OilWindowBox = isSwitchedCart
    ? detectedWindow ?? {
        left: 50,
        top: 32,
        width: 11,
        height: 22,
        rotate: 0,
        borderRadius: '999px',
        source: 'random-top-half',
      }
    : DEFAULT_HAND_OIL_WINDOW;

  const isInlineSvg = Boolean(vapeImageSrc?.startsWith('data:image/svg+xml'));
  const gripPlacement = useMemo(
    () =>
      isSwitchedCart
        ? getVapeGripPlacement(
            cartKey,
            vapeCategory,
            detectedWindow?.imgW,
            detectedWindow?.imgH,
            isInlineSvg
          )
        : null,
    [isSwitchedCart, cartKey, vapeCategory, detectedWindow?.imgW, detectedWindow?.imgH, isInlineSvg]
  );

  const smokeTipRef = useRef({ x: 0.515, y: 0.43 });
  if (gripPlacement) {
    smokeTipRef.current = {
      x: Math.max(0.45, Math.min(0.6, (gripPlacement.cxPct + 0.8) / 100)),
      y: Math.max(0.32, Math.min(0.47, (gripPlacement.cyPct - gripPlacement.heightPct * 0.48) / 100)),
    };
  } else {
    smokeTipRef.current = { x: 0.515, y: 0.43 };
  }

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let w = 0;
    let h = 0;
    let puffs: SmokePuff[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = compact ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      w = Math.max(40, Math.floor(rect.width * dpr));
      h = Math.max(40, Math.floor(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      const count = compact ? 14 : 30;
      puffs = Array.from({ length: count }, (_, idx) =>
        createSmokePuff(w, h, idx / count, isEmptyRef.current)
      );
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawMote = (t: number, idx: number, emptyMode: boolean) => {
      const mx = ((Math.sin(t * 0.18 + idx * 1.9) * 0.42 + 0.52) * w) % w;
      const my = ((h - ((t * (10 + (idx % 4) * 5) + idx * 67) % h)) + h) % h;
      const ma = 0.08 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.1 + idx * 2.3));
      const mr = (compact ? 0.8 : 1.5) * (0.6 + (idx % 3) * 0.4);
      ctx.beginPath();
      ctx.fillStyle = emptyMode
        ? `rgba(128, 198, 255, ${(ma * 1.3).toFixed(3)})`
        : `rgba(255, 224, 172, ${ma.toFixed(3)})`;
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTs = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;
      const sec = now / 1000;
      const emptyNow = isEmptyRef.current;

      ctx.clearRect(0, 0, w, h);

      // Soft cycling smoke wisps rising from the vape mouthpiece
      for (let i = 0; i < puffs.length; i++) {
        const tip = smokeTipRef.current;
        const p = puffs[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y + p.radius * 2 < -20) {
          const fresh = createSmokePuff(w, h, 0, emptyNow);
          fresh.x = w * (tip.x + (Math.random() - 0.5) * 0.032);
          fresh.y = h * (tip.y + (Math.random() - 0.5) * 0.022);
          puffs[i] = fresh;
          continue;
        }
        const progress = p.life / p.maxLife;
        const swirling = hitSeq > 0 || ripPulse;
        const curl = swirling
          ? Math.cos(sec * 4.5 + p.phase + progress * 6.0) * p.curlAmp * 2.1 * dt
          : Math.sin(sec * p.curlFreq + p.phase + progress * 4.2) * p.curlAmp * dt;
        p.x += (p.vx * (swirling ? 1.8 : 1)) * dt + curl;
        p.y += (p.vy * (swirling ? 1.5 : 1)) * dt * (0.85 + 0.35 * (1 - progress));
        p.radius += p.grow * (swirling ? 1.6 : 1) * dt;

        const fadeIn = Math.min(1, progress / 0.16);
        const fadeOut = Math.max(0, 1 - Math.max(0, (progress - 0.32) / 0.68));
        const a = p.alpha * fadeIn * fadeOut * fadeOut;
        if (a <= 0.002) continue;

        const puffTint = emptyNow
          ? i % 3 === 0
            ? '74, 162, 255'
            : i % 3 === 1
              ? '120, 196, 255'
              : '52, 128, 250'
          : p.tint;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        g.addColorStop(0, `rgba(${puffTint}, ${(a * (emptyNow ? 1.4 : 1.15)).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(${puffTint}, ${(a * (emptyNow ? 0.72 : 0.56)).toFixed(3)})`);
        g.addColorStop(1, `rgba(${puffTint}, 0)`);

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle curling smoke ribbons rendered with layered soft strokes (no slow ctx.filter blur)
      if (!compact) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let r = 0; r < 3; r++) {
          const cycle = (sec * 0.17 + r * 0.33) % 1;
          const opacity = Math.sin(cycle * Math.PI) * (emptyNow ? 0.28 : 0.16);
          const baseWidth = Math.max(2, w * (0.006 + r * 0.003));
          const startX = w * (0.52 + (r - 1) * 0.015);
          const startY = h * 0.44;
          const sway1 = Math.sin(sec * 0.8 + r * 2.1) * w * 0.075;
          const sway2 = Math.cos(sec * 0.55 + r * 1.7) * w * 0.11;
          const rgb = emptyNow ? '104, 186, 255' : '220, 228, 240';

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.bezierCurveTo(
            startX + sway1,
            startY - h * (0.14 + cycle * 0.08),
            startX - sway2 + w * 0.06,
            startY - h * (0.28 + cycle * 0.11),
            startX + sway1 * 0.8 + w * (0.08 - r * 0.05),
            startY - h * (0.42 + cycle * 0.14)
          );

          ctx.strokeStyle = `rgba(${rgb}, ${(opacity * 0.38).toFixed(3)})`;
          ctx.lineWidth = baseWidth * 2.2;
          ctx.stroke();

          ctx.strokeStyle = `rgba(${rgb}, ${(opacity * 0.82).toFixed(3)})`;
          ctx.lineWidth = baseWidth * 0.85;
          ctx.stroke();
        }
        ctx.restore();

        // Ambient haze motes drifting upward
        for (let m = 0; m < 10; m++) {
          drawMote(sec, m, emptyNow);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [compact, paused]);

  const drainPct = Math.round((1 - Math.max(0, Math.min(1, liquidPct))) * 100);
  const activeBubbles = getChamberBubbles(bubbleLevel);
  const bubbleContainerTop = isEmpty ? 0 : drainPct;
  const isGeneratedBar = isSwitchedCart && oilWindow.source === 'random-top-half';

  const oilWindowStyle = {
    left: `${oilWindow.left}%`,
    top: `${oilWindow.top}%`,
    width: `${oilWindow.width}%`,
    height: `${oilWindow.height}%`,
    borderRadius: oilWindow.borderRadius,
    transform: `translate(-50%, -50%) rotate(${oilWindow.rotate}deg)`,
  };

  const renderOilWindow = () => (
    <div
      className={`smoking-oil-window${isGeneratedBar ? ' is-generated-bar' : ''}${
        isGeneratedBar && oilWindow.style ? ` fluid-style-${oilWindow.style}` : ''
      }${isEmpty ? ' is-zero-oil' : ''}${
        bubbleLevel !== 'none' ? ` oil-bubble-${bubbleLevel}` : ''
      }${ripPulse ? ' is-ripping' : ''}`}
      style={oilWindowStyle}
      aria-hidden="true"
    >
      {isEmpty ? (
        <div className="smoking-oil-zero-film">
          <span className="smoking-oil-zero-streaks" />
          <span className="smoking-oil-zero-sheen" />
        </div>
      ) : isGeneratedBar ? (
        <>
          <div className="smoking-generated-track" />
          <div
            className="smoking-generated-oil-fill"
            style={{ height: `${Math.max(0, Math.min(100, liquidPct * 100)).toFixed(1)}%` }}
          >
            <span className="smoking-generated-oil-sheen" />
          </div>
          {liquidPct > 0.02 && liquidPct < 0.99 && (
            <span className="smoking-oil-meniscus" style={{ top: `${drainPct}%` }} />
          )}
          <span className="smoking-generated-ticks" />
        </>
      ) : (
        <>
          <div className="smoking-oil-drained" style={{ height: `${drainPct}%` }} />
          {liquidPct > 0.02 && liquidPct < 0.99 && (
            <span className="smoking-oil-meniscus" style={{ top: `${drainPct}%` }} />
          )}
        </>
      )}

      {activeBubbles.length > 0 && (
        <div className="smoking-oil-bubbles" style={{ top: `${bubbleContainerTop}%` }}>
          {activeBubbles.map((b, idx) => (
            <span
              key={idx}
              className={`oil-chamber-bubble oil-chamber-bubble-${bubbleLevel}`}
              style={{
                left: b.left,
                width: `${b.size}px`,
                height: `${b.size}px`,
                animationDelay: b.delay,
                animationDuration: b.duration,
                ['--bubble-drift' as string]: `${b.drift}px`,
              }}
            />
          ))}
        </div>
      )}

      {bubbleLevel !== 'none' && (
        <span
          className={`smoking-coil-glow${
            bubbleLevel === 'high' ? ' is-high' : bubbleLevel === 'med' ? ' is-med' : ''
          }${ripPulse ? ' is-pulse' : ''}`}
        />
      )}
    </div>
  );

  const showHitSequence = !compact && hitSeq > 0;

  return (
    <div className={`smoking-scene${zoomed ? ' smoking-scene-zoomed' : ''}`}>
      <div className={`smoking-sway-layer${isEmpty ? ' smoking-empty-shake' : ''}`}>
        <div
          key={showHitSequence ? `hit-hand-${hitSeq}` : 'hand-idle'}
          className={`smoking-hit-mover${showHitSequence ? ' is-hitting' : ''}`}
        >
          <div className="smoking-art-box">
            <img
              src={isSwitchedCart && vapeImageSrc ? SMOKING_HAND_BACK_SRC : SMOKING_SCENE_SRC}
              alt={
                isSwitchedCart
                  ? 'Hand holding selected vape model with curling smoke'
                  : 'Hand holding black and gold disposable vape with curling smoke'
              }
              className="smoking-base-img"
              draggable={false}
            />

            {isSwitchedCart && vapeImageSrc && gripPlacement ? (
              <>
                <div
                  className="smoking-held-vape-slot"
                  style={{
                    left: `${gripPlacement.cxPct}%`,
                    top: `${gripPlacement.cyPct}%`,
                    width: `${gripPlacement.widthPct}%`,
                    height: `${gripPlacement.heightPct}%`,
                    transform: `translate(-50%, -50%) rotate(${gripPlacement.rotateDeg}deg)`,
                  }}
                >
                  <div className="smoking-held-vape-frame">
                    <img
                      src={vapeImageSrc}
                      alt="Selected cart model held in hand"
                      className="smoking-held-vape-img"
                      draggable={false}
                    />
                    {renderOilWindow()}
                    <span
                      className="smoking-oil-glow"
                      aria-hidden="true"
                      style={{
                        left: `${oilWindow.left}%`,
                        top: `${oilWindow.top}%`,
                        width: `${Math.max(oilWindow.width * 1.4, 14)}%`,
                        height: `${Math.max(oilWindow.height * 1.2, 16)}%`,
                        ['--oil-rot' as string]: `${oilWindow.rotate}deg`,
                        opacity: isEmpty
                          ? bubbleLevel === 'high'
                            ? 0.44
                            : 0.16
                          : 0.2 + liquidPct * 0.44,
                      }}
                    />
                  </div>
                </div>

                {/* Real thumb + curled lower fingertips overlapping IN FRONT of the held vape */}
                <img
                  src={SMOKING_HAND_FRONT_SRC}
                  alt=""
                  className="smoking-hand-front-img"
                  aria-hidden="true"
                  draggable={false}
                />

                {!compact && onHitCart && (
                  <button
                    type="button"
                    className="smoking-cart-hit-zone"
                    style={{
                      left: `${gripPlacement.cxPct}%`,
                      top: `${gripPlacement.cyPct}%`,
                      width: `${Math.max(12, gripPlacement.widthPct + 4)}%`,
                      height: `${Math.max(18, gripPlacement.heightPct + 4)}%`,
                      transform: `translate(-50%, -50%) rotate(${gripPlacement.rotateDeg}deg)`,
                    }}
                    aria-label="Hit the cart"
                    title="Tap cart to take a hit"
                    onClick={(e) => {
                      e.stopPropagation();
                      onHitCart();
                    }}
                  />
                )}
              </>
            ) : (
              <>
                {renderOilWindow()}

                {/* Invisible direct hit target on the vape body so users can rip the cart right in view */}
                {!compact && onHitCart && (
                  <button
                    type="button"
                    className="smoking-cart-hit-zone"
                    aria-label="Hit the cart"
                    title="Tap cart to take a hit"
                    onClick={(e) => {
                      e.stopPropagation();
                      onHitCart();
                    }}
                  />
                )}

                {/* Subtle warm living shimmer on the amber oil window proportional to remaining liquid */}
                <span
                  className="smoking-oil-glow"
                  aria-hidden="true"
                  style={{
                    ['--oil-rot' as string]: '8.5deg',
                    opacity: isEmpty
                      ? bubbleLevel === 'high'
                        ? 0.42
                        : 0.16
                      : 0.22 + liquidPct * 0.48,
                  }}
                />
              </>
            )}

            {isEmpty && <span className="smoking-blue-tint-veil" aria-hidden="true" />}
            <canvas ref={canvasRef} className="smoking-smoke-canvas" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Full-screen exhale smoke plume blown out while the hand goes off-screen */}
      {showHitSequence && (
        <div
          key={`hit-exhale-${hitSeq}`}
          className={`smoking-exhale-layer${isEmpty ? ' is-blue-exhale' : ''}`}
          aria-hidden="true"
        >
          <span className="exhale-plume exhale-plume-core" />
          <span className="exhale-plume exhale-plume-left" />
          <span className="exhale-plume exhale-plume-right" />
          <span className="exhale-plume exhale-plume-high" />
          <span className="exhale-plume exhale-plume-billow" />
          <span className="exhale-plume exhale-plume-veil" />
        </div>
      )}

      <div className={`smoking-ambient-haze${isEmpty ? ' is-blue-haze' : ''}`} aria-hidden="true" />
      <div className="smoking-vignette" aria-hidden="true" />
    </div>
  );
}

interface HangingLiquidSignProps {
  sizeLabel: string;
  hitsUsed: number;
  capacity: number;
  onRefill: () => void;
}

function HangingLiquidSign({
  sizeLabel,
  hitsUsed,
  capacity,
  onRefill,
}: HangingLiquidSignProps) {
  const remaining = Math.max(0, capacity - hitsUsed);
  const { liquidPct: pct, isEmpty, zeroRipCount, bubbleLevel } = getOilState(hitsUsed, capacity);
  const pctDisplay = Math.round(pct * 100);
  const vialBubbles = getVialBubbles(bubbleLevel);

  const [expanded, setExpanded] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const oilFillRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const velRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const movedRef = useRef(false);

  const applyPendulumTransform = useCallback((deg: number) => {
    if (anchorRef.current) {
      anchorRef.current.style.transform = `translateX(-50%) rotate(${deg.toFixed(2)}deg)`;
    }
    if (oilFillRef.current) {
      const tilt = Math.max(-10, Math.min(10, -deg * 0.65));
      oilFillRef.current.style.transform = `skewX(${tilt.toFixed(1)}deg)`;
    }
  }, []);

  // Damped pendulum physics driven via direct DOM transforms (zero React re-renders per frame)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      if (document.hidden) {
        lastTs = now;
        rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;
      if (!draggingRef.current) {
        const breeze = Math.sin(now / 1900) * 1.15;
        const accel = -22 * (angleRef.current - breeze) - 3.6 * velRef.current;
        velRef.current += accel * dt;
        angleRef.current += velRef.current * dt;
        if (Math.abs(angleRef.current) > 0.005 || Math.abs(velRef.current) > 0.005) {
          applyPendulumTransform(angleRef.current);
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [applyPendulumTransform]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    draggingRef.current = true;
    movedRef.current = false;
    lastXRef.current = e.clientX;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      if (Math.abs(dx) > 3) movedRef.current = true;
      lastXRef.current = e.clientX;
      angleRef.current = Math.max(-18, Math.min(18, angleRef.current + dx * 0.22));
      velRef.current = dx * 1.6;
      applyPendulumTransform(angleRef.current);
    },
    [applyPendulumTransform]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!movedRef.current) {
      // Playful realistic knock + toggle inline Refill panel
      velRef.current += (angleRef.current >= 0 ? -1 : 1) * 42;
      setExpanded((prev) => !prev);
    }
  }, []);

  return (
    <div
      ref={anchorRef}
      className="hanging-sign-anchor"
      style={{ transform: 'translateX(-50%) rotate(0deg)' }}
    >
      {/* 3 realistic hanging cords/chains attached across top edge */}
      <div className="hanging-cords" aria-hidden="true">
        <span className="hanging-cord hanging-cord-left" />
        <span className="hanging-cord hanging-cord-center" />
        <span className="hanging-cord hanging-cord-right" />
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={`Liquid level: ${pctDisplay}% (${remaining} of ${capacity} hits left for ${sizeLabel}). Click to toggle refill or drag to swing.`}
        className={`hanging-sign-plaque${expanded ? ' is-expanded' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            velRef.current += 36;
            setExpanded((prev) => !prev);
          }
        }}
      >
        <div className="hanging-eyelets" aria-hidden="true">
          <span className="hanging-eyelet" />
          <span className="hanging-eyelet" />
          <span className="hanging-eyelet" />
        </div>

        <div className="hanging-sign-title">Liquid Level</div>

        {/* Realistic glass vial displaying live amber oil (or dark streaky amber residue at 0) sloshing inside */}
        <div
          className={`liquid-vial${isEmpty ? ' is-zero-oil' : ''}${
            bubbleLevel !== 'none' ? ` vial-bubble-${bubbleLevel}` : ''
          }`}
          aria-hidden="true"
        >
          {isEmpty ? (
            <div className="liquid-zero-film">
              <span className="liquid-zero-streaks" />
              <span className="liquid-zero-sheen" />
            </div>
          ) : (
            <div
              ref={oilFillRef}
              className="liquid-oil-fill"
              style={{
                width: `${Math.max(0, Math.min(100, pct * 100)).toFixed(1)}%`,
                transform: 'skewX(0deg)',
              }}
            >
              <span className="liquid-oil-sheen" />
              {pct > 0.08 && bubbleLevel === 'none' && (
                <>
                  <span className="liquid-bubble liquid-bubble-1" />
                  <span className="liquid-bubble liquid-bubble-2" />
                </>
              )}
            </div>
          )}

          {vialBubbles.length > 0 && (
            <div
              className="liquid-vial-bubbles"
              style={{
                width: isEmpty ? '100%' : `${Math.max(12, Math.min(100, pct * 100)).toFixed(1)}%`,
              }}
            >
              {vialBubbles.map((b, idx) => (
                <span
                  key={idx}
                  className={`vial-live-bubble vial-live-bubble-${bubbleLevel}`}
                  style={{
                    left: b.left,
                    width: `${b.size}px`,
                    height: `${b.size}px`,
                    animationDelay: b.delay,
                    animationDuration: b.duration,
                    ['--bubble-drift' as string]: `${b.drift}px`,
                  }}
                />
              ))}
            </div>
          )}

          <div className="liquid-vial-ticks">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="hanging-sign-meta tabular-nums">
          <span>{pctDisplay}%</span>
          <span aria-hidden="true">·</span>
          <span>
            {isEmpty && zeroRipCount > 0
              ? `Empty +${zeroRipCount}`
              : `${remaining}/${capacity} hits`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{sizeLabel}</span>
        </div>

        {expanded && (
          <div
            className="hanging-sign-actions"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="hanging-refill-btn"
              onClick={(e) => {
                e.stopPropagation();
                velRef.current -= 28;
                onRefill();
              }}
            >
              {hitsUsed === 0 ? 'Full' : 'Refill'}
            </button>
            <span className="hanging-sign-note">
              {sizeLabel} drains in {capacity} hits
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface CamRecordingOverlayProps {
  open: boolean;
  onClose: () => void;
  sizeLabel: string;
  hitsUsed: number;
  onRefill: () => void;
  onHitCart?: () => void;
  vapeImageSrc?: string;
  vapeCategory?: string;
  cartKey?: string;
}

function formatTimer(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

let cachedGrandpaAudioUrl: string | null = null;
let grandpaAudioFetchPromise: Promise<string | null> | null = null;
let activeGrandpaAudio: HTMLAudioElement | null = null;

function stopGrandpaAudio() {
  if (activeGrandpaAudio) {
    try {
      activeGrandpaAudio.pause();
      activeGrandpaAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeGrandpaAudio = null;
  }
}

function loadGrandpaAudioUrl(): Promise<string | null> {
  if (cachedGrandpaAudioUrl) return Promise.resolve(cachedGrandpaAudioUrl);
  if (grandpaAudioFetchPromise) return grandpaAudioFetchPromise;

  grandpaAudioFetchPromise = fetch('/api/grandpa-empty-voice')
    .then(async (res) => {
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size < 64) return null;
      cachedGrandpaAudioUrl = URL.createObjectURL(blob);
      return cachedGrandpaAudioUrl;
    })
    .catch(() => null)
    .finally(() => {
      grandpaAudioFetchPromise = null;
    });

  return grandpaAudioFetchPromise;
}

function speakGrandpaBrowserFallback() {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance('Get a new one. Then hit the road, dude.');
    // Normal-paced, low, dry older-man cadence as a graceful fallback if the audio clip is unavailable
    utter.rate = 0.94;
    utter.pitch = 0.62;
    utter.volume = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /david|mark|fred|daniel|alex|george|richard|arthur|en-us.*male/i.test(v.name)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function speakEmptyGrandpaLine() {
  stopGrandpaAudio();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }

  void loadGrandpaAudioUrl().then((url) => {
    if (!url) {
      speakGrandpaBrowserFallback();
      return;
    }
    try {
      const audio = new Audio(url);
      audio.volume = 0.88;
      activeGrandpaAudio = audio;
      audio.onended = () => {
        if (activeGrandpaAudio === audio) activeGrandpaAudio = null;
      };
      void audio.play().catch(() => {
        if (activeGrandpaAudio === audio) activeGrandpaAudio = null;
        speakGrandpaBrowserFallback();
      });
    } catch {
      speakGrandpaBrowserFallback();
    }
  });
}

export function CamRecordingOverlay({
  open,
  onClose,
  sizeLabel,
  hitsUsed,
  onRefill,
  onHitCart,
  vapeImageSrc,
  vapeCategory,
  cartKey,
}: CamRecordingOverlayProps) {
  const [recording, setRecording] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [caughtVisible, setCaughtVisible] = useState(false);
  const [ripPulse, setRipPulse] = useState(false);
  const [hitSeq, setHitSeq] = useState(0);
  const caughtTriggeredRef = useRef(false);
  const caughtTimerRef = useRef<number | null>(null);
  const ripPulseTimerRef = useRef<number | null>(null);
  const hitAnimTimerRef = useRef<number | null>(null);
  const emptySpokenRef = useRef(false);
  const prevHitsRef = useRef(hitsUsed);

  const capacity = useMemo(() => getHitsCapacityForSize(sizeLabel), [sizeLabel]);
  const { liquidPct, isEmpty, bubbleLevel } = getOilState(hitsUsed, capacity);

  const triggerRipPulse = useCallback(() => {
    setRipPulse(true);
    setHitSeq((prev) => prev + 1);
    if (ripPulseTimerRef.current !== null) window.clearTimeout(ripPulseTimerRef.current);
    ripPulseTimerRef.current = window.setTimeout(() => {
      ripPulseTimerRef.current = null;
      setRipPulse(false);
    }, 1050);
    if (hitAnimTimerRef.current !== null) window.clearTimeout(hitAnimTimerRef.current);
    hitAnimTimerRef.current = window.setTimeout(() => {
      hitAnimTimerRef.current = null;
      setHitSeq(0);
    }, 2950);
  }, []);

  useEffect(() => {
    if (open && hitsUsed > prevHitsRef.current) {
      triggerRipPulse();
    }
    prevHitsRef.current = hitsUsed;
  }, [open, hitsUsed, triggerRipPulse]);

  const handleHitCart = useCallback(() => {
    triggerRipPulse();
    onHitCart?.();
  }, [onHitCart, triggerRipPulse]);

  const stopSpeech = useCallback(() => {
    stopGrandpaAudio();
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }, []);

  const speakCaughtLine = useCallback(() => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance("Nah sorry, you're caught in 4k bro");
      utter.rate = 0.96;
      utter.pitch = 0.92;
      utter.volume = 0.65;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /david|mark|daniel|alex|fred|en-us/i.test(`${v.name} ${v.lang}`)) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) {
      if (caughtTimerRef.current !== null) {
        window.clearTimeout(caughtTimerRef.current);
        caughtTimerRef.current = null;
      }
      if (hitAnimTimerRef.current !== null) {
        window.clearTimeout(hitAnimTimerRef.current);
        hitAnimTimerRef.current = null;
      }
      stopSpeech();
      setCaughtVisible(false);
      setHitSeq(0);
      caughtTriggeredRef.current = false;
      emptySpokenRef.current = false;
      return;
    }
    setRecording(true);
    setElapsedSec(0);
    setZoomed(false);
    setCaughtVisible(false);
    caughtTriggeredRef.current = false;
    emptySpokenRef.current = false;
  }, [open, stopSpeech]);

  // Preload the grandpa voice clip as soon as the phone opens so empty playback is instant
  useEffect(() => {
    if (open && liquidPct <= 0.4) {
      void loadGrandpaAudioUrl();
    }
  }, [open, liquidPct]);

  // Speak slightly crabby grandpa cue once whenever the camera view opens/reaches empty cart; reset when refilled or switched
  useEffect(() => {
    if (!isEmpty) {
      emptySpokenRef.current = false;
      return;
    }
    if (!open || emptySpokenRef.current) return;
    emptySpokenRef.current = true;
    speakEmptyGrandpaLine();
  }, [open, isEmpty]);

  useEffect(() => {
    return () => {
      if (caughtTimerRef.current !== null) window.clearTimeout(caughtTimerRef.current);
      if (ripPulseTimerRef.current !== null) window.clearTimeout(ripPulseTimerRef.current);
      if (hitAnimTimerRef.current !== null) window.clearTimeout(hitAnimTimerRef.current);
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    if (!open || !recording) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, recording]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleRecordClick = useCallback(() => {
    if (!caughtTriggeredRef.current) {
      caughtTriggeredRef.current = true;
      setCaughtVisible(true);
      speakCaughtLine();
      if (caughtTimerRef.current !== null) window.clearTimeout(caughtTimerRef.current);
      caughtTimerRef.current = window.setTimeout(() => {
        caughtTimerRef.current = null;
        setCaughtVisible(false);
      }, 4500);
    }
    setRecording((prev) => !prev);
  }, [speakCaughtLine]);

  if (!open) return null;

  return (
    <div
      className="cam-modal-scrim"
      role="dialog"
      aria-modal="true"
      aria-label="Camera recording view"
      onClick={onClose}
    >
      {/* Top 3-cord hanging interactable Liquid Level sign */}
      <div onClick={(e) => e.stopPropagation()}>
        <HangingLiquidSign
          sizeLabel={sizeLabel}
          hitsUsed={hitsUsed}
          capacity={capacity}
          onRefill={() => {
            emptySpokenRef.current = false;
            onRefill();
          }}
        />
      </div>

      {/* Cropped realistic phone bezel framing the animated smoking vape scene */}
      <div className="cam-phone-stage" onClick={(e) => e.stopPropagation()}>
        <div className="cam-screen-window">
          <SmokingScene
            liquidPct={liquidPct}
            bubbleLevel={bubbleLevel}
            ripPulse={ripPulse}
            hitSeq={hitSeq}
            zoomed={zoomed}
            onHitCart={onHitCart ? handleHitCart : undefined}
            vapeImageSrc={vapeImageSrc}
            vapeCategory={vapeCategory}
            cartKey={cartKey}
          />

          {/* Subtle camera rule-of-thirds grid */}
          <div className="cam-thirds-grid" aria-hidden="true">
            <span className="grid-v grid-v1" />
            <span className="grid-v grid-v2" />
            <span className="grid-h grid-h1" />
            <span className="grid-h grid-h2" />
          </div>

          {/* Live camera recording HUD */}
          <div className="cam-top-hud">
            <button
              type="button"
              className="cam-close-btn"
              aria-label="Close camera recording"
              onClick={onClose}
            >
              Close
            </button>
            <div className={`cam-rec-timer tabular-nums${recording ? ' is-rec' : ''}`}>
              <span className="cam-rec-dot" aria-hidden="true" />
              <span>{formatTimer(elapsedSec)}</span>
            </div>
            <span className="cam-hud-spacer" aria-hidden="true" />
          </div>

          <div className="cam-right-hud">
            <button
              type="button"
              className="cam-zoom-btn tabular-nums"
              aria-label={zoomed ? 'Zoom out to 1x' : 'Zoom in to 1.4x'}
              onClick={() => setZoomed((prev) => !prev)}
            >
              {zoomed ? '1.4x' : '1x'}
            </button>
            <button
              type="button"
              className={`cam-record-btn${recording ? ' is-recording' : ''}`}
              aria-label={recording ? 'Pause recording' : 'Resume recording'}
              onClick={handleRecordClick}
            >
              <span className="cam-record-core" />
            </button>
          </div>

          {/* Subtle empty-cart caption cue matching the crabby grandpa voice */}
          {isEmpty && (
            <button
              type="button"
              className="cam-empty-prompt"
              onClick={speakEmptyGrandpaLine}
              aria-label="Replay empty cart message"
            >
              Get a new one · Hit the road dude
            </button>
          )}

          {/* TGIF man pops his head out on first press of the record button */}
          {caughtVisible && (
            <button
              type="button"
              className="cam-caught-pop"
              aria-label="Dismiss caught in 4k popup"
              onClick={() => {
                setCaughtVisible(false);
                stopSpeech();
              }}
            >
              <div className="cam-caught-bubble">
                Nah sorry, you&apos;re caught in 4k bro
              </div>
              <img
                src={TGIF_SRC}
                alt="TGIF man peeking out"
                className="cam-caught-head"
                draggable={false}
              />
            </button>
          )}

          {/* Occasional realistic moving corner glass reflections */}
          <div className="cam-glass-reflections" aria-hidden="true">
            <span className="cam-corner-sheen cam-sheen-tl" />
            <span className="cam-corner-sheen cam-sheen-br" />
            <span className="cam-corner-sweep" />
          </div>
        </div>

        {/* Real cropped phone frame with hand, background, and skatepark center removed */}
        <img
          src={PHONE_FRAME_SRC}
          alt=""
          className="cam-phone-bezel-img"
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </div>
  );
}

interface CamPhoneButtonProps {
  onClick: () => void;
  sizeLabel: string;
  hitsUsed: number;
  vapeImageSrc?: string;
  vapeCategory?: string;
  cartKey?: string;
  paused?: boolean;
}

export function CamPhoneButton({
  onClick,
  sizeLabel,
  hitsUsed,
  vapeImageSrc,
  vapeCategory,
  cartKey,
  paused = false,
}: CamPhoneButtonProps) {
  const capacity = useMemo(() => getHitsCapacityForSize(sizeLabel), [sizeLabel]);
  const { liquidPct, bubbleLevel } = getOilState(hitsUsed, capacity);
  // Driven by the cart's liquid hits used up to its selected gram capacity
  const riseProgress = Math.max(0, Math.min(1, hitsUsed / capacity));

  // Bottom stays strictly pinned above the middle Nixie counter while top rises and expands slightly horizontally
  const btnWidth = Math.round(146 + riseProgress * 50); // 146px -> 196px
  const btnHeight = Math.round(74 + riseProgress * 50); // 74px -> 124px

  const shakeLevel =
    riseProgress >= 1
      ? ' cam-btn-shake-max'
      : riseProgress >= 0.7
        ? ' cam-btn-shake-med'
        : riseProgress >= 0.35
          ? ' cam-btn-shake-mild'
          : '';

  return (
    <button
      type="button"
      className={`cam-phone-btn${shakeLevel}`}
      style={{
        width: `${btnWidth}px`,
        height: `${btnHeight}px`,
        ['--rise-p' as string]: riseProgress.toFixed(3),
      }}
      aria-label={`Open camera recording view (${Math.min(hitsUsed, capacity)} of ${capacity} hits used for ${sizeLabel})`}
      onClick={onClick}
    >
      <div className="cam-btn-screen">
        <SmokingScene
          compact
          paused={paused}
          liquidPct={liquidPct}
          bubbleLevel={bubbleLevel}
          vapeImageSrc={vapeImageSrc}
          vapeCategory={vapeCategory}
          cartKey={cartKey}
        />
        <span className="cam-btn-rec-dot" aria-hidden="true" />
        <span className="cam-btn-glint" aria-hidden="true" />
      </div>
      <img
        src={PHONE_FRAME_SRC}
        alt=""
        className="cam-phone-bezel-img"
        aria-hidden="true"
        draggable={false}
      />
    </button>
  );
}
