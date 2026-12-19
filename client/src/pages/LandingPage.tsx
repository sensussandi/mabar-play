import { useEffect, useState } from 'react';
import { GAME_CATALOG } from '../../../shared/constants';
import type { GameId } from '../../../shared/types';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const PREVIEW_GAMES: readonly { id: GameId; label: string; short: string }[] = [
  { id: 'sumo', label: 'Sumo Arena', short: 'Sumo Arena' },
  { id: 'quiz', label: 'Kuis Kilat', short: 'Kuis Kilat' },
  { id: 'tap-race', label: 'Adu Cepat', short: 'Adu Cepat' },
];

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
        <button type="button" className="brand-row" onClick={() => onNavigate('/')}>
          <span className="brand-badge" aria-hidden="true">M</span>
          <span>MabarPlay</span>
        </button>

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
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('/play')}>
            Gabung Room (HP)
          </button>
          <button type="button" className="btn btn-indigo" onClick={() => onNavigate('/screen')}>
            Buka Layar Utama
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <h1 className="landing-title">Main Game Bareng di Browser. HP Kamu Jadi Stiknya.</h1>
          <p className="landing-subtitle">
            Ubah laptop atau TV menjadi konsol mabar untuk 2 sampai 8 teman. Scan QR, pilih game
            pakai remote HP, lalu langsung main tanpa install aplikasi.
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-emerald hero-primary-cta"
              onClick={() => onNavigate('/screen')}
            >
              Mulai Main Sekarang
            </button>
            <button
              type="button"
              className="btn btn-indigo hero-primary-cta"
              onClick={() => onNavigate('/play')}
            >
              Masuk Pakai Kode Room →
            </button>
          </div>
          <p className="hero-sub-hint">
            Gratis di browser, cukup satu laptop atau TV dan HP teman di Wi-Fi yang sama.
          </p>
        </section>

        {/* Interactive TV + 4-Way Remote Preview */}
        <section className="tv-preview-section" aria-label="Simulasi interaksi Layar Utama dan Remote HP">
          <div className="tv-preview">
            <div className="tv-preview-main">
              <div className="tv-preview-head">
                <span>MABARPLAY • LAYAR UTAMA</span>
                <span className="tv-preview-hint">Coba klik remote di samping</span>
              </div>
              <div className="tv-shelf">
                {PREVIEW_GAMES.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`tv-shelf-tile ${idx === previewIdx ? 'is-highlighted' : ''}`}
                    onClick={() => setPreviewIdx(idx)}
                  >
                    {item.short}
                  </button>
                ))}
              </div>
              <div className="tv-preview-status">
                Disorot: <strong>{activePreview.label}</strong> (tekan OK untuk langsung buka room)
              </div>
            </div>

            <div className="phone-remote">
              <div className="phone-remote-label">REMOTE 4 ARAH • HP</div>
              <div className="dpad-grid dpad-grid-mini">
                <button
                  type="button"
                  className="btn btn-indigo dpad-btn dpad-up"
                  aria-label="Geser pilihan ke sebelumnya"
                  onClick={() => stepPreview(-1)}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="btn btn-indigo dpad-btn dpad-left"
                  aria-label="Geser pilihan ke kiri"
                  onClick={() => stepPreview(-1)}
                >
                  ◄
                </button>
                <button
                  type="button"
                  className="btn btn-sky dpad-btn dpad-ok"
                  aria-label={`Buka room ${activePreview.label}`}
                  onClick={() => onNavigate(`/screen?game=${activePreview.id}`)}
                >
                  OK
                </button>
                <button
                  type="button"
                  className="btn btn-indigo dpad-btn dpad-right"
                  aria-label="Geser pilihan ke kanan"
                  onClick={() => stepPreview(1)}
                >
                  ►
                </button>
                <button
                  type="button"
                  className="btn btn-indigo dpad-btn dpad-down"
                  aria-label="Geser pilihan ke berikutnya"
                  onClick={() => stepPreview(1)}
                >
                  ▼
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="cara-main-section" id="cara-main">
          <div className="cara-main-intro">
            <h2 className="section-heading">Alur Mabar dari Ruang Tamu</h2>
            <p className="section-subcopy">
              Satu layar utama di laptop atau TV, semua teman kendalikan dari browser HP masing-masing.
            </p>
          </div>
          <ol className="cara-main-grid">
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">01</span>
              <h3>Buka di Laptop atau TV</h3>
              <p>Klik Mulai Main untuk membuka layar utama dan mendapatkan kode room 4 huruf beserta QR.</p>
            </li>
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">02</span>
              <h3>Scan QR di HP Teman</h3>
              <p>Setelah scan QR atau mengetik kode room, HP langsung berubah menjadi remote 4 arah.</p>
            </li>
            <li className="cara-card">
              <span className="cara-badge" aria-hidden="true">03</span>
              <h3>Pilih Game dan Tekan OK</h3>
              <p>Host menggeser pilihan game di layar utama, menekan OK, lalu semua HP otomatis jadi stik controller.</p>
            </li>
          </ol>
        </section>

        <section className="library-section">
          <div className="library-header-row">
            <h2 className="section-heading" style={{ margin: 0 }}>Game Siap Main di Library</h2>
            <a
              href="/catalog"
              className="btn btn-ghost"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/catalog');
              }}
            >
              Lihat Semua Library →
            </a>
          </div>
          <div className="library-cards">
            {GAME_CATALOG.map((game, idx) => (
              <button
                key={game.id}
                type="button"
                className={`library-card ${idx === 0 ? 'library-card-featured' : ''}`}
                onClick={() => onNavigate(`/screen?game=${game.id}`)}
              >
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
