import { useState } from 'react';
import { GAME_CATALOG, UPCOMING_GAMES } from '../../../shared/constants';
import type { GameId } from '../../../shared/types';

interface CatalogPageProps {
  onNavigate: (path: string) => void;
}

const CATEGORIES = ['Semua Game', 'Party 2-8P', 'Aksi & Arena', 'Kuis & Trivia'] as const;

export function CatalogPage({ onNavigate }: CatalogPageProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Semua Game');
  const [selectedGameId, setSelectedGameId] = useState<GameId>('sumo');
  const [showControlsHint, setShowControlsHint] = useState<boolean>(false);

  const selectedGame = GAME_CATALOG.find((g) => g.id === selectedGameId) ?? GAME_CATALOG[0];

  const filteredCatalog = GAME_CATALOG.filter((game) => {
    if (activeCategory === 'Semua Game') return true;
    if (activeCategory === 'Party 2-8P') return game.category === 'Party' || game.minPlayers <= 8;
    if (activeCategory === 'Aksi & Arena') return game.category === 'Aksi & Arena';
    if (activeCategory === 'Kuis & Trivia') return game.category === 'Kuis & Trivia';
    return true;
  });

  return (
    <div className="catalog-page">
      <header className="catalog-topbar">
        <button
          type="button"
          className="brand-row"
          onClick={() => onNavigate('/')}
        >
          <span className="brand-badge">M</span>
          <span>MabarPlay Library</span>
        </button>

        <div className="catalog-filters">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-emerald"
          onClick={() => onNavigate('/screen')}
        >
          ▶ Buka Room Layar Utama
        </button>
      </header>

      {/* Featured Hero Banner */}
      <section className="featured-hero">
        <div className="featured-hero-info">
          <div className="featured-hero-badge">
            GAME UNGGULAN • 2–8 PEMAIN • {selectedGame.category?.toUpperCase() ?? 'PVP ARENA'}
          </div>
          <h2>
            {selectedGame.icon} {selectedGame.title}
          </h2>
          <p className="featured-hero-desc">{selectedGame.description}</p>
          <div className="featured-hero-actions">
            <button
              type="button"
              className="btn btn-emerald"
              onClick={() => onNavigate(`/screen?game=${selectedGame.id}`)}
            >
              ▶ Mainkan Sekarang
            </button>
            <button
              type="button"
              className="btn btn-indigo"
              onClick={() => setShowControlsHint(!showControlsHint)}
            >
              {showControlsHint ? 'Sembunyikan Cara Main' : 'Lihat Cara Main'}
            </button>
          </div>
          {showControlsHint && (
            <div
              style={{
                background: 'var(--surface-deep)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 14px',
                fontSize: '0.86rem',
                color: 'var(--accent-sky)',
                marginTop: 6,
              }}
            >
              💡 <strong>Kontrol HP:</strong> {selectedGame.controlsHint}
            </div>
          )}
        </div>

        <div className="featured-hero-visual">
          <div
            className="orbital-preview"
            style={{
              width: 180,
              height: 180,
              borderRadius: '50%',
              background: `radial-gradient(circle at 50% 50%, ${selectedGame.accentColor}33 0%, var(--surface-deep) 70%)`,
              border: `3px solid ${selectedGame.accentColor}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '4.5rem',
              boxShadow: `0 0 40px ${selectedGame.accentColor}44`,
            }}
          >
            {selectedGame.icon}
          </div>
        </div>
      </section>

      {/* Shelf 1: Populer & Siap Dimainkan */}
      <section className="shelf-row">
        <div className="shelf-header">
          <h2>Populer &amp; Siap Dimainkan</h2>
          <span className="shelf-hint">
            Gunakan Remote 4 Arah (▲▼◄►) untuk geser rak, lalu tekan OK
          </span>
        </div>

        <div className="shelf-grid">
          {filteredCatalog.map((game) => {
            const isSelected = selectedGameId === game.id;
            return (
              <button
                key={game.id}
                type="button"
                className={`shelf-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedGameId(game.id)}
              >
                <div className="pill pill-sky" style={{ fontSize: '0.68rem', padding: '3px 8px', alignSelf: 'flex-start' }}>
                  2–8 PEMAIN
                </div>
                <div className="shelf-card-art">
                  <span style={{ fontSize: '2.8rem' }}>{game.icon}</span>
                </div>
                <div className="shelf-card-title">{game.title}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {game.tagline}
                </div>
              </button>
            );
          })}

          {/* Tebak Gambar upcoming placeholder inside shelf 1 */}
          {(activeCategory === 'Semua Game' || activeCategory === 'Party 2-8P') && (
            <div className="shelf-card dimmed">
              <span className="upcoming-tag">SEGERA HADIR</span>
              <div className="shelf-card-art">
                <span style={{ fontSize: '2.8rem' }}>🎨</span>
              </div>
              <div className="shelf-card-title">Tebak Gambar</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Tebak gambar seru
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Shelf 2: Koleksi Party & Segera Hadir */}
      <section className="shelf-row" style={{ marginTop: 10 }}>
        <div className="shelf-header">
          <h2>Koleksi Party &amp; Segera Hadir</h2>
          <span className="shelf-hint">Update ekspansi game mingguan</span>
        </div>

        <div className="shelf-grid">
          {UPCOMING_GAMES.slice(1).map((item) => (
            <div key={item.id} className="shelf-card dimmed">
              <span className="upcoming-tag">SEGERA HADIR</span>
              <div className="shelf-card-art">
                <span style={{ fontSize: '2.8rem' }}>⏳</span>
              </div>
              <div className="shelf-card-title">{item.title}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {item.subtitle}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
