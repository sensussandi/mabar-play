import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  GAME_CATALOG,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from '../../../shared/constants';
import type { RoomState } from '../../../shared/types';

interface ScreenLobbyProps {
  room: RoomState;
  joinUrl: string;
  muted: boolean;
  onToggleMute: () => void;
  onNavigateHome: () => void;
}

const GAME_TAG_META: Record<string, { label: string; color: string; bg: string }> = {
  sumo: {
    label: 'ARENA FISIKA',
    color: '#00E5FF',
    bg: 'rgba(0, 229, 255, 0.14)',
  },
  quiz: {
    label: '5 RONDE TRIVIA',
    color: '#FFB800',
    bg: 'rgba(255, 184, 0, 0.14)',
  },
  'tap-race': {
    label: 'ADU KECEPATAN',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
  },
};

export function ScreenLobby({
  room,
  joinUrl,
  muted,
  onToggleMute,
  onNavigateHome,
}: ScreenLobbyProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#0B0F1F',
        light: '#FFFFFF',
      },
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
  const emptySlotsCount = Math.max(0, Math.min(4, MAX_PLAYERS) - room.players.length);

  const openLocalControllerTab = () => {
    window.open(
      `${window.location.origin}/play?room=${encodeURIComponent(room.code)}`,
      '_blank',
      'noopener',
    );
  };

  return (
    <div className="screen-shell">
      <header className="screen-topbar">
        <div className="screen-topbar-left">
          <button
            type="button"
            className="brand-row"
            onClick={onNavigateHome}
            style={{ color: 'var(--cyan)' }}
          >
            <span className="brand-badge">M</span>
            <span>MabarPlay</span>
          </button>
          <span className="pill pill-emerald">
            ● LOBI AKTIF • {room.players.length}/{MAX_PLAYERS} PEMAIN
          </span>
        </div>

        <div className="screen-topbar-right">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={openLocalControllerTab}
          >
            + Buka Controller (Tab Baru)
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onToggleMute}
          >
            {muted ? '🔇 Suara: OFF' : '🔊 Suara: ON'}
          </button>
        </div>
      </header>

      <div className="screen-lobby-grid">
        <aside className="panel-card room-panel">
          <div style={{ width: '100%' }}>
            <div className="room-code-label">KODE ROOM</div>
            <div className="room-code-box" style={{ marginTop: 10 }}>
              {room.code}
            </div>
          </div>

          <div className="qr-frame">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR Code bergabung ke room ${room.code}`} />
            ) : (
              <div
                style={{
                  width: 200,
                  height: 200,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                Membuat QR...
              </div>
            )}
            <span className="qr-caption">Scan pakai HP</span>
          </div>

          <div className="wifi-hint">
            Buka di HP (Wi-Fi sama):
            <strong>{joinUrl}</strong>
          </div>
        </aside>

        <div className="lobby-right-col">
          <section className="panel-card">
            <div className="panel-heading">
              <h2>
                Pemain di Room ({room.players.length}/{MAX_PLAYERS})
              </h2>
              <span className="pill">
                Minimal {MIN_PLAYERS} pemain untuk mulai
              </span>
            </div>

            <div className="players-grid">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className={`player-tile ${p.isHost ? 'is-host' : ''}`}
                >
                  <div
                    className="avatar-circle"
                    style={{ background: p.color }}
                  >
                    {p.avatar}
                  </div>
                  <div className="player-tile-name">{p.name}</div>
                  <div className="player-tile-meta">
                    {p.isHost ? `★ HOST • ${p.score} pts` : `Siap • ${p.score} pts`}
                  </div>
                </div>
              ))}

              {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                <div key={`empty-${idx}`} className="player-tile empty-slot">
                  Menunggu pemain...
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card" style={{ flex: 1 }}>
            <div className="panel-heading">
              <h2>Katalog Game (Dipilih dari HP Host)</h2>
            </div>

            <div className="catalog-grid">
              {GAME_CATALOG.map((game) => {
                const isSelected = room.selectedGame === game.id;
                const tag = GAME_TAG_META[game.id];
                return (
                  <div
                    key={game.id}
                    className={`catalog-card ${isSelected ? 'selected' : ''}`}
                  >
                    <span
                      className="catalog-badge"
                      style={
                        isSelected
                          ? { background: 'var(--cyan)', color: '#061021' }
                          : { background: tag.bg, color: tag.color }
                      }
                    >
                      {isSelected ? 'DIPILIH HOST' : tag.label}
                    </span>
                    <h3>
                      {game.icon} {game.title}
                    </h3>
                    <p>{game.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="lobby-status-bar">
              {room.players.length < MIN_PLAYERS
                ? `Scan QR atau masukkan kode ${room.code} di HP! Butuh minimal ${MIN_PLAYERS} pemain untuk mulai.`
                : `Menunggu ${host?.name ?? 'Host'} (Host) menekan "Mulai Game!" di HP...`}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
