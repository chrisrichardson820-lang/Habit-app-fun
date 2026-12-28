export type VisualMode = 'toon' | 'realistic';

interface ModeToggleProps {
  mode: VisualMode;
  onChange: (mode: VisualMode) => void;
  className?: string;
  compact?: boolean;
}

export function ModeToggle({ mode, onChange, className = '', compact = false }: ModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Visual style mode"
      className={`mode-toggle${compact ? ' mode-toggle-compact' : ''} ${className}`}
    >
      <button
        type="button"
        aria-pressed={mode === 'toon'}
        onClick={() => onChange('toon')}
        className={`mode-toggle-btn${mode === 'toon' ? ' mode-toggle-btn-active' : ''}`}
      >
        Toon
      </button>
      <button
        type="button"
        aria-pressed={mode === 'realistic'}
        onClick={() => onChange('realistic')}
        className={`mode-toggle-btn${mode === 'realistic' ? ' mode-toggle-btn-active' : ''}`}
      >
        Real
      </button>
    </div>
  );
}
