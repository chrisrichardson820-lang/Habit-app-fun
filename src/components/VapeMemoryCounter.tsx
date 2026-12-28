interface VapeMemoryCounterProps {
  label: string;
  hits: number;
  seenBefore: boolean;
}

function MiniEdisonTube({ digit }: { digit: string }) {
  return (
    <svg viewBox="0 0 44 74" aria-hidden="true" className="mini-edison-tube">
      <path
        d="M4 62V22Q4 3 22 2Q40 3 40 22V62Z"
        fill="#241008"
        stroke="#c9b8a6"
        strokeWidth="1.6"
      />
      {/* Internal Edison/Chernobyl wire anode mesh */}
      <path
        d="M10 14V60M16 9V60M22 8V60M28 9V60M34 14V60M6 24H38M6 36H38M6 48H38"
        stroke="#6e4024"
        strokeWidth="0.5"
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
          filter: 'drop-shadow(0 0 2px #ff7a00) drop-shadow(0 0 6px #ff5a00)',
        }}
      >
        {digit}
      </text>
      <path
        d="M10 40Q9 14 19 7"
        stroke="#fff"
        strokeWidth="2.4"
        opacity="0.28"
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

export function VapeMemoryCounter({
  label,
  hits,
  seenBefore,
}: VapeMemoryCounterProps) {
  const padded = String(hits % 1000).padStart(3, '0');
  const shortLabel = label.length > 10 ? `${label.slice(0, 9)}…` : label;

  return (
    <aside
      id="vape-memory"
      className="steampunk-panel vape-memory-box"
      aria-label={`${label}: ${seenBefore ? `hit ${hits} times before` : 'not hit before'}`}
    >
      <div className="vape-memory-header">
        <span
          aria-hidden="true"
          className={`edison-pilot-bulb${seenBefore ? ' edison-pilot-lit' : ''}`}
        />
        <span className="vape-memory-status">
          {seenBefore ? 'HIT' : 'NEW'}
        </span>
      </div>

      <div className="vape-memory-tubes">
        {[...padded].map((ch, idx) => (
          <MiniEdisonTube key={idx} digit={ch} />
        ))}
      </div>

      <div className="vape-memory-label" title={label}>
        {shortLabel}
      </div>
    </aside>
  );
}
