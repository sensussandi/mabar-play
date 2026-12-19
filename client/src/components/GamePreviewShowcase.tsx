import { useEffect, useState } from 'react';
import type { GameId, SumoState } from '../../../shared/types';
import { SumoArena3DScene } from './games/SumoArena3DScene';
import '../styles/game-preview.css';

const DEMO_SUMO_STATE: SumoState = {
  gameId: 'sumo',
  subphase: 'title',
  mode: 'classic',
  round: 1,
  totalRounds: 3,
  countdownLeft: 0,
  shrinkStartsIn: 5,
  arenaRadius: 260,
  initialRadius: 260,
  minRadius: 90,
  playerRadius: 24,
  elapsed: 0,
  eliminationLog: [],
  powerUps: [],
  hitstopMs: 0,
  screenShake: 0,
  effects: [],
  players: [
    {
      id: 'demo-1',
      name: 'Raka',
      avatar: 'R',
      color: '#DC2626',
      x: 115,
      y: 35,
      vx: 0,
      vy: 0,
      alive: true,
      eliminatedAt: null,
      dashCooldownLeft: 0,
      dashActiveLeft: 0,
      facingAngle: Math.atan2(-35, -115),
      lastHitBy: null,
      stamina: 100,
      exhaustedLeft: 0,
      charging: false,
      chargeLevel: 0,
      dashPower: 1,
      guarding: false,
      perfectCounterLeft: 0,
      stunLeft: 0,
      giantLeft: 0,
      kos: 0,
    },
    {
      id: 'demo-2',
      name: 'Nadia',
      avatar: 'N',
      color: '#2563EB',
      x: -115,
      y: 35,
      vx: 0,
      vy: 0,
      alive: true,
      eliminatedAt: null,
      dashCooldownLeft: 0,
      dashActiveLeft: 0,
      facingAngle: Math.atan2(-35, 115),
      lastHitBy: null,
      stamina: 100,
      exhaustedLeft: 0,
      charging: false,
      chargeLevel: 0,
      dashPower: 1,
      guarding: false,
      perfectCounterLeft: 0,
      stunLeft: 0,
      giantLeft: 0,
      kos: 0,
    },
    {
      id: 'demo-3',
      name: 'Bima',
      avatar: 'B',
      color: '#16A34A',
      x: -40,
      y: -110,
      vx: 0,
      vy: 0,
      alive: true,
      eliminatedAt: null,
      dashCooldownLeft: 0,
      dashActiveLeft: 0,
      facingAngle: Math.atan2(110, 40),
      lastHitBy: null,
      stamina: 100,
      exhaustedLeft: 0,
      charging: false,
      chargeLevel: 0,
      dashPower: 1,
      guarding: false,
      perfectCounterLeft: 0,
      stunLeft: 0,
      giantLeft: 0,
      kos: 0,
    },
    {
      id: 'demo-4',
      name: 'Siti',
      avatar: 'S',
      color: '#D97706',
      x: 45,
      y: -105,
      vx: 0,
      vy: 0,
      alive: true,
      eliminatedAt: null,
      dashCooldownLeft: 0,
      dashActiveLeft: 0,
      facingAngle: Math.atan2(105, -45),
      lastHitBy: null,
      stamina: 100,
      exhaustedLeft: 0,
      charging: false,
      chargeLevel: 0,
      dashPower: 1,
      guarding: false,
      perfectCounterLeft: 0,
      stunLeft: 0,
      giantLeft: 0,
      kos: 0,
    },
  ],
};

const DEMO_QUIZ_SLIDES = [
  {
    category: 'BUDAYA INDONESIA',
    round: 'SOAL 2/7',
    question: 'Alat musik tradisional Jawa Barat yang terbuat dari bambu adalah?',
    options: [
      { key: 'A', text: 'Angklung', color: '#DC2626', correct: true },
      { key: 'B', text: 'Sasando', color: '#2563EB', correct: false },
      { key: 'C', text: 'Kolintang', color: '#D97706', correct: false },
      { key: 'D', text: 'Tifa', color: '#16A34A', correct: false },
    ],
  },
  {
    category: 'GEOGRAFI',
    round: 'SOAL 4/7',
    question: 'Danau vulkanik terbesar di Indonesia yang terletak di Sumatera Utara adalah?',
    options: [
      { key: 'A', text: 'Danau Singkarak', color: '#DC2626', correct: false },
      { key: 'B', text: 'Danau Toba', color: '#2563EB', correct: true },
      { key: 'C', text: 'Danau Maninjau', color: '#D97706', correct: false },
      { key: 'D', text: 'Danau Poso', color: '#16A34A', correct: false },
    ],
  },
] as const;

