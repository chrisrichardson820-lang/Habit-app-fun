import type { RefObject } from 'react';
import type { OilWindowBox } from '../utils/oilWindow';
import type { OilBubbleLevel } from './CamRecordingOverlay';
import type { VisualMode } from './ModeToggle';
import { SvgOilWindow } from './SvgOilWindow';

interface EggAndGuyProps {
  eggRef: RefObject<SVGSVGElement | null>;
  guyRef: RefObject<SVGSVGElement | null>;
  smokeCanvasRef: RefObject<HTMLCanvasElement | null>;
  cracked: boolean;
  showEgg: boolean;
  showGuy: boolean;
  showGuyVape: boolean;
  vapeSrc: string;
  showSecondaryVape?: boolean;
  secondaryVapeSrc?: string;
  mode: VisualMode;
  oilWindow?: OilWindowBox | null;
  secondaryOilWindow?: OilWindowBox | null;
  liquidPct?: number;
  bubbleLevel?: OilBubbleLevel;
  goldenEgg?: boolean;
}

const REAL_GUY_SRC = '/assets/aistudio/images__8__86d29608.jpg';
const EGG_TOP_PATH = 'M8 66Q12 4 50 4Q88 4 92 66L78 56L64 70L50 56L36 70L22 56Z';
const EGG_LOW_PATH = 'M8 66L22 56L36 70L50 56L64 70L78 56L92 66Q90 116 50 116Q10 116 8 66Z';

