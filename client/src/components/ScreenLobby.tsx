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
  const {
    room,
    joinUrl,
    muted,
    onToggleMute,
    onNavigateHome,
    onSelectGame,
    onSetLobbyStage,
    onStartGame,
  } = props;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#06142A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [joinUrl]);

  const host = room.players.find((p) => p.isHost);
  const selectedGame = GAME_CATALOG.find((g) => g.id === room.selectedGame) ?? GAME_CATALOG[0];

  const openController = () =>
    window.open(`${window.location.origin}/play?room=${room.code}`, '_blank', 'noopener');

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <button type="button" className="brand-row" onClick={onNavigateHome}>
          <span className="brand-badge" aria-hidden="true">M</span>
          <span>MabarPlay</span>
        </button>

        <nav className="stepper" aria-label="Tahap persiapan room">
          <div
            className={`stepper-step ${
              room.lobbyStage === 'station' ? 'is-active' : 'is-done'
            }`}
          >
            1. Hubungkan HP
          </div>
          <span className="stepper-arrow" aria-hidden="true">→</span>
          <div
            className={`stepper-step ${
              room.lobbyStage === 'crew'
                ? 'is-active'
                : room.lobbyStage === 'launch'
                  ? 'is-done'
                  : ''
            }`}
          >
            2. Kru Masuk ({room.players.length}/{MAX_PLAYERS})
          </div>
          <span className="stepper-arrow" aria-hidden="true">→</span>
          <div className={`stepper-step ${room.lobbyStage === 'launch' ? 'is-active' : ''}`}>
            3. Siap Main
          </div>
        </nav>

        <div className="screen-topbar-right">
          {room.lobbyStage === 'launch' && (
            <button
              type="button"
              className="btn btn-indigo"
              onClick={() => onSetLobbyStage('crew')}
            >
              + Tambah HP Lain
            </button>
          )}
          <span className="pill">ROOM: {room.code}</span>
          <button
            type="button"
            className="btn btn-ghost icon-btn"
            aria-label={muted ? 'Nyalakan efek suara' : 'Matikan efek suara'}
            aria-pressed={!muted}
            onClick={onToggleMute}
          >
            <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
          </button>
        </div>
      </header>

      <main className="screen-main">
        {room.lobbyStage === 'station' && (
          <section className="station-card">
            <div className="station-card-left">
              <span className="station-badge">
                {selectedGame.title.toUpperCase()} • 2–8 PEMAIN
              </span>
              <h1>Stasiun Room Siap Dibuka</h1>
              <p className="station-sub">
                Scan QR di kanan memakai kamera HP, atau buka tautan di browser HP. HP otomatis
                menjadi remote 4 arah untuk memilih dan memulai game.
              </p>
              <div className="orbital-preview-box">
                <div className="station-emblem-ring" aria-hidden="true">
                  <span className="station-emblem-code">{selectedGame.title}</span>
                </div>
              </div>
              <div className="status-pill-static" role="status">
                <span className="live-dot" aria-hidden="true" />
                <span>Menunggu HP pertama terhubung ke Room {room.code}...</span>
              </div>
            </div>

            <div className="scan-dock">
              <h2>Scan dari HP Kamu</h2>
              <div className="qr-frame">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    width={200}
                    height={200}
                    alt={`Kode QR untuk bergabung ke room ${room.code}`}
                  />
                ) : (
                  <div className="qr-loading-placeholder" role="status">
                    Menyiapkan QR...
                  </div>
                )}
                <span className="qr-caption">Scan pakai kamera HP</span>
              </div>
              <div className="scan-code-box" aria-label={`Kode room ${room.code}`}>
                {room.code}
              </div>
              <div className="wifi-hint">
                Buka di browser HP: <strong>{joinUrl}</strong>
              </div>
              <button type="button" className="btn btn-indigo" onClick={openController}>
                + Buka Controller (Tab Baru)
              </button>
            </div>
          </section>
        )}

        {room.lobbyStage === 'crew' && (
          <section className="crew-stage">
            <div className="crew-main">
              <h1>
                Kru Mabar Bergabung ({room.players.length}/{MAX_PLAYERS})
              </h1>
              <p className="crew-sub">
                Teman lain masih bisa scan QR di samping sebelum Host menekan OK.
              </p>
              <div className="boarding-grid">
                {room.players.map((p, idx) => (
                  <div key={p.id} className={`boarding-card ${p.isHost ? 'is-host' : ''}`}>
                    <div
                      className="avatar-circle"
                      style={{ background: p.color }}
                      aria-hidden="true"
                    >
                      {p.avatar}
                    </div>
                    <div className="player-tile-name">{p.name}</div>
                    <div className="boarding-meta">
                      {p.isHost ? 'HOST • REMOTE AKTIF' : `PEMAIN #${idx + 1} • SIAP`}
                    </div>
                  </div>
                ))}
                {Array.from({ length: Math.max(0, 4 - room.players.length) }).map((_, i) => (
                  <div key={i} className="boarding-card empty-slot">
                    + Slot Pemain #{room.players.length + i + 1}
                  </div>
                ))}
              </div>

              <div className="library-preview-strip" role="group" aria-label="Pilih game di lobi">
                {GAME_CATALOG.map((g) => {
                  const isSpotlit = room.selectedGame === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      className={`library-preview-item ${isSpotlit ? 'spotlit' : ''}`}
                      aria-pressed={isSpotlit}
                      onClick={() => onSelectGame(g.id)}
                    >
                      {isSpotlit && <span className="spotlight-pill">DISOROT REMOTE</span>}
                      <span className="library-preview-title">{g.title}</span>
                      <span className="library-preview-tag">{g.tagline}</span>
                    </button>
                  );
                })}
              </div>

              <div className="host-action-bar">
                <span className="host-action-bar-text">
                  {host?.name ?? 'Host'} (Host) siap? Tekan OK di HP atau lanjut di sini
                </span>
                <button
                  type="button"
                  className="btn btn-emerald"
                  onClick={() => onSetLobbyStage('launch')}
                >
                  Lanjut ke Briefing →
                </button>
              </div>
            </div>

            <aside className="mini-invite-dock">
              <h2>Undang Teman Lain</h2>
              <div className="qr-frame">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    width={160}
                    height={160}
                    alt={`Kode QR untuk mengundang teman ke room ${room.code}`}
                  />
                ) : (
                  <div className="qr-loading-placeholder qr-loading-sm" role="status">
                    Menyiapkan QR...
                  </div>
                )}
              </div>
              <div className="scan-code-box" aria-label={`Kode room ${room.code}`}>
                {room.code}
              </div>
              <button type="button" className="btn btn-indigo" onClick={openController}>
                + Buka Controller (Tab Baru)
              </button>
            </aside>
          </section>
        )}

        {room.lobbyStage === 'launch' && (
          <section className="launch-deck">
            <div className="launch-deck-inner">
              <div className="launch-deck-copy">
                <span className="launch-badge">CONTROLLER HP AKTIF • SIAP MULAI</span>
                <h1 className="launch-game-title">{selectedGame.title}</h1>
                <p className="launch-game-desc">
                  HP semua pemain sudah beralih ke Mode Controller {selectedGame.title}.{' '}
                  {selectedGame.controlsHint}.
                </p>
                <div className="launch-player-chips">
                  {room.players.map((p) => (
                    <div key={p.id} className={`launch-chip ${p.isHost ? 'is-host' : ''}`}>
                      <span aria-hidden="true">{p.avatar}</span>
                      <span>
                        {p.name}
                        {p.isHost ? ' (Host)' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="launch-deck-emblem" aria-hidden="true">
                <div className="station-emblem-ring">
                  <span className="station-emblem-code">{selectedGame.category ?? 'Party'}</span>
                </div>
              </div>
            </div>

            <div className="launch-deck-strip">
              <div className="launch-checklist">
                <span>Gratis tanpa iklan</span>
                <span>•</span>
                <span>Ganti game kapan saja dari Remote HP</span>
              </div>
              <div className="launch-actions">
                <button
                  type="button"
                  className="btn btn-indigo"
                  onClick={() => onSetLobbyStage('crew')}
                >
                  Ganti Game
                </button>
                <button
                  type="button"
                  className="btn btn-emerald"
                  onClick={onStartGame}
                  disabled={room.players.length < MIN_PLAYERS}
                >
                  Mulai Ronde Sekarang
                </button>
              </div>
              {room.players.length < MIN_PLAYERS && (
                <div className="launch-hint" role="status">
                  Butuh minimal {MIN_PLAYERS} pemain untuk mulai.
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
