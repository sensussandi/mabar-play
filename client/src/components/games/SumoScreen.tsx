import { useState, useEffect } from 'react';
import type { RoomState, SumoState, SumoMode } from '../../../../shared/types';
import { SumoArena3DScene } from './SumoArena3DScene';
import '../../styles/sumo3d.css';

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a9 9 0 0 1 0 14" />
        </>
      )}
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginRight: 6 }}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

interface SumoScreenProps {
  room: RoomState;
  state: SumoState;
  muted: boolean;
  onToggleMute: () => void;
  onSelectMode: (mode: SumoMode) => void;
  onStartRound: () => void;
  onReturnToLobby: () => void;
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60).toString().padStart(2, '0');
  const secs = (total % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function SumoScreen({
  room,
  state,
  muted,
  onToggleMute,
  onSelectMode,
  onStartRound,
  onReturnToLobby,
}: SumoScreenProps) {
  const alivePlayers = state.players.filter((p) => p.alive);
  const aliveCount = alivePlayers.length;
  const totalCount = state.players.length;

  // Latest elimination from log
  const latestElimination = state.eliminationLog.length > 0 ? state.eliminationLog[state.eliminationLog.length - 1] : null;
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (latestElimination) {
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 3500);
      return () => clearTimeout(timer);
    }
  }, [state.eliminationLog.length]);

  return (
    <div className="sumo-3d-screen">
      {/* G1: Title Screen */}
      {state.subphase === 'title' && (
        <>
          <header className="sumo-topbar">
            <div className="sumo-topbar-left">
              <button type="button" className="btn btn-ghost" onClick={onReturnToLobby} style={{ display: 'inline-flex', alignItems: 'center' }}>
                <BackIcon />
                Kembali ke Library
              </button>
              <span className="sumo-brand-subtitle">MABARPLAY • GAME 3D</span>
            </div>
            <div className="sumo-topbar-right">
              <div className="sumo-pill">ROOM: {room.code}</div>
              <div className="sumo-pill sumo-pill-emerald">{room.players.length} PEMAIN SIAP</div>
              <button type="button" className="btn btn-ghost" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <SpeakerIcon muted={muted} />
              </button>
            </div>
          </header>

          <div className="sumo-g1-container">
            <div className="sumo-g1-info">
              <div className="sumo-pill sumo-pill-gold" style={{ width: 'fit-content' }}>
                AKSI ARENA 3D • 2–8 PEMAIN
              </div>
              <h1>SUMO ARENA 3D</h1>
              <p className="sumo-g1-description">
                Dorong semua lawan keluar dari Dohyo sebelum ring menyusut. Gunakan Joystick untuk bergerak, tahan tombol Tabrak untuk Charge Dash, dan tekan Tahan untuk Guard &amp; Counter di HP.
              </p>

              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--sumo-text-secondary)', marginBottom: 8 }}>
                  PILIH MODE PERMAINAN (REMOTE HP HOST)
                </div>
                <div className="sumo-mode-grid">
                  <button
                    type="button"
                    className={`sumo-mode-card ${state.mode === 'classic' ? 'sumo-mode-card--selected' : ''}`}
                    aria-pressed={state.mode === 'classic'}
                    onClick={() => onSelectMode('classic')}
                  >
                    <h3>Klasik (3 Ronde)</h3>
                    <p>Kumpulkan skor terbanyak dalam 3 ronde pertarungan sumo.</p>
                  </button>
                  <button
                    type="button"
                    className={`sumo-mode-card ${state.mode === 'sudden-death' ? 'sumo-mode-card--selected' : ''}`}
                    aria-pressed={state.mode === 'sudden-death'}
                    onClick={() => onSelectMode('sudden-death')}
                  >
                    <h3>Sudden Death (1 Ronde)</h3>
                    <p>Sekali jatuh langsung kalah, ring menyusut dua kali lebih cepat!</p>
                  </button>
                </div>
              </div>

              <button type="button" className="sumo-cta-button" onClick={onStartRound}>
                Mulai Ronde 1 (OK di HP)
              </button>
            </div>

            <div className="sumo-g1-preview">
              <SumoArena3DScene state={state} previewMode={true} />
              <div className="sumo-preview-caption">Preview 3D Stadion Dohyo &amp; Pegulat Sumo</div>
            </div>
          </div>

          <div className="sumo-ready-strip">
            {room.players.map((p) => (
              <div key={p.id} className="sumo-ready-chip">
                <span className="sumo-ready-dot" style={{ background: p.color }} />
                <span>{p.avatar} {p.name}</span>
                {p.isHost && <span style={{ color: 'var(--sumo-gold)', fontSize: '0.75rem' }}>(Host)</span>}
                <span style={{ color: 'var(--sumo-emerald-light)', fontSize: '0.75rem', marginLeft: 4 }}>• Siap</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* G2: Countdown Phase */}
      {state.subphase === 'countdown' && (
        <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
          <SumoArena3DScene state={state} previewMode={false} />

          <div className="sumo-overlay-center">
            <div className="sumo-pill sumo-pill-gold" style={{ fontSize: '1.1rem', padding: '12px 28px' }}>
              RONDE {state.round} DARI {state.totalRounds} • SIAP-SIAP!
            </div>
            <div className="sumo-countdown-badge">
              {Math.max(1, Math.ceil(state.countdownLeft))}
            </div>
          </div>

          <div className="sumo-hint-pill">
            Joystick untuk bergerak • Tahan TABRAK untuk Charge Dash • Tekan TAHAN untuk Guard &amp; Counter!
          </div>
        </div>
      )}

      {/* G3: Active Game Phase */}
      {state.subphase === 'active' && (
        <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
          <SumoArena3DScene state={state} previewMode={false} />

          {/* Top HUD bar */}
          <div className="sumo-hud-bar">
            <div className="sumo-hud-left">
              <div className="sumo-pill">
                SUMO ARENA 3D • RONDE {state.round}/{state.totalRounds}
              </div>
            </div>

            <div className="sumo-hud-center">
              <div className="sumo-pill sumo-pill-gold" style={{ fontSize: '1rem', padding: '10px 24px' }}>
                {aliveCount} / {totalCount} BERTAHAN • {formatClock(state.elapsed)}
              </div>
            </div>

            <div className="sumo-hud-right" style={{ display: 'flex', gap: 10 }}>
              <div className="sumo-pill" style={{ borderColor: state.shrinkStartsIn > 0 ? 'rgba(255,255,255,0.1)' : 'var(--sumo-crimson)' }}>
                {state.shrinkStartsIn > 0
                  ? `RING MENYUSUT DALAM 00:${Math.ceil(state.shrinkStartsIn).toString().padStart(2, '0')}`
                  : 'RING SEDANG MENYUSUT!'}
              </div>
              <button type="button" className="btn btn-ghost" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} style={{ background: 'var(--sumo-wood-overlay)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <SpeakerIcon muted={muted} />
              </button>
            </div>
          </div>

          {/* Elimination Toast */}
          {showToast && latestElimination && (
            <div className="sumo-elimination-toast">
              {latestElimination.avatar} {latestElimination.name.toUpperCase()} TERELIMINASI!
              <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: 4, opacity: 0.9 }}>
                {latestElimination.pushedByName
                  ? `Didorong keluar oleh ${latestElimination.pushedByName} (+${latestElimination.koBonus ?? 25} pts KO!)`
                  : 'Jatuh keluar batas Dohyo'}
              </div>
            </div>
          )}

          {/* Bottom Player Status Pods */}
          <div className="sumo-player-pods">
            {state.players.map((p) => {
              const alive = p.alive;
              const staminaPct = Math.max(0, Math.min(100, Math.round(((p.stamina ?? 100) / 100) * 100)));
              const laboring = p.exhaustedLeft > 0;
              const counterFlash = p.perfectCounterLeft > 0;
              let statusText: string;
              let statusColor: string;
              if (!alive) {
                statusText = 'TERELIMINASI';
                statusColor = '#EF4444';
              } else if (p.stunLeft > 0) {
                statusText = 'STUNNED!';
                statusColor = '#FACC15';
              } else if (laboring) {
                statusText = 'LELAH (EXHAUSTED)';
                statusColor = '#EF4444';
              } else if (p.giantLeft > 0) {
                statusText = 'RAKSASA!';
                statusColor = 'var(--sumo-gold)';
              } else if (p.charging) {
                statusText = `CHARGE ${Math.round(p.chargeLevel * 100)}%`;
                statusColor = '#FB923C';
              } else if (p.guarding || counterFlash) {
                statusText = counterFlash ? 'COUNTER SIAP' : 'GUARD';
                statusColor = counterFlash ? '#FEF08A' : 'var(--sumo-gold)';
              } else if (p.dashCooldownLeft <= 0.05) {
                statusText = 'BERTAHAN • DASH SIAP';
                statusColor = 'var(--sumo-emerald-light)';
              } else {
                statusText = `DASH ${p.dashCooldownLeft.toFixed(1)}d`;
                statusColor = 'var(--sumo-gold)';
              }
              return (
                <div key={p.id} className={`sumo-player-pod ${alive ? '' : 'eliminated'}`}>
                  <div className="sumo-pod-top">
                    <span className="sumo-ready-dot" style={{ background: p.color }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.avatar} {p.name}
                    </span>
                    {p.kos > 0 && <span className="sumo-ko-pill">{p.kos} KO</span>}
                  </div>
                  <div className="sumo-pod-stamina-track">
                    <div
                      className={`sumo-pod-stamina-fill ${laboring ? 'is-exhausted' : ''}`}
                      style={{ width: `${staminaPct}%` }}
                    />
                  </div>
                  <div className="sumo-pod-status" style={{ color: statusColor }}>
                    {statusText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
