import { useLayoutEffect, useRef, useState } from 'react';

interface NixieClockProps {
  count: number;
  launching: boolean;
}

function NixieDigit({ digit, returning }: { digit: string; returning?: boolean }) {
  return (
    <svg
      viewBox="0 0 44 74"
      aria-hidden="true"
      className={returning ? 'nixie-return' : undefined}
    >
      <path
        d="M4 62V22Q4 3 22 2Q40 3 40 22V62Z"
        fill="#2a130a"
        stroke="#c9b8a6"
        strokeWidth="1.5"
      />
      <path
        d="M10 14V60M16 9V60M22 8V60M28 9V60M34 14V60M6 24H38M6 36H38M6 48H38"
        stroke="#7a4a2c"
        strokeWidth="0.4"
        fill="none"
      />
      <text
        x="22"
        y="50"
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize="40"
        fill="#ffb347"
        style={{
          filter: 'drop-shadow(0 0 2px #ff7a00) drop-shadow(0 0 7px #ff5a00)',
        }}
      >
        {digit}
      </text>
      <path
        d="M10 40Q9 14 19 7"
        stroke="#fff"
        strokeWidth="2.5"
        opacity="0.3"
        fill="none"
      />
      <rect
        x="2"
        y="61"
        width="40"
        height="11"
        rx="2"
        fill="#8d9299"
        stroke="#e8ebee"
      />
    </svg>
  );
}

function RocketTube({ index }: { index: number }) {
  const gradId = `nixie-rocket-grad-${index}`;
  return (
    <svg viewBox="0 0 44 74" className="rocket-fly" aria-hidden="true">
      <defs>
        <linearGradient id={gradId}>
          <stop stopColor="#5d646c" />
          <stop offset="0.35" stopColor="#f7f9fb" />
          <stop offset="1" stopColor="#6b727b" />
        </linearGradient>
      </defs>
      <path
        d="M17 56Q22 90 27 56Z"
        fill="#ff8a1f"
        style={{ filter: 'drop-shadow(0 0 6px #ff6a00)' }}
      />
      <path d="M15 38L6 58L15 54M29 38L38 58L29 54" fill="#777f88" />
      <path
        d="M22 2Q33 16 31 36L29 56H15L13 36Q11 16 22 2Z"
        fill={`url(#${gradId})`}
      />
      <circle
        cx="22"
        cy="24"
        r="4"
        fill="#26313c"
        stroke="#dfe4e8"
        strokeWidth="1.5"
      />
      <path d="M14 44H30" stroke="#59616a" />
    </svg>
  );
}

export function NixieClock({ count, launching }: NixieClockProps) {
  const prevLaunchingRef = useRef(launching);
  const lastRocketCountRef = useRef(0);
  const [returningCount, setReturningCount] = useState(0);

  const padded = String(count % 1000).padStart(3, '0');
  const leadingZeros = padded.match(/^0*/)?.[0].length ?? 0;
  const rocketCount = launching ? Math.max(1, leadingZeros) : 0;

  useLayoutEffect(() => {
    if (launching) {
      lastRocketCountRef.current = Math.max(1, leadingZeros);
    }
    let timer: number | undefined;
    if (prevLaunchingRef.current && !launching) {
      setReturningCount(lastRocketCountRef.current || Math.max(1, leadingZeros));
      timer = window.setTimeout(() => setReturningCount(0), 320);
    }
    prevLaunchingRef.current = launching;
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [launching, leadingZeros]);

  return (
    <div
      id="clock"
      className="steampunk-panel nixie-clock"
      role="status"
      aria-label={`Count ${count}`}
    >
      {[...padded].map((ch, idx) =>
        idx < rocketCount ? (
          <RocketTube key={`rocket-${idx}`} index={idx} />
        ) : (
          <NixieDigit
            key={`digit-${idx}`}
            digit={ch}
            returning={!launching && idx < returningCount}
          />
        )
      )}
    </div>
  );
}
