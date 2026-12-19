interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  suffix?: string;
  onClick?: () => void;
  className?: string;
}

export function BrandLogo({
  size = 'md',
  showText = true,
  suffix,
  onClick,
  className = '',
}: BrandLogoProps) {
  const dimensions = {
    sm: { width: 34, height: 28 },
    md: { width: 41, height: 34 },
    lg: { width: 53, height: 44 },
  }[size];

  const content = (
    <>
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox="0 0 120 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0, display: 'block' }}
      >
        {/* Left controller half: rounded outer-left, small inner-right corners */}
        <path
          d="M30 8H54A3 3 0 0 1 57 11V89A3 3 0 0 1 54 92H30A24 24 0 0 1 6 68V32A24 24 0 0 1 30 8Z"
          fill="#DC2626"
        />
        {/* Left D-pad (+) centered around (21,50) */}
        <rect x="14" y="47.5" width="14" height="5" rx="2" fill="#120F0D" />
        <rect x="18.5" y="43" width="5" height="14" rx="2" fill="#120F0D" />

        {/* Right controller half: rounded outer-right, small inner-left corners */}
        <path
          d="M90 8H66A3 3 0 0 0 63 11V89A3 3 0 0 0 66 92H90A24 24 0 0 0 114 68V32A24 24 0 0 0 90 8Z"
          fill="#DC2626"
        />
        {/* Right buttons */}
        <circle cx="94" cy="54" r="4.2" fill="#120F0D" />
        <circle cx="103" cy="45" r="4.2" fill="#120F0D" />

        {/* Center M monogram with dark casing */}
        <path
          d="M38 78V24H46L60 52L74 24H82V78H73V38L60 60L47 38V78H38Z"
          fill="#FAF3E8"
          stroke="#120F0D"
          strokeWidth="6"
          strokeLinejoin="miter"
          paintOrder="stroke fill"
        />

        {/* Gold play triangle in M notch */}
        <path
          d="M54 48L68 56L54 64Z"
          fill="#F59E0B"
          stroke="#120F0D"
          strokeWidth="4.5"
          strokeLinejoin="round"
          paintOrder="stroke fill"
        />
      </svg>

      {showText && (
        <span className="brand-logo-text">
          <span className="brand-name-mabar">Mabar</span>
          <span className="brand-name-play">Play</span>
          {suffix && <span className="brand-name-suffix"> {suffix}</span>}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={`brand-logo-btn size-${size} ${className}`.trim()}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={`brand-logo-wrap size-${size} ${className}`.trim()}>
      {content}
    </span>
  );
}
