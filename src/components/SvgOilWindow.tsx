import { type FluidStyle, getMeetImageRect, type OilWindowBox } from '../utils/oilWindow';
import type { OilBubbleLevel } from './CamRecordingOverlay';

interface SvgOilWindowProps {
  /** Unique SVG clipPath/gradient id prefix so multiple instances never collide */
  idPrefix: string;
  /** Target SVG <image> box matching preserveAspectRatio="xMidYMid meet" */
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  oilWindow: OilWindowBox | null;
  liquidPct: number;
  bubbleLevel: OilBubbleLevel;
}

function renderShapeElement(
  style: FluidStyle | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  rx: number,
  extraProps?: React.SVGProps<SVGElement>
) {
  switch (style) {
    case 'porthole':
    case 'eye-lens':
      return (
        <ellipse
          cx={x + w / 2}
          cy={y + h / 2}
          rx={w / 2}
          ry={h / 2}
          {...(extraProps as React.SVGProps<SVGEllipseElement>)}
        />
      );
    case 'heart-vial': {
      const d = `M ${x + w * 0.5} ${y + h * 0.96}
        C ${x + w * 0.06} ${y + h * 0.66}, ${x + w * 0.0} ${y + h * 0.28}, ${x + w * 0.27} ${y + h * 0.12}
        C ${x + w * 0.42} ${y + h * 0.04}, ${x + w * 0.5} ${y + h * 0.18}, ${x + w * 0.5} ${y + h * 0.24}
        C ${x + w * 0.5} ${y + h * 0.18}, ${x + w * 0.58} ${y + h * 0.04}, ${x + w * 0.73} ${y + h * 0.12}
        C ${x + w * 1.0} ${y + h * 0.28}, ${x + w * 0.94} ${y + h * 0.66}, ${x + w * 0.5} ${y + h * 0.96} Z`;
      return <path d={d} {...(extraProps as React.SVGProps<SVGPathElement>)} />;
    }
    case 'diamond-prism': {
      const pts = `${x + w * 0.5},${y} ${x + w},${y + h * 0.5} ${x + w * 0.5},${y + h} ${x},${y + h * 0.5}`;
      return <polygon points={pts} {...(extraProps as React.SVGProps<SVGPolygonElement>)} />;
    }
    case 'hex-core': {
      const pts = `${x + w * 0.25},${y + h * 0.04} ${x + w * 0.75},${y + h * 0.04} ${x + w * 0.98},${y + h * 0.5} ${x + w * 0.75},${y + h * 0.96} ${x + w * 0.25},${y + h * 0.96} ${x + w * 0.02},${y + h * 0.5}`;
      return <polygon points={pts} {...(extraProps as React.SVGProps<SVGPolygonElement>)} />;
    }
    case 'flask-drop': {
      const d = `M ${x + w * 0.5} ${y + h * 0.02}
        C ${x + w * 0.66} ${y + h * 0.24}, ${x + w * 0.96} ${y + h * 0.52}, ${x + w * 0.94} ${y + h * 0.74}
        C ${x + w * 0.92} ${y + h * 0.92}, ${x + w * 0.72} ${y + h * 0.99}, ${x + w * 0.5} ${y + h * 0.99}
        C ${x + w * 0.28} ${y + h * 0.99}, ${x + w * 0.08} ${y + h * 0.92}, ${x + w * 0.06} ${y + h * 0.74}
        C ${x + w * 0.04} ${y + h * 0.52}, ${x + w * 0.34} ${y + h * 0.24}, ${x + w * 0.5} ${y + h * 0.02} Z`;
      return <path d={d} {...(extraProps as React.SVGProps<SVGPathElement>)} />;
    }
    case 'banner-tank':
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={Math.min(3.5, Math.min(w, h) * 0.22)}
          ry={Math.min(3.5, Math.min(w, h) * 0.22)}
          {...(extraProps as React.SVGProps<SVGRectElement>)}
        />
      );
    default:
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={rx}
          ry={rx}
          {...(extraProps as React.SVGProps<SVGRectElement>)}
        />
      );
  }
}

