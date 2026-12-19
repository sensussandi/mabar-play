interface FlagSvgProps {
  code: string;
  width?: number;
  className?: string;
}

function FlagArt({ code }: { code: string }) {
  switch (code) {
    case 'JP':
      return (
        <>
          <rect width="180" height="120" fill="#FFFFFF" />
          <circle cx="90" cy="60" r="34" fill="#BC002D" />
        </>
      );
    case 'ID':
      return (
        <>
          <rect width="180" height="60" fill="#DC2626" />
          <rect y="60" width="180" height="60" fill="#FFFFFF" />
        </>
      );
    case 'FR':
      return (
        <>
          <rect width="60" height="120" fill="#1D4ED8" />
          <rect x="60" width="60" height="120" fill="#FFFFFF" />
          <rect x="120" width="60" height="120" fill="#DC2626" />
        </>
      );
    case 'DE':
      return (
        <>
          <rect width="180" height="40" fill="#111111" />
          <rect y="40" width="180" height="40" fill="#DC2626" />
          <rect y="80" width="180" height="40" fill="#F59E0B" />
        </>
      );
    case 'IT':
      return (
        <>
          <rect width="60" height="120" fill="#16A34A" />
          <rect x="60" width="60" height="120" fill="#FFFFFF" />
          <rect x="120" width="60" height="120" fill="#DC2626" />
        </>
      );
    case 'NL':
      return (
        <>
          <rect width="180" height="40" fill="#DC2626" />
          <rect y="40" width="180" height="40" fill="#FFFFFF" />
          <rect y="80" width="180" height="40" fill="#1D4ED8" />
        </>
      );
    case 'SE':
      return (
        <>
          <rect width="180" height="120" fill="#1D4ED8" />
          <rect x="48" width="24" height="120" fill="#FACC15" />
          <rect y="48" width="180" height="24" fill="#FACC15" />
        </>
      );
    case 'CH':
      return (
        <>
          <rect width="180" height="120" fill="#DC2626" />
          <rect x="78" y="30" width="24" height="60" fill="#FFFFFF" />
          <rect x="60" y="48" width="60" height="24" fill="#FFFFFF" />
        </>
      );
    case 'GB':
      return (
        <>
          <rect width="180" height="120" fill="#1E3A8A" />
          <path d="M0 0 L20 0 L180 104 L180 120 L160 120 L0 16 Z" fill="#FFFFFF" />
          <path d="M180 0 L180 16 L20 120 L0 120 L0 104 L160 0 Z" fill="#FFFFFF" />
          <path d="M0 0 L12 0 L180 110 L180 120 L168 120 L0 10 Z" fill="#DC2626" />
          <path d="M180 0 L180 10 L12 120 L0 120 L0 110 L168 0 Z" fill="#DC2626" />
          <rect x="72" width="36" height="120" fill="#FFFFFF" />
          <rect y="42" width="180" height="36" fill="#FFFFFF" />
          <rect x="78" width="24" height="120" fill="#DC2626" />
          <rect y="48" width="180" height="24" fill="#DC2626" />
        </>
      );
    case 'BR':
      return (
        <>
          <rect width="180" height="120" fill="#16A34A" />
          <polygon points="90,12 168,60 90,108 12,60" fill="#FACC15" />
          <circle cx="90" cy="60" r="28" fill="#1D4ED8" />
          <path d="M64 62 C78 50 104 48 118 56" fill="none" stroke="#FFFFFF" strokeWidth="6" />
        </>
      );
    case 'KR':
      return (
        <>
          <rect width="180" height="120" fill="#FFFFFF" />
          <path d="M90 34 A26 26 0 1 1 90 86 A13 13 0 1 0 90 60 A13 13 0 1 1 90 34 Z" fill="#DC2626" />
          <path d="M90 86 A26 26 0 0 1 90 34 A13 13 0 0 1 90 60 A13 13 0 0 0 90 86 Z" fill="#1D4ED8" />
          <g fill="#111111">
            <rect x="28" y="28" width="5" height="20" transform="rotate(-35 30 38)" />
            <rect x="36" y="28" width="5" height="20" transform="rotate(-35 38 38)" />
            <rect x="44" y="28" width="5" height="20" transform="rotate(-35 46 38)" />
            <rect x="131" y="72" width="5" height="20" transform="rotate(-35 133 82)" />
            <rect x="139" y="72" width="5" height="9" transform="rotate(-35 141 76)" />
            <rect x="139" y="83" width="5" height="9" transform="rotate(-35 141 87)" />
            <rect x="147" y="72" width="5" height="20" transform="rotate(-35 149 82)" />
            <rect x="131" y="28" width="5" height="9" transform="rotate(35 133 32)" />
            <rect x="131" y="39" width="5" height="9" transform="rotate(35 133 43)" />
            <rect x="139" y="28" width="5" height="20" transform="rotate(35 141 38)" />
            <rect x="147" y="28" width="5" height="9" transform="rotate(35 149 32)" />
            <rect x="147" y="39" width="5" height="9" transform="rotate(35 149 43)" />
            <rect x="28" y="72" width="5" height="9" transform="rotate(35 30 76)" />
            <rect x="28" y="83" width="5" height="9" transform="rotate(35 30 87)" />
            <rect x="36" y="72" width="5" height="9" transform="rotate(35 38 76)" />
            <rect x="36" y="83" width="5" height="9" transform="rotate(35 38 87)" />
            <rect x="44" y="72" width="5" height="9" transform="rotate(35 46 76)" />
            <rect x="44" y="83" width="5" height="9" transform="rotate(35 46 87)" />
          </g>
        </>
      );
    case 'TH':
      return (
        <>
          <rect width="180" height="120" fill="#DC2626" />
          <rect y="20" width="180" height="20" fill="#FFFFFF" />
          <rect y="40" width="180" height="40" fill="#1E3A8A" />
          <rect y="80" width="180" height="20" fill="#FFFFFF" />
        </>
      );
    case 'MY':
      return (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} y={i * (120 / 7)} width="180" height={120 / 7 + 0.5} fill={i % 2 === 0 ? '#DC2626' : '#FFFFFF'} />
          ))}
          <rect width="90" height="68" fill="#1E3A8A" />
          <path d="M52 34m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M58 34m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0" fillRule="evenodd" fill="#FACC15" />
          <polygon points="66,18 69,27 79,27 71,33 74,42 66,36 58,42 61,33 53,27 63,27" fill="#FACC15" />
        </>
      );
    case 'SG':
      return (
        <>
          <rect width="180" height="60" fill="#DC2626" />
          <rect y="60" width="180" height="60" fill="#FFFFFF" />
          <path d="M42 30m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M48 30m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0" fillRule="evenodd" fill="#FFFFFF" />
          <g fill="#FFFFFF">
            <polygon points="58,14 60,20 66,20 61,24 63,30 58,26 53,30 55,24 50,20 56,20" />
            <polygon points="46,23 48,29 54,29 49,33 51,39 46,35 41,39 43,33 38,29 44,29" />
            <polygon points="70,23 72,29 78,29 73,33 75,39 70,35 65,39 67,33 62,29 68,29" />
            <polygon points="50,38 52,44 58,44 53,48 55,54 50,50 45,54 47,48 42,44 48,44" />
            <polygon points="66,38 68,44 74,44 69,48 71,54 66,50 61,54 63,48 58,44 64,44" />
          </g>
        </>
      );
    case 'VN':
      return (
        <>
          <rect width="180" height="120" fill="#DC2626" />
          <polygon points="90,30 97,52 120,52 101,66 108,88 90,74 72,88 79,66 60,52 83,52" fill="#FACC15" />
        </>
      );
    case 'US':
      return (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={`r-${i}`} y={i * (120 / 7)} width="180" height={120 / 7 + 0.5} fill={i % 2 === 0 ? '#DC2626' : '#FFFFFF'} />
          ))}
          <rect width="76" height="64" fill="#1E3A8A" />
          {Array.from({ length: 9 }).map((_, row) =>
            Array.from({ length: row % 2 === 0 ? 6 : 5 }).map((__, col) => {
              const x = row % 2 === 0 ? 8 + col * 12 : 14 + col * 12;
              const y = 7 + row * 6;
              return <circle key={`${row}-${col}`} cx={x} cy={y} r="2" fill="#FFFFFF" />;
            }),
          )}
        </>
      );
    case 'CA':
      return (
        <>
          <rect width="45" height="120" fill="#DC2626" />
          <rect x="45" width="90" height="120" fill="#FFFFFF" />
          <rect x="135" width="45" height="120" fill="#DC2626" />
          <path d="M90 24 L96 42 L106 38 L100 54 L112 62 L100 66 L102 82 L90 72 L78 82 L80 66 L68 62 L80 54 L74 38 L84 42 Z" fill="#DC2626" />
          <rect x="85" y="72" width="10" height="18" fill="#DC2626" />
        </>
      );
    case 'AU':
      return (
        <>
          <rect width="180" height="120" fill="#1E3A8A" />
          <g>
            <rect width="90" height="60" fill="#1E3A8A" />
            <path d="M0 0 L10 0 L90 52 L90 60 L80 60 L0 8 Z" fill="#FFFFFF" />
            <path d="M90 0 L90 8 L10 60 L0 60 L0 52 L80 0 Z" fill="#FFFFFF" />
            <path d="M0 0 L6 0 L90 55 L90 60 L84 60 L0 5 Z" fill="#DC2626" />
            <path d="M90 0 L90 5 L6 60 L0 60 L0 55 L84 0 Z" fill="#DC2626" />
            <rect x="36" width="18" height="60" fill="#FFFFFF" />
            <rect y="21" width="90" height="18" fill="#FFFFFF" />
            <rect x="39" width="12" height="60" fill="#DC2626" />
            <rect y="24" width="90" height="12" fill="#DC2626" />
          </g>
          <polygon points="45,78 48,87 58,87 50,93 53,102 45,96 37,102 40,93 32,87 42,87" fill="#FFFFFF" />
          <polygon points="135,28 137,34 144,34 138,38 140,45 135,41 130,45 132,38 126,34 133,34" fill="#FFFFFF" />
          <polygon points="150,56 152,62 159,62 153,66 155,73 150,69 145,73 147,66 141,62 148,62" fill="#FFFFFF" />
          <polygon points="120,70 122,76 129,76 123,80 125,87 120,83 115,87 117,80 111,76 118,76" fill="#FFFFFF" />
          <polygon points="150,92 152,98 159,98 153,102 155,109 150,105 145,109 147,102 141,98 148,98" fill="#FFFFFF" />
          <polygon points="138,104 139,108 144,108 140,111 141,116 138,113 135,116 136,111 132,108 137,108" fill="#FFFFFF" />
        </>
      );
    case 'AR':
      return (
        <>
          <rect width="180" height="40" fill="#7DD3FC" />
          <rect y="40" width="180" height="40" fill="#FFFFFF" />
          <rect y="80" width="180" height="40" fill="#7DD3FC" />
          <circle cx="90" cy="60" r="10" fill="#F59E0B" />
          <circle cx="90" cy="60" r="6" fill="#FDE68A" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI * 2) / 12;
            const x1 = 90 + Math.cos(a) * 11;
            const y1 = 60 + Math.sin(a) * 11;
            const x2 = 90 + Math.cos(a) * 18;
            const y2 = 60 + Math.sin(a) * 18;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F59E0B" strokeWidth="2" />;
          })}
        </>
      );
    case 'ES':
      return (
        <>
          <rect width="180" height="30" fill="#DC2626" />
          <rect y="30" width="180" height="60" fill="#FACC15" />
          <rect y="90" width="180" height="30" fill="#DC2626" />
          <rect x="36" y="44" width="28" height="32" rx="4" fill="#DC2626" />
          <rect x="40" y="48" width="20" height="24" rx="3" fill="#FDE68A" />
          <rect x="47" y="54" width="6" height="12" fill="#DC2626" />
        </>
      );
    case 'TR':
      return (
        <>
          <rect width="180" height="120" fill="#DC2626" />
          <circle cx="76" cy="60" r="26" fill="#FFFFFF" />
          <circle cx="84" cy="60" r="21" fill="#DC2626" />
          <polygon points="112,60 101,64 105,52 97,44 108,44 112,33 116,44 127,44 119,52 123,64" fill="#FFFFFF" transform="rotate(-18 112 60)" />
        </>
      );
    case 'MX':
      return (
        <>
          <rect width="60" height="120" fill="#16A34A" />
          <rect x="60" width="60" height="120" fill="#FFFFFF" />
          <rect x="120" width="60" height="120" fill="#DC2626" />
          <ellipse cx="90" cy="60" rx="14" ry="10" fill="#A16207" />
          <path d="M78 60 C84 50 96 50 102 60 C96 68 84 68 78 60 Z" fill="#16A34A" />
          <circle cx="90" cy="60" r="4" fill="#92400E" />
        </>
      );
    default:
      return <rect width="180" height="120" fill="#3B2F26" />;
  }
}

export function FlagSvg({ code, width = 240, className }: FlagSvgProps) {
  const height = Math.round((width * 2) / 3);
  const clipId = `flag-clip-${code.toLowerCase()}`;
  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox="0 0 180 120"
      role="img"
      aria-label={`Bendera ${code}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="180" height="120" rx="10" ry="10" />
        </clipPath>
        <filter id={`${clipId}-shadow`} x="-2%" y="-2%" width="104%" height="110%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.25" />
        </filter>
      </defs>
      <g clipPath={`url(#${clipId})`} filter={`url(#${clipId}-shadow)`}>
        <FlagArt code={code} />
        <rect width="180" height="120" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
      </g>
    </svg>
  );
}
