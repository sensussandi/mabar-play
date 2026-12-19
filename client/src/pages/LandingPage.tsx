import { useEffect, useState } from 'react';
import { GAME_CATALOG } from '../../../shared/constants';
import type { GameId } from '../../../shared/types';
import { BrandLogo } from '../components/BrandLogo';
import { GameCardThumbnail } from '../components/GamePreviewShowcase';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const PREVIEW_GAMES: readonly { id: GameId; label: string; short: string }[] = [
  { id: 'sumo', label: 'Sumo Arena', short: 'Sumo Arena' },
  { id: 'quiz', label: 'Kuis Kilat', short: 'Kuis Kilat' },
  { id: 'tap-race', label: 'Adu Cepat', short: 'Adu Cepat' },
];

const TEASER_GAMES: readonly { label: string; short: string }[] = [
  { label: 'Tebak Gambar', short: 'Tebak Gambar' },
  { label: 'Bom Waktu', short: 'Bom Waktu' },
  { label: 'Lompat Awan', short: 'Lompat Awan' },
];

function DpadArrowIcon({ dir }: { dir: 'up' | 'down' | 'left' | 'right' }) {
  const rotation =
    dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)`, display: 'block' }}
    >
      <path d="M8 3.2L13.4 11.6H2.6L8 3.2Z" fill="currentColor" />
    </svg>
  );
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [showHelp, setShowHelp] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);

  useEffect(() => {
    if (!showHelp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHelp(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHelp]);

  const activePreview = PREVIEW_GAMES[previewIdx];

  const stepPreview = (delta: number) => {
    setPreviewIdx((prev) => (prev + delta + PREVIEW_GAMES.length) % PREVIEW_GAMES.length);
  };

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <BrandLogo size="md" onClick={() => onNavigate('/')} />

        <nav className="landing-nav-links" aria-label="Navigasi utama">
          <a href="#cara-main">Cara Main</a>
          <a
            href="/catalog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/catalog');
            }}
          >
            Library Game
          </a>
          <button
            type="button"
            className="nav-text-btn"
            onClick={() => setShowHelp(true)}
          >
            Bantuan
          </button>
        </nav>

        <div className="landing-nav-actions">
          <button type="button" className="btn btn-indigo" onClick={() => onNavigate('/play')}>
            Gabung Room (HP)
          </button>
          <button type="button" className="btn btn-emerald" onClick={() => onNavigate('/screen')}>
            Mulai Main
          </button>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <h1 className="landing-title">
            Main Bareng di Browser.
            <br />
            HP Kamu Jadi Stiknya.
          </h1>
          <p className="landing-subtitle">
            Ubah laptop atau TV jadi konsol mabar untuk 2 sampai 8 teman. Scan QR, pilih game pakai
            remote HP, lalu langsung main tanpa install aplikasi.
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-emerald hero-primary-cta"
              onClick={() => onNavigate('/screen')}
            >
              Mulai Main Sekarang
            </button>
            <span className="hero-code-pill">
              <span className="hero-code-label">Punya kode room?</span>
              <button
                type="button"
                className="btn btn-indigo hero-code-btn"
                onClick={() => onNavigate('/play')}
              >
                Masuk HP
              </button>
            </span>
          </div>
        </section>

        <div className="tv-stage-wrap">
          <div className="tv-frame">
            <div className="tv-frame-bar">
              <span className="tv-frame-title">LAYAR UTAMA • MABARPLAY</span>
              <span className="tv-room-chip">ROOM: KR7X</span>
            </div>
            <div className="tv-grid-2x3">
              {PREVIEW_GAMES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`tv-tile ${idx === previewIdx ? 'is-highlighted' : ''}`}
                  onClick={() => setPreviewIdx(idx)}
                >
                  {item.short}
                </button>
              ))}
              {TEASER_GAMES.map((item) => (
                <div key={item.short} className="tv-tile teaser" aria-hidden="true">
                  {item.short}
                </div>
              ))}
            </div>
            <p className="tv-status">
              Disorot: <strong>{activePreview.label}</strong> (tekan OK untuk buka room)
            </p>
          </div>
          <div className="tv-remote-float">
            <div className="tv-remote-label">REMOTE 4 ARAH • HP</div>
            <div className="dpad-grid-mini" role="group" aria-label="Remote 4 arah">
              <button type="button" className="dpad-arrow" data-dir="up" aria-label="Geser atas" onClick={() => stepPreview(-1)}>
                <DpadArrowIcon dir="up" />
              </button>
              <button type="button" className="dpad-arrow" data-dir="left" aria-label="Geser kiri" onClick={() => stepPreview(-1)}>
                <DpadArrowIcon dir="left" />
              </button>
              <button type="button" className="dpad-ok-emerald" aria-label={`Buka room ${activePreview.label}`} onClick={() => onNavigate(`/screen?game=${activePreview.id}`)}>
                OK
              </button>
              <button type="button" className="dpad-arrow" data-dir="right" aria-label="Geser kanan" onClick={() => stepPreview(1)}>
                <DpadArrowIcon dir="right" />
              </button>
              <button type="button" className="dpad-arrow" data-dir="down" aria-label="Geser bawah" onClick={() => stepPreview(1)}>
                <DpadArrowIcon dir="down" />
              </button>
            </div>
          </div>
        </div>

        <section className="cara-main-section" id="cara-main">
          <div className="section-header-stack">
            <h2 className="section-heading">Cara Main dalam 3 Langkah</h2>
            <p className="section-subcopy">
              Satu layar utama di laptop atau TV, semua teman kendalikan langsung dari browser HP.
            </p>
          </div>
          <ol className="cara-main-grid">
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">01</span>
              <h3>Buka di Laptop atau TV</h3>
              <p>Klik Mulai Main untuk membuka layar utama dan menampilkan kode room 4 huruf serta QR.</p>
            </li>
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">02</span>
              <h3>Scan QR dari HP Teman</h3>
              <p>Begitu masuk lewat QR atau kode room, HP otomatis berubah menjadi remote 4 arah.</p>
            </li>
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">03</span>
              <h3>Pilih Game dan Tekan OK</h3>
              <p>Host memilih game dari remote lalu menekan OK, dan semua HP langsung jadi stik controller.</p>
            </li>
          </ol>
        </section>

        <section className="library-section">
          <div className="library-header-row">
            <div className="section-header-stack">
              <h2 className="section-heading">Game Siap Main</h2>
              <p className="section-subcopy">
                Langsung dimainkan gratis untuk 2 sampai 8 orang di Wi-Fi yang sama.
              </p>
            </div>
            <a
              href="/catalog"
              className="btn btn-ghost"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/catalog');
              }}
            >
              Lihat Semua Library
            </a>
          </div>
          <div className="library-cards">
            {GAME_CATALOG.map((game) => (
              <button
                key={game.id}
                type="button"
                className="library-card"
                onClick={() => onNavigate(`/screen?game=${game.id}`)}
              >
                <div className="library-card-thumb">
                  <GameCardThumbnail id={game.id} />
                </div>
                <span className="library-card-cat">{game.category ?? 'Party'} • 2–8 Pemain</span>
                <span className="library-card-title">{game.title}</span>
                <span className="library-card-sub">{game.tagline}</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      {showHelp && (
        <div
          className="help-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
          onClick={() => setShowHelp(false)}
        >
          <div className="help-modal" onClick={(e) => e.stopPropagation()}>
            <h2 id="help-modal-title">Bantuan MabarPlay</h2>
            <ul>
              <li>Pastikan semua HP dan laptop berada di jaringan Wi-Fi yang sama agar koneksi tetap cepat.</li>
              <li>Scan QR code dari Layar Utama menggunakan kamera bawaan HP untuk langsung membuka halaman gabung.</li>
              <li>Pemain pertama otomatis menjadi Host dan mengendalikan pilihan game memakai Remote 4 Arah dan tombol OK.</li>
              <li>Untuk mencoba sendiri di satu laptop, gunakan tombol Buka Controller (Tab Baru) di Layar Utama.</li>
            </ul>
            <button
              type="button"
              className="btn btn-indigo"
              style={{ marginTop: 20, width: '100%' }}
              onClick={() => setShowHelp(false)}
            >
              Tutup Bantuan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