/**
 * Renders the live vertical draining oil window (detected tank or one of 8 fun custom shapes),
 * meniscus line, bubbling stages, and zero-oil dark streaky amber finish directly in SVG
 * coordinates so it stays locked to the vape on #hit and inside EggAndGuy's hand.
 */
export function SvgOilWindow({
  idPrefix,
  boxX,
  boxY,
  boxW,
  boxH,
  oilWindow,
  liquidPct,
  bubbleLevel,
}: SvgOilWindowProps) {
  if (!oilWindow) return null;

  const rect = getMeetImageRect(boxX, boxY, boxW, boxH, oilWindow.imgW, oilWindow.imgH);
  const w = Math.max(3.2, (oilWindow.width / 100) * rect.w);
  const h = Math.max(5.5, (oilWindow.height / 100) * rect.h);
  const cx = rect.x + (oilWindow.left / 100) * rect.w;
  const cy = rect.y + (oilWindow.top / 100) * rect.h;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const rx =
    oilWindow.source === 'random-top-half' || oilWindow.borderRadius === '999px'
      ? Math.min(w / 2, h / 2)
      : Math.min(1.6, w * 0.25);

  const clampedPct = Math.max(0, Math.min(1, liquidPct));
  const isEmpty = clampedPct <= 0;
  const isGenerated = oilWindow.source === 'random-top-half';
  const style = isGenerated ? oilWindow.style : undefined;
  const fillH = h * clampedPct;
  const drainH = h - fillH;
  const meniscusY = y + drainH;

  const clipId = `${idPrefix}-oil-clip`;
  const amberGradId = `${idPrefix}-oil-amber`;
  const zeroGradId = `${idPrefix}-oil-zero`;
  const streakGradId = `${idPrefix}-oil-streak`;

  const bubbleCount =
    bubbleLevel === 'high' ? 8 : bubbleLevel === 'med' ? 5 : bubbleLevel === 'med-low' ? 3 : 0;

  return (
    <g
      className="svg-oil-window"
      transform={oilWindow.rotate ? `rotate(${oilWindow.rotate} ${cx} ${cy})` : undefined}
      pointerEvents="none"
    >
      <defs>
        <clipPath id={clipId}>{renderShapeElement(style, x, y, w, h, rx)}</clipPath>
        <linearGradient id={amberGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="32%" stopColor="#f59e0b" />
          <stop offset="56%" stopColor="#fde68a" />
          <stop offset="82%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={zeroGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040201" />
          <stop offset="48%" stopColor="#140a04" />
          <stop offset="82%" stopColor="#211005" />
          <stop offset="100%" stopColor="#050301" />
        </linearGradient>
        <linearGradient id={streakGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b0b02" stopOpacity="0.85" />
          <stop offset="28%" stopColor="#b45f12" stopOpacity="0.62" />
          <stop offset="46%" stopColor="#0c0502" stopOpacity="0.92" />
          <stop offset="68%" stopColor="#d98218" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#070301" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {isEmpty ? (
          <>
            <rect x={x} y={y} width={w} height={h} fill={`url(#${zeroGradId})`} />
            <rect
              x={x - w * 0.15}
              y={y}
              width={w * 1.3}
              height={h}
              fill={`url(#${streakGradId})`}
              className="svg-oil-zero-sheen"
            />
            <line
              x1={x + w * 0.28}
              y1={y}
              x2={x + w * 0.22}
              y2={y + h}
              stroke="#d98218"
              strokeWidth={Math.max(0.45, w * 0.11)}
              strokeOpacity="0.52"
            />
            <line
              x1={x + w * 0.72}
              y1={y}
              x2={x + w * 0.66}
              y2={y + h}
              stroke="#f5a634"
              strokeWidth={Math.max(0.35, w * 0.08)}
              strokeOpacity="0.38"
            />
          </>
        ) : isGenerated ? (
          <>
            <rect x={x} y={y} width={w} height={h} fill="#090a0e" fillOpacity="0.88" />
            {fillH > 0.2 && (
              <rect
                x={x}
                y={y + drainH}
                width={w}
                height={fillH}
                fill={`url(#${amberGradId})`}
                style={{ transition: 'y 0.35s ease, height 0.35s ease' }}
              />
            )}
            <rect
              x={x + w * 0.2}
              y={y + 0.5}
              width={Math.max(0.45, w * 0.2)}
              height={Math.max(0, h - 1)}
              fill="#fff8dc"
              opacity="0.3"
            />
            {[0.25, 0.5, 0.75].map((tick) => (
              <line
                key={tick}
                x1={x}
                y1={y + h * tick}
                x2={x + w}
                y2={y + h * tick}
                stroke="#ffffff"
                strokeOpacity="0.28"
                strokeWidth="0.35"
              />
            ))}
          </>
        ) : (
          drainH > 0.1 && (
            <rect
              x={x}
              y={y}
              width={w}
              height={drainH}
              fill="#0a0c10"
              fillOpacity="0.88"
              style={{ transition: 'height 0.35s ease' }}
            />
          )
        )}

        {!isEmpty && clampedPct > 0.02 && clampedPct < 0.99 && (
          <line
            x1={x}
            y1={meniscusY}
            x2={x + w}
            y2={meniscusY}
            stroke="#fde68a"
            strokeWidth={Math.max(0.6, h * 0.05)}
            strokeOpacity="0.95"
          />
        )}

        {bubbleCount > 0 &&
          Array.from({ length: bubbleCount }, (_, i) => {
            const bFracX = 0.2 + ((i * 0.29 + 0.13) % 0.62);
            const bRad = Math.max(0.5, Math.min(w * 0.18, 0.95 + (i % 3) * 0.25));
            const baseStartY = isEmpty
              ? y + h - bRad
              : Math.min(y + h - bRad, meniscusY + Math.max(bRad, fillH * 0.85));
            const dur =
              bubbleLevel === 'high'
                ? 0.55 + (i % 4) * 0.12
                : bubbleLevel === 'med'
                  ? 1.0 + (i % 3) * 0.22
                  : 1.7 + (i % 3) * 0.35;
            return (
              <circle
                key={i}
                cx={x + w * bFracX}
                cy={baseStartY}
                r={bRad}
                fill={bubbleLevel === 'high' ? '#fef08a' : '#fcd34d'}
                stroke="#78350f"
                strokeWidth="0.25"
                className="svg-oil-bubble"
                style={{
                  animationDuration: `${dur.toFixed(2)}s`,
                  animationDelay: `-${((i * 0.21) % dur).toFixed(2)}s`,
                  ['--svg-bubble-rise' as string]: `-${Math.max(3, (isEmpty ? h : fillH) * 0.92).toFixed(1)}px`,
                }}
              />
            );
          })}
      </g>

      {/* Crisp matching outline bezel for generated fluid gauges (extra bold lens ring for eye-lens!) */}
      {isGenerated &&
        renderShapeElement(style, x, y, w, h, rx, {
          fill: 'none',
          stroke: isEmpty
            ? 'rgba(217, 130, 24, 0.82)'
            : style === 'eye-lens'
              ? 'rgba(255, 248, 220, 0.92)'
              : 'rgba(226, 232, 240, 0.68)',
          strokeWidth: style === 'eye-lens' ? 1.25 : 0.78,
        })}

      {/* Specular arc highlight for eye-lens and porthole */}
      {isGenerated && (style === 'eye-lens' || style === 'porthole') && (
        <path
          d={`M ${x + w * 0.24} ${y + h * 0.34} Q ${x + w * 0.34} ${y + h * 0.16} ${x + w * 0.54} ${y + h * 0.18}`}
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth={Math.max(0.5, w * 0.06)}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
