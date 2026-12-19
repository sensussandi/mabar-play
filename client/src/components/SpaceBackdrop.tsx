export function SpaceBackdrop() {
  return (
    <svg
      className="space-backdrop"
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="skyGrad" cx="50%" cy="0%" r="85%">
          <stop offset="0%" stopColor="#1B3B78" />
          <stop offset="52%" stopColor="#0B2447" />
          <stop offset="100%" stopColor="#06142A" />
        </radialGradient>
        <radialGradient id="planetGrad" cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#A5D7E8" />
          <stop offset="55%" stopColor="#576CBC" />
          <stop offset="100%" stopColor="#0B2447" />
        </radialGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#skyGrad)" />

      <ellipse
        cx="720"
        cy="820"
        rx="1100"
        ry="260"
        fill="none"
        stroke="#A5D7E8"
        strokeOpacity="0.14"
        strokeWidth="1.2"
        transform="rotate(-14 720 820)"
      />
      <ellipse
        cx="520"
        cy="180"
        rx="980"
        ry="330"
        fill="none"
        stroke="#A5D7E8"
        strokeOpacity="0.12"
        strokeWidth="1.2"
        transform="rotate(8 520 180)"
      />

      <circle cx="1240" cy="150" r="96" fill="url(#planetGrad)" opacity="0.26" />
      <ellipse
        cx="1240"
        cy="150"
        rx="168"
        ry="34"
        transform="rotate(-18 1240 150)"
        fill="none"
        stroke="#A5D7E8"
        strokeOpacity="0.28"
        strokeWidth="3"
      />

      {[
        [120, 210, 1, 0.4],
        [180, 90, 1.8, 0.55],
        [300, 300, 1, 0.5],
        [470, 120, 1.5, 0.6],
        [560, 320, 1.2, 0.4],
        [640, 90, 2, 0.7],
        [760, 250, 1, 0.45],
        [830, 120, 1.4, 0.5],
        [900, 330, 1, 0.6],
        [1030, 210, 2.2, 0.7],
        [1100, 60, 1.3, 0.5],
        [340, 480, 1, 0.35],
        [700, 450, 1.2, 0.4],
        [920, 500, 1.8, 0.6],
        [250, 620, 1, 0.5],
        [1180, 420, 1.5, 0.45],
        [1320, 320, 1, 0.55],
        [1400, 90, 1.4, 0.6],
      ].map(([x, y, r, o], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#A5D7E8" opacity={o} />
      ))}

      {[
        [150, 520, 10, 0.42],
        [140, 120, 9, 0.48],
        [1320, 760, 12, 0.40],
        [1350, 520, 11, 0.45],
      ].map(([x, y, s, o], i) => (
        <path
          key={i}
          d={`M ${x} ${y - s} L ${x + s * 0.22} ${y - s * 0.22} L ${x + s} ${y} L ${x + s * 0.22} ${y + s * 0.22} L ${x} ${y + s} L ${x - s * 0.22} ${y + s * 0.22} L ${x - s} ${y} L ${x - s * 0.22} ${y - s * 0.22} Z`}
          fill="#A5D7E8"
          opacity={o}
        />
      ))}
    </svg>
  );
}