export function EggAndGuy({
  eggRef,
  guyRef,
  smokeCanvasRef,
  cracked,
  showEgg,
  showGuy,
  showGuyVape,
  vapeSrc,
  showSecondaryVape = false,
  secondaryVapeSrc = '',
  mode,
  oilWindow = null,
  secondaryOilWindow = null,
  liquidPct = 1,
  bubbleLevel = 'none',
  goldenEgg = false,
}: EggAndGuyProps) {
  const isReal = mode === 'realistic';
  const eggStroke = goldenEgg
    ? isReal
      ? 'rgba(255, 249, 196, 0.85)'
      : '#5c3404'
    : isReal
      ? 'rgba(255,255,255,0.28)'
      : '#1a0b22';
  const eggFill = goldenEgg
    ? 'url(#gold-egg-grad)'
    : isReal
      ? 'url(#real-egg-grad)'
      : '#fff1cf';
  const eggFilter = goldenEgg
    ? 'drop-shadow(0 0 18px rgba(250, 204, 21, 0.88)) drop-shadow(0 14px 24px rgba(0, 0, 0, 0.6))'
    : isReal
      ? 'drop-shadow(0 16px 24px rgba(0, 0, 0, 0.58))'
      : undefined;

  return (
    <>
      <svg
        ref={eggRef}
        id="egg"
        viewBox="0 0 100 120"
        aria-hidden="true"
        stroke={eggStroke}
        strokeWidth={isReal ? '1.8' : '4'}
        strokeLinejoin="round"
        fill={eggFill}
        className={`${cracked ? 'egg-crack' : ''}${goldenEgg ? ' egg-golden' : ''}`.trim() || undefined}
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 130,
          zIndex: 3,
          display: showEgg ? 'block' : 'none',
          pointerEvents: 'none',
          overflow: 'visible',
          filter: eggFilter,
        }}
      >
        <defs>
          {isReal && (
            <radialGradient id="real-egg-grad" cx="0.36" cy="0.28" r="0.78">
              <stop offset="0%" stopColor="#fffaf2" />
              <stop offset="58%" stopColor="#dfd7c8" />
              <stop offset="100%" stopColor="#9d9486" />
            </radialGradient>
          )}
          {goldenEgg && (
            <>
              <radialGradient id="gold-egg-grad" cx="0.34" cy="0.26" r="0.82">
                <stop offset="0%" stopColor="#fffde6" />
                <stop offset="26%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="82%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#78350f" />
              </radialGradient>
              <linearGradient id="gold-egg-shine-band" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="42%" stopColor="#fffbeb" stopOpacity="0.85" />
                <stop offset="58%" stopColor="#fef08a" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id="gold-egg-top-clip">
                <path d={EGG_TOP_PATH} />
              </clipPath>
              <clipPath id="gold-egg-low-clip">
                <path d={EGG_LOW_PATH} />
              </clipPath>
            </>
          )}
        </defs>

        <g className="egg-top">
          <path d={EGG_TOP_PATH} />
          {goldenEgg && (
            <>
              <ellipse
                cx="34"
                cy="30"
                rx="10"
                ry="16"
                transform="rotate(24 34 30)"
                fill="#ffffff"
                opacity="0.46"
                stroke="none"
              />
              <g clipPath="url(#gold-egg-top-clip)" stroke="none">
                <rect
                  className="egg-gold-sweep"
                  x="-42"
                  y="-10"
                  width="36"
                  height="140"
                  transform="rotate(22 50 60)"
                  fill="url(#gold-egg-shine-band)"
                />
              </g>
              <path
                className="egg-gold-sparkle"
                d="M32 14L34.5 22.5L43 25L34.5 27.5L32 36L29.5 27.5L21 25L29.5 22.5Z"
                fill="#ffffff"
                stroke="none"
              />
            </>
          )}
        </g>

        <g className="egg-low">
          <path d={EGG_LOW_PATH} />
          {goldenEgg && (
            <>
              <g clipPath="url(#gold-egg-low-clip)" stroke="none">
                <rect
                  className="egg-gold-sweep"
                  x="-42"
                  y="-10"
                  width="36"
                  height="140"
                  transform="rotate(22 50 60)"
                  fill="url(#gold-egg-shine-band)"
                />
              </g>
              <path
                className="egg-gold-sparkle egg-gold-sparkle-delay"
                d="M68 78L69.8 83.2L75 85L69.8 86.8L68 92L66.2 86.8L61 85L66.2 83.2Z"
                fill="#fffbeb"
                stroke="none"
              />
            </>
          )}
        </g>
      </svg>

      <svg
        ref={guyRef}
        id="guy"
        viewBox="0 0 100 130"
        aria-hidden="true"
        stroke={isReal ? 'none' : '#1a0b22'}
        strokeWidth={isReal ? '0' : '4'}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="#f2b394"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 130,
          zIndex: 3,
          display: showGuy ? 'block' : 'none',
          visibility: showGuy ? 'visible' : 'hidden',
          pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        {isReal ? (
          <>
            <defs>
              {/* Feathered silhouette mask cutting cleanly around head, ears, jaw & shoulders */}
              <filter id="real-guy-feather" x="-6%" y="-6%" width="112%" height="112%">
                <feGaussianBlur stdDeviation="0.9" />
              </filter>
              <linearGradient id="real-guy-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="80%" stopColor="#ffffff" />
                <stop offset="97%" stopColor="#404040" />
                <stop offset="100%" stopColor="#000000" />
              </linearGradient>
              <mask id="real-guy-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="130">
                <g fill="url(#real-guy-fade)" filter="url(#real-guy-feather)">
                  <path
                    d="M49 8.5
                       C31 8.5 18.5 23 17.5 44
                       C17.2 48 17 50.5 15.2 50.8
                       C12.2 51.2 12.2 59 13.8 64
                       C14.8 67.2 16 68.5 16.4 72
                       C17.4 81 19 88 22 93
                       C13 96 5 99 0 103
                       L0 130 L100 130 L100 106
                       C93 102 84 97 73.5 93
                       C77 87 79 80 79.8 72
                       C80.5 67 82.8 64 83.2 58.5
                       C83.6 53 82.2 50.6 80.6 50.4
                       C80.8 47 81 44.5 80.8 42
                       C79.8 22 67 8.5 49 8.5 Z"
                  />
                </g>
              </mask>
              <radialGradient id="real-guy-hand" cx="0.35" cy="0.3" r="0.75">
                <stop offset="0%" stopColor="#e6bfb0" />
                <stop offset="55%" stopColor="#c79786" />
                <stop offset="100%" stopColor="#8f6354" />
              </radialGradient>
              <radialGradient id="real-guy-halo" cx="0.5" cy="0.46" r="0.5">
                <stop offset="0%" stopColor="rgba(148, 163, 184, 0.28)" />
                <stop offset="65%" stopColor="rgba(245, 158, 11, 0.1)" />
                <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
              </radialGradient>
            </defs>

            {/* Subtle studio backlight halo behind cutout portrait */}
            <ellipse cx="50" cy="60" rx="46" ry="54" fill="url(#real-guy-halo)" />

            <g
              mask="url(#real-guy-mask)"
              style={{
                filter: 'drop-shadow(0 12px 22px rgba(0, 0, 0, 0.72))',
              }}
            >
              <image
                href={REAL_GUY_SRC}
                x="0"
                y="0"
                width="100"
                height="130"
                preserveAspectRatio="xMidYMid slice"
                style={{
                  filter: 'contrast(1.06) brightness(0.95) saturate(0.94)',
                }}
              />
            </g>

            {showGuyVape && (
              <g id="gv">
                {showSecondaryVape && secondaryVapeSrc && (
                  <g id="gv2">
                    <g transform="translate(50 97) rotate(36) scale(0.54) translate(-50 -6)">
                      <image
                        href={secondaryVapeSrc}
                        width="100"
                        height="100"
                        preserveAspectRatio="xMidYMid meet"
                        style={{
                          filter: 'drop-shadow(0 5px 10px rgba(0, 0, 0, 0.72))',
                        }}
                      />
                      <SvgOilWindow
                        idPrefix="guy-real-2"
                        boxX={0}
                        boxY={0}
                        boxW={100}
                        boxH={100}
                        oilWindow={secondaryOilWindow ?? oilWindow}
                        liquidPct={liquidPct}
                        bubbleLevel={bubbleLevel}
                      />
                    </g>
                    <g
                      style={{
                        filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5))',
                      }}
                    >
                      <ellipse cx="25" cy="117" rx="11.5" ry="9" fill="url(#real-guy-hand)" transform="rotate(18 25 117)" />
                      <ellipse cx="28.5" cy="111.5" rx="6.2" ry="4.6" fill="#dfb5a4" opacity="0.6" transform="rotate(24 28.5 111.5)" />
                    </g>
                  </g>
                )}
                {vapeSrc && (
                  <g transform="translate(50 97) rotate(-36) scale(0.56) translate(-50 -6)">
                    <image
                      href={vapeSrc}
                      width="100"
                      height="100"
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        filter: 'drop-shadow(0 5px 10px rgba(0, 0, 0, 0.7))',
                      }}
                    />
                    <SvgOilWindow
                      idPrefix="guy-real-1"
                      boxX={0}
                      boxY={0}
                      boxW={100}
                      boxH={100}
                      oilWindow={oilWindow}
                      liquidPct={liquidPct}
                      bubbleLevel={bubbleLevel}
                    />
                  </g>
                )}
                {/* Shaded natural thumb/knuckle grip without cartoon outline */}
                <g
                  style={{
                    filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5))',
                  }}
                >
                  <ellipse cx="75" cy="117" rx="11.5" ry="9" fill="url(#real-guy-hand)" transform="rotate(-18 75 117)" />
                  <ellipse cx="71.5" cy="111.5" rx="6.2" ry="4.6" fill="#dfb5a4" opacity="0.6" transform="rotate(-24 71.5 111.5)" />
                </g>
              </g>
            )}
          </>
        ) : (
          <>
            <defs>
              <radialGradient id="guy-sk" cx="0.4" cy="0.3" r="0.8">
                <stop offset="0" stopColor="#e3b08c" />
                <stop offset="0.6" stopColor="#bd8462" />
                <stop offset="1" stopColor="#7d4f3a" />
              </radialGradient>
              <linearGradient id="guy-sh" x2="0" y2="1">
                <stop offset="0" stopColor="#4a5560" />
                <stop offset="1" stopColor="#20262d" />
              </linearGradient>
              <filter id="guy-so" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="1.6" />
              </filter>
            </defs>
            <g stroke="none">
              <path d="M2 130Q6 102 36 96H64Q94 102 98 130Z" fill="url(#guy-sh)" />
              <path d="M37 80H63L65 98Q50 108 35 98Z" fill="#9c6a4e" />
              <g fill="#a8714f">
                <ellipse cx="21" cy="55" rx="6" ry="10" />
                <ellipse cx="79" cy="55" rx="6" ry="10" />
              </g>
              <path
                d="M22 44Q22 6 50 6Q78 6 78 44Q79 68 70 84Q61 96 50 96Q39 96 30 84Q21 68 22 44Z"
                fill="url(#guy-sk)"
              />
              <g filter="url(#guy-so)">
                <ellipse cx="40" cy="20" rx="10" ry="6" fill="#fff" opacity="0.35" />
                <g fill="#3d1f1c" opacity="0.75">
                  <ellipse cx="32" cy="52" rx="11" ry="7" />
                  <ellipse cx="68" cy="52" rx="11" ry="7" />
                </g>
              </g>
              <g fill="#e8d8b0">
                <path d="M24 53Q32 50 40 54Q32 56 24 53Z" />
                <path d="M76 53Q68 50 60 54Q68 56 76 53Z" />
              </g>
              <g fill="#1a0b05">
                <circle cx="33" cy="53.4" r="1.7" />
                <circle cx="67" cy="53.4" r="1.7" />
              </g>
              <g fill="#fff">
                <circle cx="33.6" cy="52.8" r="0.5" />
                <circle cx="67.6" cy="52.8" r="0.5" />
              </g>
              <g fill="none" strokeLinecap="round">
                <path
                  d="M22 52Q32 48 42 54M78 52Q68 48 58 54"
                  stroke="#5b3627"
                  strokeWidth="2"
                />
                <path
                  d="M21 44Q32 43 45 50M79 44Q68 43 55 50"
                  stroke="#6a4a3a"
                  strokeWidth="2"
                />
                <path
                  d="M48 52Q47 62 44 68Q50 73 56 68"
                  stroke="#7d4f3a"
                  strokeWidth="1.4"
                />
                <path
                  d="M34 29q16-4 32 0M36 36q14-3 28 0"
                  stroke="#8d5c43"
                  strokeWidth="0.8"
                />
              </g>
              <path d="M40 80Q46 77 50 79Q54 77 60 80Q50 88 40 80Z" fill="#a0605a" />
            </g>
            {showGuyVape && (
              <g id="gv">
                {showSecondaryVape && secondaryVapeSrc && (
                  <g id="gv2">
                    <g transform="translate(50 82) rotate(35) scale(0.52) translate(-50 -6)">
                      <image
                        href={secondaryVapeSrc}
                        width="100"
                        height="100"
                        preserveAspectRatio="xMidYMid meet"
                        style={{ filter: 'drop-shadow(0 2px 3px rgba(26, 11, 34, 0.55))' }}
                      />
                      <SvgOilWindow
                        idPrefix="guy-toon-2"
                        boxX={0}
                        boxY={0}
                        boxW={100}
                        boxH={100}
                        oilWindow={secondaryOilWindow ?? oilWindow}
                        liquidPct={liquidPct}
                        bubbleLevel={bubbleLevel}
                      />
                    </g>
                    <circle cx="24" cy="112" r="11" />
                  </g>
                )}
                {vapeSrc && (
                  <g transform="translate(50 82) rotate(-35) scale(0.54) translate(-50 -6)">
                    <image
                      href={vapeSrc}
                      width="100"
                      height="100"
                      preserveAspectRatio="xMidYMid meet"
                      style={{ filter: 'drop-shadow(0 2px 3px rgba(26, 11, 34, 0.55))' }}
                    />
                    <SvgOilWindow
                      idPrefix="guy-toon-1"
                      boxX={0}
                      boxY={0}
                      boxW={100}
                      boxH={100}
                      oilWindow={oilWindow}
                      liquidPct={liquidPct}
                      bubbleLevel={bubbleLevel}
                    />
                  </g>
                )}
                <circle cx="76" cy="112" r="11" />
              </g>
            )}
          </>
        )}
      </svg>

      <canvas
        ref={smokeCanvasRef}
        id="smoke"
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 4,
        }}
      />
    </>
  );
}

