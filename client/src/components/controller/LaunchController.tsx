import { MAX_PLAYERS, MIN_PLAYERS } from '../../../../shared/constants';
import type { Player, RoomState, GameCatalogItem } from '../../../../shared/types';

interface LaunchControllerProps {
  room: RoomState;
  me: Player;
  selectedGame: GameCatalogItem;
  onBackToRemote: () => void;
  onStartGame: () => void;
  onAddBot?: () => void;
  onRemoveBot?: () => void;
}

export function LaunchController({
  room,
  me,
  selectedGame,
  onBackToRemote,
  onStartGame,
  onAddBot,
  onRemoveBot,
}: LaunchControllerProps) {
  const canStart = room.players.length >= MIN_PLAYERS;
  const botCount = room.players.filter((p) => p.isBot).length;

  return (
    <div className="play-shell">
      <header className="play-topbar">
        <button
          type="button"
          className="btn btn-indigo"
          onClick={onBackToRemote}
          disabled={!me.isHost}
        >
          Remote
        </button>
        <span className="pill pill-sky">CONTROLLER AKTIF</span>
      </header>

      <main className="launch-controller-main">
        <section className="panel-card" style={{ textAlign: 'center', padding: '22px 20px' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-secondary)' }}>
            GAME TERPILIH SETELAH TEKAN OK
          </div>
          <h1 style={{ margin: '10px 0 8px', fontSize: '1.5rem' }}>{selectedGame.title}</h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            HP otomatis berganti dari Remote menjadi stik controller khusus game ini.
          </p>

          <div className="launch-ctrl-preview" aria-hidden="true">
            {selectedGame.id === 'sumo' && (
              <div className="preview-joystick">
                <div className="preview-joystick-knob" />
              </div>
            )}
            {selectedGame.id === 'quiz' && (
              <div className="preview-quiz-grid">
                <div className="preview-quiz-tile q-0">A</div>
                <div className="preview-quiz-tile q-1">B</div>
                <div className="preview-quiz-tile q-2">C</div>
                <div className="preview-quiz-tile q-3">D</div>
              </div>
            )}
            {selectedGame.id === 'tap-race' && <div className="preview-tap-btn">TAP</div>}
          </div>
        </section>

        {me.isHost && onAddBot && onRemoveBot && (
          <div className="cpu-action-row" role="group" aria-label="Kendali lawan CPU">
            <span className="cpu-action-row-label">Lawan CPU: {botCount}</span>
            <div className="cpu-action-row-buttons">
              <button
                type="button"
                className="btn btn-indigo"
                onClick={onAddBot}
                disabled={room.players.length >= MAX_PLAYERS}
              >
                + Tambah CPU
              </button>
              <button
                type="button"
                className="btn btn-indigo"
                onClick={onRemoveBot}
                disabled={botCount === 0}
              >
                Hapus CPU
              </button>
            </div>
          </div>
        )}

        {me.isHost ? (
          <button
            type="button"
            className="btn btn-emerald"
            style={{ width: '100%', padding: '16px', fontSize: '1.05rem' }}
            onClick={onStartGame}
            disabled={!canStart}
          >
            Mulai Ronde Sekarang
          </button>
        ) : (
          <div className="pill pill-emerald" style={{ justifyContent: 'center', padding: '14px' }}>
            Controller Aktif! Menunggu Host memulai ronde...
          </div>
        )}

        {!canStart && me.isHost && (
          <div
            role="status"
            style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--amber)' }}
          >
            Menunggu minimal {MIN_PLAYERS} pemain bergabung...
          </div>
        )}
      </main>
    </div>
  );
}
