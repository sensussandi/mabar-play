interface BrandMarkProps {
  label?: string;
  onClick?: () => void;
  compact?: boolean;
}

export function BrandMark({ label = 'MabarPlay', onClick, compact = false }: BrandMarkProps) {
  return (
    <button type="button" className="brand-row" onClick={onClick}>
      <span
        className={`brand-mark-box${compact ? ' is-compact' : ''}`}
        aria-hidden="true"
      >
        <span className={`brand-mark-dot${compact ? ' is-compact' : ''}`} />
      </span>
      <span>{label}</span>
    </button>
  );
}
