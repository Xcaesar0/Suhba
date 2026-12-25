export interface SecretHitlerTopBarProps {
  phaseLabel: string;
  phaseVariant?: 'default' | 'liberal' | 'fascist';
  soundEnabled?: boolean;
  onOpenMenu?: () => void;
  onToggleSound?: () => void;
  className?: string;
}

export function SecretHitlerTopBar({
  phaseLabel,
  phaseVariant = 'default',
  soundEnabled = true,
  onOpenMenu,
  onToggleSound,
  className = '',
}: SecretHitlerTopBarProps) {
  const pillClasses = [
    'sh-phase-pill',
    phaseVariant !== 'default' ? `sh-phase-pill--${phaseVariant} sh-rim` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header className={`sh-top-bar ${className}`.trim()}>
      {/* RTL first grid cell sits on the RIGHT edge: Menu button */}
      <button
        type="button"
        className="sh-icon-btn sh-rim"
        aria-label="القائمة"
        onClick={onOpenMenu}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 7H20M4 12H20M4 17H20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Center: Phase Pill */}
      <div className={pillClasses} role="status" aria-live="polite">
        <span>{phaseLabel}</span>
      </div>

      {/* RTL last grid cell sits on the LEFT edge: Sound toggle */}
      <button
        type="button"
        className="sh-icon-btn sh-rim"
        aria-label={soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
        aria-pressed={soundEnabled}
        onClick={onToggleSound}
      >
        {soundEnabled ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M11 5L6 9H3V15H6L11 19V5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5M18.5 5.5C21.3 8.3 21.3 15.7 18.5 18.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M11 5L6 9H3V15H6L11 19V5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M22 9L16 15M16 9L22 15"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
    </header>
  );
}
