import type { VisualMode } from './ModeToggle';

interface PackagingOverlayProps {
  label: string;
  category: string;
  visible: boolean;
  dropping: boolean;
  mode: VisualMode;
}

function getPackagingAccent(category: string): { body: string; trim: string; flap: string } {
  const cat = category.toLowerCase();
  if (cat.includes('light-up') || cat.includes('slushy')) {
    return { body: '#27b8d9', trim: '#c8ff4d', flap: '#ff4fb8' };
  }
  if (cat.includes('magnetic')) {
    return { body: '#3e444c', trim: '#f4d79a', flap: '#d9a414' };
  }
  if (cat.includes('nicotine')) {
    return { body: '#5a3ec8', trim: '#ffd23f', flap: '#ff7a1a' };
  }
  if (cat.includes('510')) {
    return { body: '#2b7a57', trim: '#fff1cf', flap: '#f79a1f' };
  }
  if (cat.includes('thca')) {
    return { body: '#1f7a78', trim: '#c8ff4d', flap: '#ffd23f' };
  }
  if (cat.includes('delta 8')) {
    return { body: '#6a4bd1', trim: '#8ff0f0', flap: '#ff8fc7' };
  }
  if (cat.includes('pod')) {
    return { body: '#2d3138', trim: '#f4d79a', flap: '#d9a95c' };
  }
  if (cat.includes('doctor')) {
    return { body: '#7d5a3b', trim: '#fff1cf', flap: '#c8ff4d' };
  }
  return { body: '#b8325f', trim: '#ffd23f', flap: '#2ec4d6' };
}

export function PackagingOverlay({
  label,
  category,
  visible,
  dropping,
  mode,
}: PackagingOverlayProps) {
  if (!visible) return null;

  const isReal = mode === 'realistic';
  const colors = getPackagingAccent(category);
  const shortLabel = label.length > 14 ? `${label.slice(0, 13)}…` : label;

  if (isReal) {
    return (
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="pointer-events-none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'visible',
        }}
      >
        <defs>
          <linearGradient id="real-pack-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2c313a" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#171a20" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#252932" stopOpacity="0.94" />
          </linearGradient>
          <linearGradient id="real-pack-flap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3c424e" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1e222a" stopOpacity="0.96" />
          </linearGradient>
        </defs>

        {/* Sleek matte retail sleeve with hollow center window so real product photo has zero background */}
        <g className={dropping ? 'pack-body-fall' : 'pack-rest'}>
          <path
            d="M12 17H88Q91 17 91 20V89Q91 93 87 93H13Q9 93 9 89V20Q9 17 12 17Z
               M17 22V74H83V22Z"
            fill="url(#real-pack-body)"
            fillRule="evenodd"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect
            x="17"
            y="22"
            width="66"
            height="52"
            rx="2.5"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.9"
          />
          <path
            d="M18 26L30 22"
            stroke="#ffffff"
            strokeOpacity="0.16"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Crisp printed brand strip along bottom */}
          <rect
            x="13"
            y="77.5"
            width="74"
            height="12"
            rx="2"
            fill="rgba(0,0,0,0.45)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="0.7"
          />
          <text
            x="50"
            y="85.8"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="6.6"
            fontWeight="600"
            letterSpacing="0.03em"
            fill="#f4f6f8"
          >
            {shortLabel.toUpperCase()}
          </text>
        </g>

        {/* Top foil tear flap */}
        <g className={dropping ? 'pack-flap-fall' : 'pack-rest'}>
          <path
            d="M9 17L12 7Q13 4 17 4H83Q87 4 88 7L91 17Z"
            fill="url(#real-pack-flap)"
            stroke="rgba(255,255,255,0.26)"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <rect x="42" y="7.8" width="16" height="3.6" rx="1.8" fill="rgba(0,0,0,0.48)" />
          <path
            d="M13 15.2H87"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="0.9"
            strokeDasharray="2.8 2.2"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="pointer-events-none"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'visible',
      }}
    >
      {/* Back card / lower blister tray */}
      <g className={dropping ? 'pack-body-fall' : 'pack-rest'}>
        {/* Outer foil/cardboard pouch frame with hollow center window so vape has zero background */}
        <path
          d="M13 18H87Q91 18 91 22V88Q91 94 85 94H15Q9 94 9 88V22Q9 18 13 18Z
             M20 24V72H80V24Z"
          fill={colors.body}
          fillRule="evenodd"
          stroke="#1a0b22"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Crisp glossy highlight stripe along pouch frame */}
        <path
          d="M14.5 24V85"
          stroke="#ffffff"
          strokeOpacity="0.32"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Clear window inner rim */}
        <rect
          x="20"
          y="24"
          width="60"
          height="48"
          rx="3"
          fill="none"
          stroke="#1a0b22"
          strokeWidth="2.2"
        />
        {/* Brand label strip across bottom of packaging */}
        <rect
          x="15"
          y="76"
          width="70"
          height="13.5"
          rx="3"
          fill="#1a0b22"
        />
        <text
          x="50"
          y="85.8"
          textAnchor="middle"
          fontFamily="Georgia, serif"
          fontSize="7.8"
          fontWeight="700"
          fill={colors.trim}
        >
          {shortLabel}
        </text>
      </g>

      {/* Top tear-off flap */}
      <g className={dropping ? 'pack-flap-fall' : 'pack-rest'}>
        <path
          d="M9 18L13 7Q14 3.5 19 3.5H81Q86 3.5 87 7L91 18Z"
          fill={colors.flap}
          stroke="#1a0b22"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Hang tab hole */}
        <rect x="42" y="7" width="16" height="4.2" rx="2.1" fill="#1a0b22" opacity="0.55" />
        {/* Perforated tear line */}
        <path
          d="M14 15.8H86"
          stroke="#fff1cf"
          strokeWidth="1.6"
          strokeDasharray="3.5 2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
