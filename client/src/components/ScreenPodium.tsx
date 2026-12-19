import { GAME_CATALOG } from '../../../shared/constants';
import type { RoomState, RoundResult } from '../../../shared/types';

interface ScreenPodiumProps {
  room: RoomState;
  results: RoundResult;
  muted: boolean;
  onToggleMute: () => void;
}

export function ScreenPodium({
  room,
  results,
  muted,
  onToggleMute,
}: ScreenPodiumProps) {
  const gameInfo = GAME_CATALOG.find((g) => g.id === results.gameId);
  const host = room.players.find((p) => p.isHost);
  const top3 = results.standings.slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  const sessionLeaderboard = [...room.players].sort((a, b) => b.score - a.score);
  const connectedIds = new Set(room.players.map((p) => p.id));

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <div className="screen-topbar-left">
          <span className="game-hud-title">
            🏆 HASIL {gameInfo?.title.toUpperCase() ?? 'RONDE'}
          </span>
          <span className="pill pill-amber">ROOM: {room.code}</span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onToggleMute}>
          {muted ? '🔇 Suara: OFF' : '🔊 Suara: ON'}
        </button>
      </header>

      <div className="podium-wrap">
        <div className="podium-header">
          <span className="pill pill-cyan">RONDE SELESAI</span>
          <h1>
            {top3[0]
              ? `${top3[0].avatar} ${top3[0].name} Menjadi Juara!`
              : 'Pertandingan Selesai!'}
          </h1>
        </div>

        <div className="podium-grid">
          <section className="panel-card">
            <div className="panel-heading">
              <h2>Podium Ronde Ini</h2>
            </div>

            <div className="podium-stage">
              {podiumOrder.map((entry) => (
                <div key={entry.playerId} className="podium-col">
                  <div
                    className="avatar-circle"
                    style={{
                      background: entry.color,
                      width: entry.rank === 1 ? 66 : 54,
                      height: entry.rank === 1 ? 66 : 54,
                      fontSize: entry.rank === 1 ? '2rem' : '1.6rem',
                    }}
                  >
                    {entry.avatar}
                  </div>
                  <div style={{ fontWeight: 800, textAlign: 'center' }}>
                    {entry.name}
                    {!connectedIds.has(entry.playerId) && (
                      <span
                        style={{
                          display: 'block',
                          fontSize: '0.72rem',
                          color: 'var(--text-secondary)',
                          fontWeight: 600,
                        }}
                      >
                        (Terputus)
                      </span>
                    )}
                  </div>
                  <div className={`podium-bar rank-${entry.rank}`}>
                    <div style={{ fontSize: '1.7rem' }}>#{entry.rank}</div>
                    <div style={{ fontSize: '1rem', marginTop: 4 }}>
                      +{entry.pointsEarned} pts
                    </div>
                    {entry.detail && (
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--text-secondary)',
                          marginTop: 6,
                          textAlign: 'center',
                          fontWeight: 600,
                        }}
                      >
                        {entry.detail}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-heading">
              <h2>Klasemen Sesi (Total Skor)</h2>
            </div>

            <div className="leaderboard-list">
              {sessionLeaderboard.map((p, idx) => {
                const earned = results.deltas[p.id] ?? 0;
                return (
                  <div key={p.id} className="leaderboard-row">
                    <div className="leaderboard-row-left">
                      <span className="rank-num">#{idx + 1}</span>
                      <span
                        className="avatar-circle"
                        style={{
                          background: p.color,
                          width: 36,
                          height: 36,
                          fontSize: '1.1rem',
                        }}
                      >
                        {p.avatar}
                      </span>
                      <span style={{ fontWeight: 800 }}>{p.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {earned > 0 && (
                        <span className="pill pill-emerald">+{earned}</span>
                      )}
                      <span style={{ fontWeight: 900, color: 'var(--cyan)' }}>
                        {p.score} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="pill pill-amber" style={{ fontSize: '0.92rem', padding: '10px 20px' }}>
          Menunggu {host?.name ?? 'Host'} (Host) memilih &quot;Main Lagi&quot; atau
          &quot;Ganti Game (Lobi)&quot; di HP...
        </div>
      </div>
    </div>
  );
}
