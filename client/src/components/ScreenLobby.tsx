import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { GAME_CATALOG, MAX_PLAYERS, MIN_PLAYERS } from '../../../shared/constants';
import type { GameId, LobbyStage, RoomState } from '../../../shared/types';

interface ScreenLobbyProps {
  room: RoomState;
  joinUrl: string;
  muted: boolean;
  onToggleMute: () => void;
  onNavigateHome: () => void;
  onSelectGame: (gameId: GameId) => void;
  onSetLobbyStage: (stage: LobbyStage) => void;
  onStartGame: () => void;
}

export function ScreenLobby(props: ScreenLobbyProps) {
  const { room, joinUrl, muted, onToggleMute, onNavigateHome, onSelectGame, onSetLobbyStage, onStartGame } = props;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(joinUrl, { width: 240, margin: 1, color: { dark: '#06142A', light: '#FFFFFF' } })
      .then(setQrDataUrl).catch(() => setQrDataUrl(''));
  }, [joinUrl]);

  const host = room.players.find((p) => p.isHost);
  const selectedGame = GAME_CATALOG.find((g) => g.id === room.selectedGame) ?? GAME_CATALOG[0];

  const openController = () => window.open(`${window.location.origin}/play?room=${room.code}`, '_blank');

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <button type="button" className="brand-row" onClick={onNavigateHome}>
          <span className="brand-badge">M</span>
          <span>MabarPlay</span>
        </button>

        <div className="stepper">
          <div className={`stepper-step ${room.lobbyStage === 'station' ? 'is-active' : 'is-done'}`}>1. Hubungkan HP</div>
          <div className="stepper-arrow">→</div>
          <div className={`stepper-step ${room.lobbyStage === 'crew' ? 'is-active' : room.lobbyStage === 'launch' ? 'is-done' : ''}`}>2. Kru Masuk ({room.players.length}/8)</div>
          <div className="stepper-arrow">→</div>
          <div className={`stepper-step ${room.lobbyStage === 'launch' ? 'is-active' : ''}`}>3. Siap Main!</div>
        </div>

        <div className="screen-topbar-right">
          {room.lobbyStage === 'launch' && (
            <button className="btn btn-indigo" onClick={() => onSetLobbyStage('crew')}>+ Tambah HP Lain</button>
          )}
          <span className="pill">ROOM: {room.code}</span>
          <button className="btn btn-ghost" onClick={onToggleMute}>{muted ? '🔇' : '🔊'}</button>
        </div>
      </header>

      {room.lobbyStage === 'station' && (
        <section className="station-card">
          <div className="station-card-left">
            <span className="station-badge">{selectedGame.title.toUpperCase()} • 2–8 PEMAIN</span>
            <h2>Stasiun Room Siap Dibuka</h2>
            <p className="station-sub">Scan QR di kanan menggunakan kamera HP, atau buka URL di bawah. HP otomatis menjadi remote 4 arah untuk memilih dan memulai game.</p>
            <div className="orbital-preview-box">
              <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--surface-deep)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>{selectedGame.icon}</div>
            </div>
            <div className="status-pill-pulse">● Menunggu HP pertama terhubung ke Room {room.code}...</div>
          </div>
          <div className="scan-dock">
            <h3>Scan dari HP Kamu</h3>
            <div className="qr-frame">
              {qrDataUrl && <img src={qrDataUrl} />}
              <span className="qr-caption">Scan pakai kamera HP</span>
            </div>
            <div className="scan-code-box">{room.code}</div>
            <div className="wifi-hint">Buka di browser HP: <strong>{joinUrl}</strong></div>
            <button className="btn btn-indigo" onClick={openController}>+ Buka Controller (Tab Baru)</button>
          </div>
        </section>
      )}

      {room.lobbyStage === 'crew' && (
        <section className="crew-stage">
          <div className="crew-main">
            <h2>Kru Mabar Bergabung ({room.players.length}/8)</h2>
            <p className="crew-sub">Teman lain masih bisa scan QR di samping sebelum Host menekan OK.</p>
            <div className="boarding-grid">
              {room.players.map(p => (
                <div key={p.id} className={`boarding-card ${p.isHost ? 'is-host' : ''}`}>
                  <div className="avatar-circle" style={{ background: p.color }}>{p.avatar}</div>
                  <div className="player-tile-name">{p.name}</div>
                  <div className="boarding-meta">{p.isHost ? 'HOST • REMOTE AKTIF' : 'PEMAIN • SIAP'}</div>
                </div>
              ))}
              {Array.from({ length: Math.max(0, 4 - room.players.length) }).map((_, i) => (
                <div key={i} className="boarding-card empty-slot">+ Slot Pemain #{room.players.length + i + 1}</div>
              ))}
            </div>
            <div className="library-preview-strip">
              {GAME_CATALOG.map(g => (
                <div key={g.id} className={`library-preview-item ${room.selectedGame === g.id ? 'spotlit' : ''}`} onClick={() => onSelectGame(g.id)}>
                  {room.selectedGame === g.id && <span className="spotlight-pill">DISOROT REMOTE</span>}
                  <h3>{g.icon} {g.title}</h3>
                </div>
              ))}
            </div>
            <div className="host-action-bar">
              <span className="host-action-bar-text">{host?.name ?? 'Host'} (Host) siap? Tekan OK di HP atau lanjut di sini</span>
              <button className="btn btn-emerald" onClick={() => onSetLobbyStage('launch')}>Lanjut ke Briefing →</button>
            </div>
          </div>
          <div className="mini-invite-dock">
            <h3>Undang Teman Lain</h3>
            <div className="qr-frame">{qrDataUrl && <img src={qrDataUrl} />}</div>
            <div className="scan-code-box">{room.code}</div>
            <button className="btn btn-indigo" onClick={openController}>+ Buka Controller (Tab Baru)</button>
          </div>
        </section>
      )}

      {room.lobbyStage === 'launch' && (
        <section className="launch-deck">
          <div className="launch-deck-inner">
            <div>
              <span className="launch-badge" style={{ alignSelf: 'flex-start', display: 'inline-flex', marginBottom: 8 }}>CONTROLLER HP AKTIF • SIAP MULAI</span>
              <h2 className="launch-game-title">{selectedGame.title}</h2>
              <p className="launch-game-desc">HP semua pemain sudah beralih ke Mode Controller {selectedGame.title}. {selectedGame.controlsHint}.</p>
              <div className="launch-player-chips">
                {room.players.map(p => <div key={p.id} className={`launch-chip ${p.isHost ? 'is-host' : ''}`}>{p.avatar} {p.name}</div>)}
              </div>
            </div>
            <div style={{ fontSize: '6rem', textAlign: 'center' }}>{selectedGame.icon}</div>
          </div>
          <div className="launch-deck-strip">
            <div className="launch-checklist">
              <span>✓ 100% Gratis Tanpa Iklan</span>
              <span>✓ Bebas Ganti Game dari Remote HP</span>
            </div>
            <div className="launch-actions">
              <button className="btn btn-indigo" onClick={() => onSetLobbyStage('crew')}>Ganti Game</button>
              <button className="btn btn-emerald" onClick={onStartGame} disabled={room.players.length < MIN_PLAYERS}>▶ Mulai Ronde Sekarang</button>
            </div>
            {room.players.length < MIN_PLAYERS && <div className="launch-hint">Butuh minimal {MIN_PLAYERS} pemain untuk mulai.</div>}
          </div>
        </section>
      )}
    </div>
  );
}