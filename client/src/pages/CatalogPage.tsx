import { useState } from 'react';
import { GAME_CATALOG, UPCOMING_GAMES } from '../../../shared/constants';
import type { GameId } from '../../../shared/types';
import { BrandLogo } from '../components/BrandLogo';
import { GameCardThumbnail, GamePreviewShowcase } from '../components/GamePreviewShowcase';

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

  const showTebakGambar = activeCategory === 'Semua Game' || activeCategory === 'Party 2-8P';

  return (
    <div className="catalog-page">
      <header className="catalog-topbar">
        <BrandLogo size="md" suffix="Library" onClick={() => onNavigate('/')} />

        <nav className="catalog-filters" aria-label="Filter kategori game">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
              aria-pressed={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="btn btn-emerald"
          onClick={() => onNavigate('/screen')}
        >
          Buka Room Layar Utama
        </button>
      </header>

      <main className="catalog-main">
        {/* Featured Hero Banner */}
        <section className="featured-hero" aria-label="Game unggulan">
          <div className="featured-hero-info">
            <div className="featured-hero-badge">
              GAME UNGGULAN • 2–8 PEMAIN • {selectedGame.category?.toUpperCase() ?? 'PARTY'}
            </div>
            <h1>{selectedGame.title}</h1>
            <p className="featured-hero-desc">{selectedGame.description}</p>
            <div className="featured-hero-actions">
              <button
                type="button"
                className="btn btn-emerald"
                onClick={() => onNavigate(`/screen?game=${selectedGame.id}`)}
              >
                Mainkan Sekarang
              </button>
              <button
                type="button"
                className="btn btn-indigo"
                aria-expanded={showControlsHint}
                onClick={() => setShowControlsHint(!showControlsHint)}
              >
                {showControlsHint ? 'Sembunyikan Cara Main' : 'Lihat Cara Main'}
              </button>
            </div>
            {showControlsHint && (
              <div className="controls-hint-box">
                <strong>Kontrol HP:</strong> {selectedGame.controlsHint}
              </div>
            )}
          </div>

          <div className="featured-hero-visual">
            <GamePreviewShowcase gameId={selectedGame.id} variant="hero" />
          </div>
        </section>

        {/* Shelf 1: Populer & Siap Dimainkan */}
        <section className="shelf-row">
          <div className="shelf-header">
            <h2>Populer &amp; Siap Dimainkan</h2>
            <p className="shelf-hint">
              Pilih game pakai Remote 4 Arah di Layar Utama, lalu tekan OK untuk mulai.
            </p>
          </div>

          <div className="shelf-grid">
            {filteredCatalog.map((game) => {
              const isSelected = selectedGameId === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  className={`shelf-card ${isSelected ? 'selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedGameId(game.id)}
                >
                  <div className="shelf-card-cover">
                    <span className="pill pill-sky" style={{ position: 'absolute', top: 10, left: 10, zIndex: 2, background: 'rgba(6, 20, 42, 0.85)' }}>2–8 PEMAIN</span>
                    <GameCardThumbnail id={game.id} />
                  </div>
                  <div className="shelf-card-footer">
                    <div className="shelf-card-title">{game.title}</div>
                    <div className="shelf-card-sub">{game.tagline}</div>
                  </div>
                </button>
              );
            })}

            {showTebakGambar && (
              <div className="shelf-card dimmed" aria-disabled="true">
                <div className="shelf-card-cover">
                  <span className="upcoming-tag" style={{ position: 'absolute', top: 10, left: 10, zIndex: 2 }}>SEGERA HADIR</span>
                  <GameCardThumbnail id="upcoming" />
                </div>
                <div className="shelf-card-footer">
                  <div className="shelf-card-title">Tebak Gambar</div>
                  <div className="shelf-card-sub">Tebak gambar seru (segera hadir)</div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Shelf 2: Koleksi Party & Segera Hadir */}
        <section className="shelf-row">
          <div className="shelf-header">
            <h2>Koleksi Party &amp; Segera Hadir</h2>
            <p className="shelf-hint">Daftar game yang sedang dalam tahap pengembangan.</p>
          </div>

          <div className="shelf-grid">
            {UPCOMING_GAMES.slice(1).map((item) => (
              <div key={item.id} className="shelf-card dimmed" aria-disabled="true">
                <div className="shelf-card-cover">
                    <span className="upcoming-tag" style={{ position: 'absolute', top: 10, left: 10, zIndex: 2 }}>SEGERA HADIR</span>
                    <GameCardThumbnail id={item.id} />
                </div>
                <div className="shelf-card-footer">
                    <div className="shelf-card-title">{item.title}</div>
                    <div className="shelf-card-sub">{item.playersLabel} • {item.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
