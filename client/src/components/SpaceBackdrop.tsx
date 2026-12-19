export function SpaceBackdrop() {
  return (
    <svg
      className="space-backdrop"
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="obsidianSkyGrad" cx="50%" cy="0%" r="85%">
          <stop offset="0%" stopColor="#2A1F18" />
          <stop offset="52%" stopColor="#181310" />
          <stop offset="100%" stopColor="#120F0D" />
        </radialGradient>
        <radialGradient id="warmGlowGrad" cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.15" />
          <stop offset="55%" stopColor="#3B2F26" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#120F0D" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#obsidianSkyGrad)" />

      <ellipse
        cx="720"
        cy="820"
        rx="1100"
        ry="260"
        fill="none"
        stroke="#3B2F26"
        strokeOpacity="0.25"
        strokeWidth="1.2"
        transform="rotate(-14 720 820)"
      />
      <ellipse
        cx="520"
        cy="180"
        rx="980"
        ry="330"
        fill="none"
        stroke="#3B2F26"
        strokeOpacity="0.2"
        strokeWidth="1.2"
        transform="rotate(8 520 180)"
      />

      <circle cx="1240" cy="150" r="110" fill="url(#warmGlowGrad)" opacity="0.4" />

      {[
        [120, 210, 1.2, 0.35],
        [180, 90, 1.8, 0.45],
        [300, 300, 1, 0.4],
        [470, 120, 1.5, 0.5],
        [560, 320, 1.2, 0.35],
        [640, 90, 2, 0.55],
        [760, 250, 1, 0.35],
        [830, 120, 1.4, 0.4],
        [900, 330, 1, 0.45],
        [1030, 210, 2.2, 0.55],
        [1100, 60, 1.3, 0.4],
        [340, 480, 1, 0.3],
        [700, 450, 1.2, 0.35],
        [920, 500, 1.8, 0.45],
        [250, 620, 1, 0.4],
        [1180, 420, 1.5, 0.35],
        [1320, 320, 1, 0.45],
        [1400, 90, 1.4, 0.5],
      ].map(([x, y, r, o], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#FAF3E8" opacity={o} />
      ))}
    </svg>
  );
}
