import { useEffect, useRef } from 'react';
import type { SumoState } from '../../../../shared/types';

interface SumoScreenProps {
  roomCode: string;
  state: SumoState;
  muted: boolean;
  onToggleMute: () => void;
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const secs = (total % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function SumoScreen({
  roomCode,
  state,
  muted,
  onToggleMute,
}: SumoScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trailsRef = useRef<Map<string, Array<{ x: number; y: number }>>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 640;
    const cx = size / 2;
    const cy = size / 2;
    const scale = (size * 0.43) / state.initialRadius;

    ctx.clearRect(0, 0, size, size);

    // Subtle deep space vignette
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.52);
    bgGrad.addColorStop(0, '#162044');
    bgGrad.addColorStop(1, '#0b0f1f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    const outerPx = state.initialRadius * scale;
    const activePx = state.arenaRadius * scale;

    // Danger zone tint between initial radius and shrinking active ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerPx, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 46, 147, 0.08)';
    ctx.fill();

    // Outer magenta danger ring
    ctx.beginPath();
    ctx.arc(cx, cy, outerPx, 0, Math.PI * 2);
    ctx.strokeStyle = '#FF2E93';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = 'rgba(255, 46, 147, 0.7)';
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.restore();

    // Active safe arena floor
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, activePx, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(14, 24, 52, 0.92)';
    ctx.fill();

    // Subtle inner concentric guide ring
    ctx.beginPath();
    ctx.arc(cx, cy, activePx * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(42, 54, 96, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active cyan boundary ring
    const isShrinking = state.arenaRadius < state.initialRadius - 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, activePx, 0, Math.PI * 2);
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = isShrinking ? 4.5 : 3.5;
    ctx.shadowColor = isShrinking
      ? 'rgba(0, 229, 255, 0.9)'
      : 'rgba(0, 229, 255, 0.55)';
    ctx.shadowBlur = isShrinking ? 22 : 12;
    ctx.stroke();
    ctx.restore();

    // Update trails and draw players
    const trails = trailsRef.current;
    const radiusPx = state.playerRadius * scale;

    for (const p of state.players) {
      if (!p.alive) {
        trails.delete(p.id);
        continue;
      }

      const px = cx + p.x * scale;
      const py = cy + p.y * scale;
      const speed = Math.hypot(p.vx, p.vy);

      const history = trails.get(p.id) ?? [];
      history.push({ x: px, y: py });
      if (history.length > 7) history.shift();
      trails.set(p.id, history);

      // Velocity trail
      if (speed > 45 && history.length > 1) {
        for (let i = 0; i < history.length - 1; i++) {
          const pt = history[i];
          const alpha = ((i + 1) / history.length) * 0.28;
          const r = radiusPx * (0.45 + (i / history.length) * 0.45);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Player body circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();

      // Avatar emoji
      ctx.font = `${Math.round(radiusPx * 1.15)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.avatar, px, py + 1);

      // Nameplate underneath
      ctx.font = '700 13px Inter, "Segoe UI", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(p.name, px, py + radiusPx + 6);
    }
  }, [state]);

  const aliveCount = state.players.filter((p) => p.alive).length;
  const totalCount = state.players.length;

  // Compute elimination placement numbers for sidebar display
  const eliminatedIds = [...state.players]
    .filter((p) => !p.alive)
    .sort((a, b) => (a.eliminatedAt ?? 0) - (b.eliminatedAt ?? 0))
    .map((p) => p.id);

  const sortedSidebar = [...state.players].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return (b.eliminatedAt ?? 0) - (a.eliminatedAt ?? 0);
  });

  return (
    <div className="screen-shell">
      <header className="game-hud">
        <h1 className="game-hud-title">SUMO ARENA</h1>
        <span className="pill pill-magenta" style={{ fontSize: '0.88rem', padding: '8px 18px' }}>
          {aliveCount} / {totalCount} BERTAHAN • RING MENYUSUT {formatClock(state.elapsed)}
        </span>
        <div className="screen-topbar-right">
          <span className="pill">ROOM: {roomCode}</span>
          <button type="button" className="btn btn-ghost" onClick={onToggleMute}>
            {muted ? '🔇 Suara: OFF' : '🔊 Suara: ON'}
          </button>
        </div>
      </header>

      <div className="sumo-layout">
        <section className="panel-card sumo-canvas-card">
          <canvas ref={canvasRef} width={640} height={640} />
        </section>

        <aside className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel-heading" style={{ marginBottom: 0 }}>
            <h2>Status Pemain</h2>
          </div>

          <div className="status-list">
            {sortedSidebar.map((p) => {
              const elimIdx = eliminatedIds.indexOf(p.id);
              const elimRank = elimIdx !== -1 ? totalCount - elimIdx : null;
              return (
                <div
                  key={p.id}
                  className={`status-item ${p.alive ? '' : 'eliminated'}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {p.alive ? (
                      <span
                        className="status-dot"
                        style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }}
                      />
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>✕</span>
                    )}
                    <span
                      style={{
                        color: p.alive ? p.color : 'var(--text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {p.avatar} {p.name}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      color: p.alive ? 'var(--emerald)' : 'var(--text-secondary)',
                      flexShrink: 0,
                    }}
                  >
                    {p.alive ? 'Bertahan' : `Tereliminasi (#${elimRank})`}
                  </span>
                </div>
              );
            })}
          </div>

          {state.eliminationLog.length > 0 && (
            <div style={{ marginTop: 'auto' }}>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: 'var(--text-secondary)',
                  letterSpacing: '0.08em',
                  marginBottom: 8,
                }}
              >
                LOG ELIMINASI
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[...state.eliminationLog].reverse().map((log, i) => (
                  <div
                    key={`${log.playerId}-${i}`}
                    style={{
                      fontSize: '0.82rem',
                      color: '#fda4af',
                      background: 'rgba(239, 68, 68, 0.1)',
                      padding: '6px 10px',
                      borderRadius: 8,
                    }}
                  >
                    💥 {log.avatar} {log.name} keluar ring! ({log.time.toFixed(1)} dtk)
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
