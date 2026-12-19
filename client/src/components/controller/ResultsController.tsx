import { MIN_PLAYERS } from '../../../../shared/constants';
import type { Player, RoomState, RoundResult } from '../../../../shared/types';

interface ResultsControllerProps {
  room: RoomState;
  me: Player;
  results: RoundResult | null;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onBackToRemote?: () => void;
}

export function ResultsController({
  room,
  me,
  results,
  onPlayAgain,
  onReturnToLobby,
  onBackToRemote,
}: ResultsControllerProps) {
  const myStanding = results?.standings.find((s) => s.playerId === me.id);
  const host = room.players.find((p) => p.isHost);
  const canPlayAgain = room.players.length >= MIN_PLAYERS;

  return (
    <div className="play-shell" style={{ justifyContent: 'space-between' }}>
      <header className="play-topbar">
        {onBackToRemote && (
          <button type="button" className="btn btn-indigo" onClick={onBackToRemote}>
            ← Remote
          </button>
        )}
        <span style={{ fontWeight: 900, color: 'var(--amber)', flex: 1, textAlign: 'center' }}>🏆 HASIL RONDE</span>
        <span className="pill">ROOM {room.code}</span>
      </header>

      <section
        className="panel-card"
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          padding: '28px 20px',
        }}
      >
        <div
          className="avatar-circle"
          style={{ background: me.color, width: 72, height: 72, fontSize: '2.2rem' }}
        >
          {me.avatar}
        </div>
        <h2 style={{ margin: 0, fontSize: '1.45rem' }}>{me.name}</h2>

        {myStanding ? (
          <>
            <span className="pill pill-amber" style={{ fontSize: '1rem', padding: '8px 18px' }}>
              Peringkat #{myStanding.rank} • +{myStanding.pointsEarned} pts
            </span>
            {myStanding.detail && (
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {myStanding.detail}
              </p>
            )}
          </>
        ) : null}

        <div
          style={{
            marginTop: 6,
            fontSize: '1.1rem',
            fontWeight: 900,
            color: 'var(--cyan)',
          }}
        >
          Total Skor Sesi: {me.score} pts
        </div>
      </section>

      {me.isHost ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn btn-emerald"
            style={{ width: '100%', padding: '15px', fontSize: '1.05rem' }}
            disabled={!canPlayAgain}
            onClick={onPlayAgain}
          >
            🔄 Main Lagi
          </button>
          <button
            type="button"
            className="btn btn-sky"
            style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
            onClick={onReturnToLobby}
          >
            🎮 Ganti Game (Lobi)
          </button>
          {!canPlayAgain && (
            <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--amber)' }}>
              Butuh minimal {MIN_PLAYERS} pemain untuk Main Lagi.
            </div>
          )}
        </div>
      ) : (
        <div className="panel-card" style={{ textAlign: 'center', fontSize: '0.9rem' }}>
          Menunggu <strong>{host?.name ?? 'Host'}</strong> (Host) memilih Main Lagi atau
          kembali ke lobi...
        </div>
      )}
    </div>
  );
}
