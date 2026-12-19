import {
  GAME_CATALOG,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from '../../../../shared/constants';
import type { GameId, Player, RoomState } from '../../../../shared/types';

interface LobbyControllerProps {
  room: RoomState;
  me: Player;
  onSelectGame: (gameId: GameId) => void;
  onStartGame: () => void;
}

export function LobbyController({
  room,
  me,
  onSelectGame,
  onStartGame,
}: LobbyControllerProps) {
  const canStart = room.players.length >= MIN_PLAYERS;
  const host = room.players.find((p) => p.isHost);

  return (
    <div className="play-shell">
      <header className="play-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span
            className="avatar-circle"
            style={{ background: me.color, width: 38, height: 38, fontSize: '1.2rem' }}
          >
            {me.avatar}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{me.name}</div>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                color: me.isHost ? 'var(--amber)' : 'var(--text-secondary)',
              }}
            >
              {me.isHost ? `★ HOST • ROOM ${room.code}` : `PEMAIN • ROOM ${room.code}`}
            </div>
          </div>
        </div>
        <span className="pill pill-emerald">
          {room.players.length}/{MAX_PLAYERS} Siap
        </span>
      </header>

      <div
        style={{
          fontSize: '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.1em',
          color: 'var(--text-secondary)',
          marginTop: 4,
        }}
      >
        {me.isHost ? 'PILIH GAME UNTUK MABAR' : 'GAME YANG DIPILIH HOST'}
      </div>

      <div className="controller-game-list">
        {GAME_CATALOG.map((game) => {
          const isSelected = room.selectedGame === game.id;
          return (
            <button
              key={game.id}
              type="button"
              className={`controller-game-card ${isSelected ? 'selected' : ''}`}
              onClick={() => me.isHost && onSelectGame(game.id)}
              disabled={!me.isHost}
              style={{ opacity: !me.isHost && !isSelected ? 0.55 : 1 }}
            >
              <h3 style={{ color: isSelected ? 'var(--cyan)' : 'var(--text-primary)' }}>
                <span>
                  {game.icon} {game.title}
                </span>
                {isSelected && <span>✓</span>}
              </h3>
              <p>{game.tagline}</p>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {game.controlsHint}
              </p>
            </button>
          );
        })}
      </div>

      {me.isHost ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn btn-cyan"
            style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }}
            disabled={!canStart}
            onClick={onStartGame}
          >
            MULAI GAME!
          </button>
          <div
            style={{
              textAlign: 'center',
              fontSize: '0.76rem',
              color: canStart ? 'var(--text-secondary)' : 'var(--amber)',
              fontWeight: 600,
            }}
          >
            {canStart
              ? 'Minimal 2 pemain • Semua layar langsung mulai'
              : `Menunggu minimal ${MIN_PLAYERS} pemain bergabung (${room.players.length}/${MIN_PLAYERS})`}
          </div>
        </div>
      ) : (
        <div
          className="panel-card"
          style={{ textAlign: 'center', padding: '16px', fontSize: '0.9rem' }}
        >
          Menunggu <strong>{host?.name ?? 'Host'}</strong> (Host) memilih &amp; memulai
          game...
        </div>
      )}
    </div>
  );
}
