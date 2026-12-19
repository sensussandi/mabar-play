import { useState, type FormEvent } from 'react';
import { ROOM_CODE_LENGTH } from '../../../shared/constants';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [roomCode, setRoomCode] = useState('');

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
        <button
          type="button"
          className="brand-row"
          onClick={() => onNavigate('/')}
        >
          <span className="brand-badge">M</span>
          <span>MabarPlay</span>
        </button>
        <div className="pill pill-cyan">Layar Utama + HP Controller • 2–8 Pemain</div>
      </header>

      <section className="landing-hero">
        <div className="landing-kicker">PARTY GAME KONSOL DI BROWSER</div>
        <h1 className="landing-title">Ubah Laptop &amp; HP Jadi Konsol Mabar!</h1>
        <p className="landing-subtitle">
          Tampilkan game di laptop atau TV, lalu teman-teman cukup scan QR di HP
          untuk jadi stik controller. Tanpa install aplikasi!
        </p>
      </section>

      <main className="mode-grid">
        <article className="mode-card card-screen">
          <div>
            <span className="mode-tag cyan">UNTUK LAPTOP / TV</span>
            <h2>Layar Utama</h2>
            <p>
              Buka room baru dengan kode 4 huruf &amp; QR Code besar. Tampilkan
              arena game, skor, dan efek suara untuk semua pemain.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-cyan"
            onClick={() => onNavigate('/screen')}
          >
            Buat Room Baru →
          </button>
        </article>

        <article className="mode-card card-controller">
          <div>
            <span className="mode-tag magenta">UNTUK HP PEMAIN</span>
            <h2>Controller HP</h2>
            <p>
              Masukkan kode room dari layar utama untuk langsung bergabung sebagai
              gamepad sentuh.
            </p>
          </div>
          <form className="quick-join-row" onSubmit={handleJoinSubmit}>
            <input
              type="text"
              className="code-input"
              placeholder="KR7X"
              maxLength={ROOM_CODE_LENGTH}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              aria-label="Kode Room"
            />
            <button type="submit" className="btn btn-magenta">
              Gabung Room
            </button>
          </form>
        </article>
      </main>

      <section className="game-strip" aria-label="Daftar game bawaan">
        <div className="game-strip-card">
          <h3 style={{ color: 'var(--cyan)' }}>🥊 Sumo Arena</h3>
          <p>Dorong lawan keluar ring yang makin mengecil pakai joystick HP</p>
        </div>
        <div className="game-strip-card">
          <h3 style={{ color: 'var(--amber)' }}>⚡ Kuis Kilat</h3>
          <p>Trivia cepat 4 warna, makin cepat menjawab makin tinggi skor</p>
        </div>
        <div className="game-strip-card">
          <h3 style={{ color: 'var(--emerald)' }}>🏎️ Adu Cepat</h3>
          <p>Balapan tap jari super cepat + tombol Boost di momen krusial</p>
        </div>
      </section>
    </div>
  );
}