function QuizLivePreview() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setPhase((prev) => (prev + 1) % 4);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  const slide = DEMO_QUIZ_SLIDES[Math.floor(phase / 2) % DEMO_QUIZ_SLIDES.length];
  const isReveal = phase % 2 === 1;

  return (
    <div className="gp-quiz-stage" aria-label="Preview tampilan game Kuis Kilat">
      <div className="gp-quiz-hud">
        <span className="gp-quiz-tag">{slide.round} • {slide.category}</span>
        <span className="gp-quiz-timer">{isReveal ? 'PEMBAHASAN' : '08 dtk'}</span>
      </div>
      <div className="gp-quiz-bar-track">
        <div className={`gp-quiz-bar-fill ${isReveal ? 'is-reveal' : ''}`} />
      </div>
      <div className="gp-quiz-question">{slide.question}</div>
      <div className="gp-quiz-options">
        {slide.options.map((opt) => (
          <div
            key={opt.key}
            className={`gp-quiz-opt ${isReveal ? (opt.correct ? 'is-correct' : 'is-dim') : ''}`}
          >
            <span className="gp-quiz-key" style={{ background: opt.color }}>{opt.key}</span>
            <span className="gp-quiz-opt-text">{opt.text}</span>
          </div>
        ))}
      </div>
      <div className="gp-quiz-players">
        <span className="gp-mini-chip"><span className="gp-dot" style={{ background: '#DC2626' }} />Raka • 280 pts</span>
        <span className="gp-mini-chip"><span className="gp-dot" style={{ background: '#2563EB' }} />Nadia • 240 pts</span>
        <span className="gp-mini-chip"><span className="gp-dot" style={{ background: '#16A34A' }} />Bima • 190 pts</span>
      </div>
    </div>
  );
}

const DEMO_RACERS = [
  { name: 'Raka', color: '#DC2626', base: 56, boost: true },
  { name: 'Nadia', color: '#2563EB', base: 48, boost: false },
  { name: 'Bima', color: '#16A34A', base: 64, boost: false },
  { name: 'Siti', color: '#D97706', base: 42, boost: false },
] as const;

