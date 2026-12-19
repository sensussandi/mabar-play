import { MIN_PLAYERS } from '../../../../shared/constants';
import type { Player, RoomState, GameCatalogItem } from '../../../../shared/types';

interface LaunchControllerProps {
  room: RoomState;
  me: Player;
  selectedGame: GameCatalogItem;
  onBackToRemote: () => void;
  onStartGame: () => void;
}

export function LaunchController({
  room,
  me,
  selectedGame,
  onBackToRemote,
  onStartGame,
}: LaunchControllerProps) {
  const canStart = room.players.length >= MIN_PLAYERS;

  return (
    <div className="play-shell">
      <header className="play-topbar">
        <button type="button" className="btn btn-indigo" onClick={onBackToRemote} disabled={!me.isHost}>← Remote</button>
        <span className="pill pill-sky">CONTROLLER AKTIF</span>
      </header>

      <section className="panel-card" style={{ textAlign: 'center', padding: '20px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-secondary)' }}>GAME TERPILIH SETELAH TEKAN OK</div>
        <div style={{ fontSize: '3rem', margin: '10px 0' }}>{selectedGame.icon}</div>
        <h2 style={{ margin: '0 0 8px', fontSize: '1.45rem' }}>{selectedGame.title}</h2>
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>HP otomatis berganti dari Remote menjadi stik controller khusus game ini.</p>
      </section>

      {me.isHost ? (
        <button type="button" className="btn btn-emerald" style={{ width: '100%', padding: '16px', fontSize: '1.1rem' }} onClick={onStartGame} disabled={!canStart}>
          ▶ Mulai Ronde Sekarang
        </button>
      ) : (
        <div className="pill pill-emerald" style={{ justifyContent: 'center', padding: '16px' }}>✓ Controller Aktif! Menunggu Host memulai ronde...</div>
      )}
      
      {!canStart && me.isHost && (
        <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--amber)' }}>Menunggu minimal 2 pemain bergabung...</div>
      )}
    </div>
  );
}
