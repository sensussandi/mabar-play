import { GAME_CATALOG, MAX_PLAYERS } from '../../../../shared/constants';
import type { Player, RemoteDirection, RoomState } from '../../../../shared/types';

interface RemoteControllerProps {
  room: RoomState;
  me: Player;
  onNavigate: (dir: RemoteDirection) => void;
  onConfirm: () => void;
  onLeave: () => void;
}

export function RemoteController({
  room,
  me,
  onNavigate,
  onConfirm,
  onLeave,
}: RemoteControllerProps) {
  const host = room.players.find((p) => p.isHost);
  const selectedGame = GAME_CATALOG.find((g) => g.id === room.selectedGame);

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
              {me.isHost ? `REMOTE HOST • ROOM ${room.code}` : `PEMAIN • ROOM ${room.code}`}
            </div>
          </div>
        </div>
        <span className="pill pill-emerald">
          {room.players.length}/{MAX_PLAYERS} Siap
        </span>
      </header>

      <section className="panel-card" style={{ padding: '16px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 8 }}>
          DISOROT DI LIBRARY LAYAR UTAMA
        </div>
        {selectedGame ? (
          <>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.25rem', color: 'var(--accent-sky)' }}>
              {selectedGame.title}
            </h2>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
              2–8 Pemain • {selectedGame.tagline}
            </div>
          </>
        ) : (
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-secondary)' }}>
            Menunggu Host...
          </h2>
        )}
      </section>

      <div className="dpad-housing">
        <div className="dpad-grid">
          <button type="button" className="btn btn-indigo dpad-btn dpad-up" onClick={() => me.isHost && onNavigate('up')} disabled={!me.isHost}>▲</button>
          <button type="button" className="btn btn-indigo dpad-btn dpad-left" onClick={() => me.isHost && onNavigate('left')} disabled={!me.isHost}>◄</button>
          <button type="button" className="btn btn-sky dpad-btn dpad-ok" onClick={() => me.isHost && onConfirm()} disabled={!me.isHost}>
            <span style={{ fontSize: '0.95rem', fontWeight: 900 }}>OK</span>
            <span style={{ fontSize: '0.58rem', fontWeight: 700 }}>PILIH</span>
          </button>
          <button type="button" className="btn btn-indigo dpad-btn dpad-right" onClick={() => me.isHost && onNavigate('right')} disabled={!me.isHost}>►</button>
          <button type="button" className="btn btn-indigo dpad-btn dpad-down" onClick={() => me.isHost && onNavigate('down')} disabled={!me.isHost}>▼</button>
        </div>
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 10px' }}>
        {me.isHost ? 'Arahkan Atas / Bawah / Kiri / Kanan di library, lalu tekan OK untuk berubah jadi controller.' : `Menunggu ${host?.name ?? 'Host'} (Host) memilih game lewat Remote...`}
      </p>

      <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
        <button type="button" className="btn btn-indigo" style={{ flex: 1 }} onClick={onLeave}>Kembali</button>
        <button type="button" className="btn btn-indigo" style={{ flex: 1 }} onClick={onLeave}>Keluar Room</button>
      </div>
      
      <div style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 10 }}>
        {me.name} • Room {room.code} • Terhubung Live
      </div>
    </div>
  );
}