function TapRaceLivePreview() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((prev) => (prev + 1) % 24);
    }, 280);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="gp-race-stage" aria-label="Preview tampilan game Adu Cepat">
      <div className="gp-race-hud">
        <span className="gp-race-tag">ADU CEPAT • 100M SPRINT</span>
        <span className="gp-race-clock">SISA 14 dtk</span>
      </div>
      <div className="gp-race-lanes">
        {DEMO_RACERS.map((r, idx) => {
          const wave = ((step * (idx === 0 ? 3.4 : idx === 2 ? 2.6 : 2.1) + r.base) % 86) + 10;
          const pct = Math.min(96, Math.round(wave));
          const boosting = r.boost && step % 8 >= 4;
          return (
            <div key={r.name} className="gp-race-lane">
              <div className="gp-race-meta">
                <span className="gp-race-name">
                  <span className="gp-dot" style={{ background: r.color }} />
                  {r.name}
                </span>
                <span className="gp-race-pct">
                  {boosting && <span className="gp-boost-pill">BOOST</span>}
                  {pct}%
                </span>
              </div>
              <div className="gp-race-track">
                <div
                  className="gp-race-fill"
                  style={{ width: `${pct}%`, background: r.color }}
                />
                <span className="gp-race-runner" style={{ left: `calc(${pct}% - 9px)`, borderColor: r.color }} />
                <span className="gp-race-finish" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>
      <div className="gp-race-hint">Tap layar HP secepat mungkin &amp; aktifkan Boost saat penuh</div>
    </div>
  );
}

interface GamePreviewShowcaseProps {
  gameId: GameId;
  variant?: 'stage' | 'hero' | 'compact' | 'carousel';
}

export function GamePreviewShowcase({ gameId, variant = 'stage' }: GamePreviewShowcaseProps) {
  return (
    <div className={`gp-showcase gp-showcase--${variant}`}>
      {gameId === 'sumo' && (
        <div className="gp-sumo-stage" aria-label="Preview 3D game Sumo Arena">
          <SumoArena3DScene state={DEMO_SUMO_STATE} previewMode />
          {variant !== 'carousel' && <span className="gp-corner-badge gp-corner-badge--sumo">LIVE 3D • STADION DOHYO</span>}
        </div>
      )}
      {gameId === 'quiz' && <QuizLivePreview />}
      {gameId === 'tap-race' && <TapRaceLivePreview />}
    </div>
  );
}

export function GameCardThumbnail({ id }: { id: string }) {
  if (id === 'sumo') {
    return (
      <svg className="gp-thumb-svg" viewBox="0 0 280 156" aria-hidden="true">
        <defs>
          <radialGradient id="dohyoGlow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#3B2B1E" />
            <stop offset="100%" stopColor="#120F0D" />
          </radialGradient>
          <linearGradient id="clayTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#DFBA86" />
            <stop offset="100%" stopColor="#B88B54" />
          </linearGradient>
        </defs>
        <rect width="280" height="156" fill="url(#dohyoGlow)" />
        {/* Stadium tiers */}
        <ellipse cx="140" cy="24" rx="135" ry="26" fill="none" stroke="#2D231C" strokeWidth="14" />
        <ellipse cx="140" cy="36" rx="120" ry="20" fill="none" stroke="#3F2820" strokeWidth="6" strokeDasharray="10 6" />
        {/* Clay Dohyo trapezoid */}
        <polygon points="56,42 224,42 246,136 34,136" fill="#8C6236" />
        <polygon points="62,46 218,46 234,124 46,124" fill="url(#clayTop)" stroke="#EED8AD" strokeWidth="2" />
        {/* Straw tawara ring + shrinking red dashed ring */}
        <ellipse cx="140" cy="84" rx="68" ry="30" fill="none" stroke="#F3E2BA" strokeWidth="7" />
        <ellipse cx="140" cy="84" rx="68" ry="30" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeDasharray="8 6" />
        {/* Shikiri-sen chalk lines */}
        <line x1="126" y1="74" x2="122" y2="94" stroke="#F8F5EE" strokeWidth="3" strokeLinecap="round" />
        <line x1="154" y1="74" x2="158" y2="94" stroke="#F8F5EE" strokeWidth="3" strokeLinecap="round" />
        {/* 4 Sumo Wrestlers with colored Mawashi belts */}
        <g transform="translate(106 72)">
          <ellipse cx="0" cy="18" rx="11" ry="4" fill="rgba(0,0,0,0.28)" />
          <circle cx="0" cy="5" r="11" fill="#DCA07A" />
          <rect x="-10" y="7" width="20" height="7" rx="3" fill="#DC2626" />
          <circle cx="0" cy="-7" r="6" fill="#DCA07A" />
          <circle cx="0" cy="-12" r="3" fill="#1A1412" />
        </g>
        <g transform="translate(174 72)">
          <ellipse cx="0" cy="18" rx="11" ry="4" fill="rgba(0,0,0,0.28)" />
          <circle cx="0" cy="5" r="11" fill="#DCA07A" />
          <rect x="-10" y="7" width="20" height="7" rx="3" fill="#2563EB" />
          <circle cx="0" cy="-7" r="6" fill="#DCA07A" />
          <circle cx="0" cy="-12" r="3" fill="#1A1412" />
        </g>
        <g transform="translate(128 92)">
          <ellipse cx="0" cy="17" rx="10" ry="3.8" fill="rgba(0,0,0,0.28)" />
          <circle cx="0" cy="5" r="10" fill="#DCA07A" />
          <rect x="-9" y="7" width="18" height="6.5" rx="3" fill="#16A34A" />
          <circle cx="0" cy="-6" r="5.5" fill="#DCA07A" />
          <circle cx="0" cy="-10.5" r="2.6" fill="#1A1412" />
        </g>
        <g transform="translate(154 62)">
          <ellipse cx="0" cy="16" rx="9.5" ry="3.5" fill="rgba(0,0,0,0.28)" />
          <circle cx="0" cy="4" r="9.5" fill="#DCA07A" />
          <rect x="-8.5" y="6" width="17" height="6" rx="3" fill="#D97706" />
          <circle cx="0" cy="-6" r="5" fill="#DCA07A" />
          <circle cx="0" cy="-10" r="2.5" fill="#1A1412" />
        </g>
      </svg>
    );
  }

  if (id === 'quiz') {
    return (
      <svg className="gp-thumb-svg" viewBox="0 0 280 156" aria-hidden="true">
        <rect width="280" height="156" fill="#0B2447" />
        {/* Timer bar */}
        <rect x="20" y="18" width="240" height="6" rx="3" fill="#19376D" />
        <rect x="20" y="18" width="166" height="6" rx="3" fill="#A5D7E8" />
        {/* Question card */}
        <rect x="20" y="32" width="240" height="38" rx="8" fill="#19376D" stroke="#4A68AA" strokeWidth="1.2" />
        <rect x="34" y="44" width="170" height="6" rx="3" fill="#F4F8FB" opacity="0.9" />
        <rect x="34" y="56" width="118" height="5" rx="2.5" fill="#9BB2D6" opacity="0.8" />
        {/* 2x2 A B C D options */}
        <rect x="20" y="80" width="114" height="28" rx="7" fill="#1E417F" stroke="#4ADE80" strokeWidth="2" />
        <rect x="27" y="86" width="16" height="16" rx="4" fill="#DC2626" />
        <rect x="50" y="91" width="66" height="6" rx="3" fill="#F4F8FB" />

        <rect x="146" y="80" width="114" height="28" rx="7" fill="#142C57" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="153" y="86" width="16" height="16" rx="4" fill="#2563EB" />
        <rect x="176" y="91" width="62" height="6" rx="3" fill="#9BB2D6" />

        <rect x="20" y="116" width="114" height="28" rx="7" fill="#142C57" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="27" y="122" width="16" height="16" rx="4" fill="#D97706" />
        <rect x="50" y="127" width="58" height="6" rx="3" fill="#9BB2D6" />

        <rect x="146" y="116" width="114" height="28" rx="7" fill="#142C57" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="153" y="122" width="16" height="16" rx="4" fill="#16A34A" />
        <rect x="176" y="127" width="68" height="6" rx="3" fill="#9BB2D6" />
      </svg>
    );
  }

  if (id === 'tap-race') {
    return (
      <svg className="gp-thumb-svg" viewBox="0 0 280 156" aria-hidden="true">
        <rect width="280" height="156" fill="#0B2447" />
        {/* Finish line */}
        <rect x="242" y="20" width="8" height="118" rx="2" fill="#1E417F" />
        <rect x="242" y="20" width="4" height="14" fill="#F4F8FB" />
        <rect x="246" y="34" width="4" height="14" fill="#F4F8FB" />
        <rect x="242" y="48" width="4" height="14" fill="#F4F8FB" />
        <rect x="246" y="62" width="4" height="14" fill="#F4F8FB" />
        <rect x="242" y="76" width="4" height="14" fill="#F4F8FB" />
        <rect x="246" y="90" width="4" height="14" fill="#F4F8FB" />
        <rect x="242" y="104" width="4" height="14" fill="#F4F8FB" />
        <rect x="246" y="118" width="4" height="14" fill="#F4F8FB" />
        {/* 4 sprint tracks */}
        <rect x="20" y="28" width="214" height="18" rx="9" fill="#11274E" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="20" y="28" width="174" height="18" rx="9" fill="#22C55E" />
        <circle cx="194" cy="37" r="7" fill="#F4F8FB" />

        <rect x="20" y="56" width="214" height="18" rx="9" fill="#11274E" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="20" y="56" width="138" height="18" rx="9" fill="#A5D7E8" />
        <circle cx="158" cy="65" r="7" fill="#F4F8FB" />

        <rect x="20" y="84" width="214" height="18" rx="9" fill="#11274E" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="20" y="84" width="156" height="18" rx="9" fill="#576CBC" />
        <circle cx="176" cy="93" r="7" fill="#F4F8FB" />

        <rect x="20" y="112" width="214" height="18" rx="9" fill="#11274E" stroke="#3B5591" strokeWidth="1.2" />
        <rect x="20" y="112" width="112" height="18" rx="9" fill="#F59E0B" />
        <circle cx="132" cy="121" r="7" fill="#F4F8FB" />
      </svg>
    );
  }

  return (
    <svg className="gp-thumb-svg" viewBox="0 0 280 156" aria-hidden="true">
      <rect width="280" height="156" fill="#0B2447" />
      <circle cx="140" cy="78" r="36" fill="none" stroke="#576CBC" strokeWidth="2.5" strokeDasharray="7 6" />
      <circle cx="140" cy="78" r="14" fill="#11274E" stroke="#A5D7E8" strokeWidth="2" />
    </svg>
  );
}
