import { useState, type FormEvent } from 'react';
import { ROOM_CODE_LENGTH } from '../../../shared/constants';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [roomCode, setRoomCode] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned) {
      onNavigate(`/play?room=${encodeURIComponent(cleaned)}`);
    } else {
      onNavigate('/play');
    }
  };

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <button type="button" className="brand-row" onClick={() => onNavigate('/')}>
          <span className="brand-badge">M</span>
          <span>MabarPlay</span>
        </button>
        <div className="landing-nav-links">
          <a href="#cara-main">Cara Main</a>
          <a onClick={() => onNavigate('/catalog')}>Library Game</a>
          <a onClick={() => setShowHelp(true)}>Bantuan</a>
        </div>
        <div className="landing-nav-actions">
          <button type="button" className="btn btn-indigo" onClick={() => onNavigate('/play')}>
            Gabung Room (HP)
          </button>
          <button type="button" className="btn btn-emerald" onClick={() => onNavigate('/screen')}>
            Mulai Main
          </button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-kicker">MAIN GAME BARENG DI BROWSER</div>
        <h1 className="landing-title">Main Game Bareng di Browser. HP Kamu Jadi Stiknya.</h1>
        <p className="landing-subtitle">
          Ubah laptop atau TV menjadi konsol mabar untuk 2–8 teman. Cukup scan QR, pilih game pakai remote HP, lalu langsung main.
        </p>
        <div className="hero-cta-row">
          <button type="button" className="btn btn-emerald" onClick={() => onNavigate('/screen')} style={{ fontSize: '1.1rem', padding: '16px 32px' }}>
            ▶ Mulai Main Sekarang
          </button>
          <div className="hero-pill-row">
            Punya kode room?
            <button type="button" className="btn btn-sky" onClick={() => onNavigate('/play')} style={{ padding: '8px 16px' }}>
              Masuk HP →
            </button>
          </div>
        </div>
      </section>

      {/* TV Preview Mockup */}
      <div className="tv-preview">
        <div className="tv-preview-head">MABARPLAY • LAYAR UTAMA (ROOM: KR7X)</div>
        <div className="tv-shelf">
          <div className="tv-shelf-tile is-highlighted">🥊 Sumo</div>
          <div className="tv-shelf-tile">⚡ Kuis</div>
          <div className="tv-shelf-tile">🏎️ Adu</div>
          <div className="tv-shelf-tile">...</div>
          <div className="tv-shelf-tile">...</div>
          <div className="tv-shelf-tile">...</div>
        </div>
        <div className="phone-remote">
          <div className="phone-remote-label">REMOTE 4 ARAH • HP</div>
          <div className="dpad-grid">
            <button className="btn btn-indigo dpad-btn dpad-up">▲</button>
            <button className="btn btn-indigo dpad-btn dpad-left">◀</button>
            <button className="btn btn-sky dpad-btn dpad-ok">OK</button>
            <button className="btn btn-indigo dpad-btn dpad-right">▶</button>
            <button className="btn btn-indigo dpad-btn">▼</button>
          </div>
        </div>
      </div>

      <section className="cara-main-section" id="cara-main">
        <h2 className="section-heading">Cara Main dalam 3 Langkah Mudah</h2>
        <div className="cara-main-grid">
          <div className="cara-card">
            <span className="cara-badge">1</span>
            <h3>Buka di Laptop / TV</h3>
            <p>Klik Mulai Main untuk membuka layar utama dan mendapatkan kode room & QR.</p>
          </div>
          <div className="cara-card">
            <span className="cara-badge">2</span>
            <h3>Scan QR di HP Teman</h3>
            <p>Setelah memasukkan kode atau scan QR, HP langsung berubah jadi remote 4 arah.</p>
          </div>
          <div className="cara-card">
            <span className="cara-badge">3</span>
            <h3>Pilih Game & Tekan OK</h3>
            <p>Arahkan library game di layar utama, tekan OK, dan HP berubah jadi stik controller.</p>
          </div>
        </div>
      </section>

      <section className="library-section">
        <div className="library-header-row">
          <h2 className="section-heading" style={{ margin: 0 }}>Game Siap Main di Library</h2>
          <button className="btn btn-ghost" onClick={() => onNavigate('/catalog')}>
            Lihat Semua Library →
          </button>
        </div>
        <div className="library-cards">
          <button className="library-card" onClick={() => onNavigate('/screen?game=sumo')}>
            <span className="library-card-title">🥊 Sumo Arena</span>
            <span className="library-card-sub">Dorong lawan keluar ring!</span>
          </button>
          <button className="library-card" onClick={() => onNavigate('/screen?game=quiz')}>
            <span className="library-card-title">⚡ Kuis Kilat</span>
            <span className="library-card-sub">Trivia cepat 4 warna</span>
          </button>
          <button className="library-card" onClick={() => onNavigate('/screen?game=tap-race')}>
            <span className="library-card-title">🏎️ Adu Cepat</span>
            <span className="library-card-sub">Tap jari super cepat</span>
          </button>
        </div>
      </section>

      {showHelp && (
        <div className="help-modal-overlay" onClick={() => setShowHelp(false)}>
          <div className="help-modal">
            <h2>Bantuan MabarPlay</h2>
            <ul>
              <li><strong>Wi-Fi LAN:</strong> Pastikan semua HP dan Laptop berada di jaringan Wi-Fi yang sama untuk latensi terbaik.</li>
              <li><strong>QR Scan:</strong> Gunakan kamera bawaan HP untuk scan QR dari layar utama.</li>
              <li><strong>Remote Host:</strong> Host bisa mengontrol pilihan game menggunakan tombol remote di layar utama (keyboard) atau HP-nya.</li>
              <li><strong>Tab Browser:</strong> Jika ingin tes sendiri, buka `/play` di tab baru (HP mode) dan `/screen` di tab lain (TV mode).</li>
            </ul>
            <button className="btn btn-indigo" style={{ marginTop: 20, width: '100%' }} onClick={() => setShowHelp(false)}>OK, Mengerti</button>
          </div>
        </div>
      )}
    </div>
  );
}
