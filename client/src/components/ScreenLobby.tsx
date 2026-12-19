import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { GAME_CATALOG, MAX_PLAYERS, MIN_PLAYERS } from '../../../shared/constants';
import type { GameId, LobbyStage, RoomState } from '../../../shared/types';
import { BrandMark } from './BrandMark';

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

  const stageEmblem = () => {
    if (selectedGame.id === 'quiz') {
      return (
        <svg width={150} height={150} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="10" width="21" height="19" rx="5" fill="#576CBC" />
          <rect x="35" y="10" width="21" height="19" rx="5" fill="#A5D7E8" />
          <rect x="8" y="35" width="21" height="19" rx="5" fill="#4ADE80" />
          <rect x="35" y="35" width="21" height="19" rx="5" fill="#19376D" stroke="#5B79BD" strokeWidth="1.5" />
        </svg>
      );
    }
    if (selectedGame.id === 'tap-race') {
      return (
        <svg width={150} height={150} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="14" width="48" height="8" rx="4" fill="#0B2447" stroke="#7B96DC" strokeWidth="1.5" />
          <rect x="8" y="14" width="34" height="8" rx="4" fill="#4ADE80" />
          <rect x="8" y="28" width="48" height="8" rx="4" fill="#0B2447" stroke="#7B96DC" strokeWidth="1.5" />
          <rect x="8" y="28" width="24" height="8" rx="4" fill="#A5D7E8" />
          <rect x="8" y="42" width="48" height="8" rx="4" fill="#0B2447" stroke="#7B96DC" strokeWidth="1.5" />
          <rect x="8" y="42" width="40" height="8" rx="4" fill="#576CBC" />
        </svg>
      );
    }
    return (
      <svg width={150} height={150} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="27" fill="none" stroke="#576CBC" strokeWidth="2.5" strokeDasharray="5 4" />
        <circle cx="32" cy="32" r="19" fill="#0B2447" stroke="#A5D7E8" strokeWidth="2.5" />
        <circle cx="25" cy="28" r="6" fill="#A5D7E8" />
        <circle cx="39" cy="36" r="6" fill="#4ADE80" />
      </svg>
    );
  };

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <BrandMark onClick={onNavigateHome} />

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
            <span aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                {muted ? (
                    <path fill="currentColor" d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.92 8.92 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27l7.73 7.73H3v6h4l5 5v-6.73l4.25 4.25c-.67.48-1.42.84-2.25 1.03v2.06c1.38-.28 2.62-.87 3.66-1.68L19.73 21 21 19.73l-9-9L4.27 3z" />
                ) : (
                    <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                )}
              </svg>
            </span>
            <span style={{ marginLeft: '4px' }}>{muted ? 'Suara: Mati' : 'Suara: Aktif'}</span>
          </button>
        </div>
      </header>

      <main className="screen-main">
        {room.lobbyStage === 'station' && (
          <section className="station-card">
            <div className="station-card-left">
              <span className="station-badge">{selectedGame.title.toUpperCase()} • 2–8 PEMAIN</span>
              <h1>Stasiun Room Siap Dibuka</h1>
              <p className="station-sub">
                Scan QR di kanan memakai kamera HP, atau buka tautan di browser HP. HP otomatis menjadi remote 4 arah untuk memilih dan memulai game.
              </p>
              <div className="station-arena-box">
                {stageEmblem()}
                <div className="status-pill-static" role="status">
                  <span className="live-dot" aria-hidden="true" />
                  <span>
                    Menunggu HP pertama terhubung ke Room {room.code}...
                  </span>
                </div>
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
                    alt={`Kode QR ruangan: ${room.code}`}
                  />
                ) : (
                  <div className="qr-loading-placeholder" role="status">
                    Menyiapkan QR...
                  </div>
                )}
              </div>
              <span className="qr-caption">Scan pakai kamera HP</span>
              <div className="scan-code-box" aria-label={`Kode ruangan ${room.code}`}>
                {room.code}
              </div>
              <div className="wifi-hint">
                Buka di browser HP: <strong>{joinUrl}</strong>
              </div>
              <button
                type="button"
                className="btn btn-indigo"
                onClick={openController}
              >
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
                      className="boarding-initial-box"
                      style={{ background: p.color }}
                      aria-hidden="true"
                    >
                      {p.name.trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="boarding-card-info">
                      <div className="player-tile-name">{p.name}</div>
                      <div className="boarding-meta" style={{ color: p.isHost ? '#4ADE80' : '#A5D7E8' }}>
                        {p.isHost ? 'HOST • REMOTE AKTIF' : `PEMAIN #${idx + 1} • SIAP`}
                      </div>
                    </div>
                  </div>
                ))}
                {Array.from({ length: Math.max(0, 4 - room.players.length) }).map((_, i) => (
                  <div key={i} className="boarding-card empty-slot">
                    + Slot Pemain #{room.players.length + i + 1} • Scan QR untuk masuk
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
                      <span className="chip-dot" style={{ background: p.color }} aria-hidden="true" />
                      <span>
                        {p.name}
                        {p.isHost ? ' (Host)' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="launch-deck-emblem" aria-hidden="true">
                {stageEmblem()}
              </div>
            </div>

            <div className="launch-deck-strip">
              <div className="launch-checklist">
                <span>✓ 100% Gratis Tanpa Iklan</span>
                <span>•</span>
                <span>✓ Bebas Ganti Game dari Remote HP</span>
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
                  ▶ Mulai Ronde Sekarang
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
