import { GAME_CATALOG } from '../../../shared/constants';
import type { RoomState, RoundResult } from '../../../shared/types';
import '../styles/sumo3d.css';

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
  const isSumo = results.gameId === 'sumo';

  if (isSumo) {
    const round = results.round ?? 1;
    const totalRounds = results.totalRounds ?? 3;
    const hasNextRound = round < totalRounds;
    const winner = top3[0];

    return (
      <div className="sumo-podium-screen">
        <header className="sumo-topbar">
          <div className="sumo-topbar-left">
            <span className="sumo-brand-subtitle">RONDE {round} SELESAI</span>
            <span className="sumo-pill sumo-pill-gold">SUMO ARENA 3D</span>
          </div>
          <div className="sumo-topbar-right">
            <div className="sumo-pill">ROOM: {room.code}</div>
            <button type="button" className="btn btn-ghost" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} style={{ background: 'var(--sumo-wood-overlay)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <SpeakerIcon muted={muted} />
            </button>
          </div>
        </header>

        <div className="sumo-podium-content">
          <div className="sumo-podium-main">
            <div className="sumo-pill sumo-pill-emerald" style={{ fontSize: '1rem', padding: '8px 20px' }}>
              RONDE {round} DARI {totalRounds} SELESAI
            </div>
            <h1>{winner ? `${winner.avatar} ${winner.name} Memenangkan Ronde ${round}!` : `Ronde ${round} Selesai!`}</h1>

            <div className="sumo-podium-stage">
              {podiumOrder.map((entry) => {
                const pedestalClass = entry.rank === 1 ? 'gold' : entry.rank === 2 ? 'silver' : 'bronze';
                return (
                  <div key={entry.playerId} className={`sumo-podium-pedestal ${pedestalClass}`}>
                    {entry.rank === 1 && <div className="sumo-kicker">JUARA RONDE {round}</div>}
                    <div className="sumo-podium-avatar" style={{ background: entry.color }}>
                      {entry.avatar}
                    </div>
                    <div style={{ fontWeight: 800, marginTop: '20px', textAlign: 'center', padding: '0 10px' }}>
                      {entry.name}
                      {!connectedIds.has(entry.playerId) && (
                        <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--sumo-text-secondary)', fontWeight: 600 }}>
                          (Terputus)
                        </span>
                      )}
                    </div>
                    <div className="sumo-podium-pts">
                      +{entry.pointsEarned} pts
                      {(entry.kos ?? 0) > 0 && (
                        <span className="sumo-ko-pill">{entry.kos} KO (+{(entry.kos ?? 0) * 25})</span>
                      )}
                    </div>
                    {entry.detail && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--sumo-text-secondary)', marginTop: 2, textAlign: 'center', fontWeight: 600 }}>
                        {entry.detail}
                      </div>
                    )}
                    <div className="sumo-podium-rank">#{entry.rank}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sumo-leaderboard-card">
            <h2>Klasemen Sementara (R{round}/{totalRounds})</h2>
            <div className="sumo-leaderboard-list">
              {sessionLeaderboard.map((p, idx) => {
                const earned = results.deltas[p.id] ?? 0;
                return (
                  <div key={p.id} className="sumo-leaderboard-row">
                    <div className="sumo-leaderboard-row-left">
                      <span className="sumo-row-rank">#{idx + 1}</span>
                      <span className="sumo-row-dot" style={{ background: p.color }} />
                      <span className="sumo-row-name">{p.avatar} {p.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {earned > 0 && <span className="sumo-pill sumo-pill-emerald" style={{ fontSize: '0.75rem', padding: '2px 8px' }}>+{earned}</span>}
                      <span className="sumo-row-score">{p.score} pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="sumo-waiting-footer">
          <div className="sumo-pill sumo-pill-gold" style={{ fontSize: '0.95rem', padding: '12px 24px' }}>
            Menunggu {host?.name ?? 'Host'} (Host) di HP untuk memilih &quot;{hasNextRound ? 'Lanjut ke Ronde ' + (round + 1) : 'Main Lagi'}&quot; atau &quot;Ganti Game&quot;...
          </div>
        </div>
      </div>
    );
  }

  // Fallback for Quiz & Tap Race
  const podiumOrderGalaxy = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <div className="screen-topbar-left">
          <span className="game-hud-title">
            🏆 HASIL {gameInfo?.title.toUpperCase() ?? 'RONDE'}
          </span>
          <span className="pill pill-amber">ROOM: {room.code}</span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onToggleMute} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <SpeakerIcon muted={muted} />
          <span>{muted ? 'Suara: OFF' : 'Suara: ON'}</span>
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
              {podiumOrderGalaxy.map((entry) => (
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
