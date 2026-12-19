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
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center' }}>
          {selectedGame.id === 'sumo' && (
            <div style={{ width: 96, height: 96, borderRadius: '50%', border: '2px solid rgba(165,215,232,0.5)', background: 'radial-gradient(circle, rgba(25,55,109,0.7) 0%, rgba(11,36,71,0.95) 75%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(165,215,232,0.25)' }}>
              <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent-sky)', boxShadow: '0 0 16px rgba(165,215,232,0.8)', border: '2px solid #D8F1FA' }} />
            </div>
          )}
          {selectedGame.id === 'quiz' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 44px)', gap: 8 }}>
              {[
                { label: 'A', bg: '#1D4ED8' },
                { label: 'B', bg: '#D97706' },
                { label: 'C', bg: '#059669' },
                { label: 'D', bg: '#DC2626' },
              ].map((t) => (
                <div key={t.label} style={{ width: 44, height: 44, borderRadius: 10, background: t.bg, color: '#fff', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.25)' }}>
                  {t.label}
                </div>
              ))}
            </div>
          )}
          {selectedGame.id === 'tap-race' && (
            <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'radial-gradient(circle, #34D399 0%, #059669 75%)', border: '3px solid #A7F3D0', color: '#052E1A', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(52,211,153,0.35)' }}>
              TAP
            </div>
          )}
        </div>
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
