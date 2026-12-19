import { GAME_CATALOG, MAX_PLAYERS } from '../../../../shared/constants';
import type { Player, RemoteDirection, RoomState } from '../../../../shared/types';

interface RemoteControllerProps {
  room: RoomState;
  me: Player;
  onNavigate: (dir: RemoteDirection) => void;
  onConfirm: () => void;
  onLeave: () => void;
  onAddBot?: () => void;
  onRemoveBot?: () => void;
}

function RemoteArrow({ dir }: { dir: RemoteDirection }) {
  const rotation =
    dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 16 16"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)`, display: 'block' }}
    >
      <path d="M8 2.8L13.6 11.8H2.4L8 2.8Z" fill="currentColor" />
    </svg>
  );
}

export function RemoteController({
  room,
  me,
  onNavigate,
  onConfirm,
  onLeave,
  onAddBot,
  onRemoveBot,
}: RemoteControllerProps) {
  const host = room.players.find((p) => p.isHost);
  const selectedGame = GAME_CATALOG.find((g) => g.id === room.selectedGame);
  const botCount = room.players.filter((p) => p.isBot).length;

  return (
    <div className="play-shell">
      <header className="play-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span
            className="avatar-circle"
            style={{ background: me.color, width: 38, height: 38, fontSize: '1.2rem' }}
            aria-hidden="true"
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
              {me.isHost ? `REMOTE HOST • ROOM ${room.code}` : `PEMAIN • ROOM ${room.code}`}
            </div>
          </div>
        </div>
        <span className="pill pill-emerald">
          {room.players.length}/{MAX_PLAYERS} Siap
        </span>
      </header>

      <main className="remote-main">
        <section className="panel-card" style={{ padding: '16px' }} aria-live="polite">
          <div
            style={{
              fontSize: '0.74rem',
              fontWeight: 800,
              color: 'var(--text-secondary)',
              marginBottom: 8,
            }}
          >
            DISOROT DI LIBRARY LAYAR UTAMA
          </div>
          {selectedGame ? (
            <>
              <h1 style={{ margin: '0 0 4px', fontSize: '1.25rem', color: 'var(--accent-sky)' }}>
                {selectedGame.title}
              </h1>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                2–8 Pemain • {selectedGame.tagline}
              </div>
            </>
          ) : (
            <h1 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-secondary)' }}>
              Menunggu Host...
            </h1>
          )}
        </section>

        <div className="dpad-housing">
          <div className="dpad-grid" role="group" aria-label="Remote navigasi 4 arah">
            <button
              type="button"
              className="btn btn-indigo dpad-btn dpad-up"
              aria-label="Geser atas"
              onClick={() => me.isHost && onNavigate('up')}
              disabled={!me.isHost}
            >
              <RemoteArrow dir="up" />
            </button>
            <button
              type="button"
              className="btn btn-indigo dpad-btn dpad-left"
              aria-label="Geser kiri"
              onClick={() => me.isHost && onNavigate('left')}
              disabled={!me.isHost}
            >
              <RemoteArrow dir="left" />
            </button>
            <button
              type="button"
              className="btn btn-sky dpad-btn dpad-ok"
              aria-label="Konfirmasi pilihan game (OK)"
              onClick={() => me.isHost && onConfirm()}
              disabled={!me.isHost}
            >
              <span className="dpad-ok-main">OK</span>
              <span className="dpad-ok-sub">PILIH</span>
            </button>
            <button
              type="button"
              className="btn btn-indigo dpad-btn dpad-right"
              aria-label="Geser kanan"
              onClick={() => me.isHost && onNavigate('right')}
              disabled={!me.isHost}
            >
              <RemoteArrow dir="right" />
            </button>
            <button
              type="button"
              className="btn btn-indigo dpad-btn dpad-down"
              aria-label="Geser bawah"
              onClick={() => me.isHost && onNavigate('down')}
              disabled={!me.isHost}
            >
              <RemoteArrow dir="down" />
            </button>
          </div>
        </div>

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

        <p
          style={{
            textAlign: 'center',
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
            margin: '0 10px',
          }}
        >
          {me.isHost
            ? 'Arahkan Atas, Bawah, Kiri, atau Kanan di library, lalu tekan OK untuk berubah jadi controller.'
            : `Menunggu ${host?.name ?? 'Host'} (Host) memilih game lewat Remote...`}
        </p>
      </main>

      <footer className="remote-footer">
        <button type="button" className="btn btn-indigo" style={{ width: '100%' }} onClick={onLeave}>
          Keluar Room
        </button>
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.74rem',
            color: 'var(--text-secondary)',
            marginTop: 10,
          }}
        >
          {me.name} • Room {room.code} • Terhubung Live
        </div>
      </footer>
    </div>
  );
}
