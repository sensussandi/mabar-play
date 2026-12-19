import { BrandLogo } from './BrandLogo';

interface BrandMarkProps {
  label?: string;
  onClick?: () => void;
  compact?: boolean;
}

export function BrandMark({ label, onClick, compact = false }: BrandMarkProps) {
  const size = compact ? 'sm' : 'md';
  const suffix = label && label !== 'MabarPlay' ? label.replace('MabarPlay', '').trim() : undefined;
  return <BrandLogo size={size} suffix={suffix} onClick={onClick} />;
}
