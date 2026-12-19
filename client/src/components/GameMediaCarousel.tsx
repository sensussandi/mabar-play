import { useState, useEffect } from 'react';
import type { GameId } from '../../../shared/types';
import { GamePreviewShowcase, GameCardThumbnail } from './GamePreviewShowcase';

interface MediaSlide {
  isLive?: boolean;
  imageUrl?: string;
  renderSvg?: () => React.ReactNode;
  alt: string;
}

export function GameMediaCarousel({ gameId }: { gameId: GameId }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [gameId]);

  const slides: MediaSlide[] = (() => {
    if (gameId === 'sumo') {
      return [
        { isLive: true, alt: 'Live 3D Sumo Arena' },
        { imageUrl: '/previews/sumo-2-clash.jpg', alt: 'Adu dorong Sumo Arena 3D' },
        { imageUrl: '/previews/sumo-3-countdown.jpg', alt: 'Persiapan ronde Sumo Arena 3D' },
        { imageUrl: '/previews/sumo-4-podium.jpg', alt: 'Podium juara Sumo Arena 3D' },
      ];
    }
    if (gameId === 'quiz') {
      return [
        { isLive: true, alt: 'Live Kuis Kilat' },
        {
          renderSvg: () => (
            <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
              <rect width="640" height="360" fill="#0B1933" />
              <rect x="40" y="30" width="560" height="16" rx="8" fill="#152E5E" />
              <rect x="40" y="30" width="380" height="16" rx="8" fill="#38BDF8" />
              <rect x="40" y="65" width="560" height="80" rx="12" fill="#152E5E" stroke="#334155" strokeWidth="1.5" />
              <text x="64" y="112" fill="#F8FAFC" fontSize="22" fontWeight="bold">Alat musik tradisional Jawa Barat dari bambu?</text>
              <rect x="40" y="170" width="270" height="64" rx="10" fill="#1E293B" stroke="#22C55E" strokeWidth="2" />
              <rect x="56" y="186" width="32" height="32" rx="8" fill="#DC2626" />
              <text x="72" y="208" fill="#FFFFFF" fontSize="16" fontWeight="bold" textAnchor="middle">A</text>
              <text x="104" y="208" fill="#F8FAFC" fontSize="18" fontWeight="bold">Angklung (Benar)</text>
              <rect x="330" y="170" width="270" height="64" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              <rect x="346" y="186" width="32" height="32" rx="8" fill="#3B82F6" />
              <text x="362" y="208" fill="#FFFFFF" fontSize="16" fontWeight="bold" textAnchor="middle">B</text>
              <text x="394" y="208" fill="#94A3B8" fontSize="18" fontWeight="bold">Sasando</text>
              <rect x="40" y="248" width="560" height="64" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="1" />
              <rect x="56" y="264" width="32" height="32" rx="8" fill="#F59E0B" />
              <text x="72" y="286" fill="#FFFFFF" fontSize="16" fontWeight="bold" textAnchor="middle">C</text>
              <text x="104" y="286" fill="#94A3B8" fontSize="18" fontWeight="bold">Kolintang</text>
            </svg>
          ),
          alt: 'Pertanyaan Cepat Kuis Kilat',
        },
        {
          renderSvg: () => (
            <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
              <rect width="640" height="360" fill="#0B1933" />
              <rect x="180" y="40" width="280" height="280" rx="20" fill="#0F172A" stroke="#334155" strokeWidth="2" />
              <rect x="210" y="75" width="105" height="90" rx="12" fill="#DC2626" />
              <text x="262" y="130" fill="#FFFFFF" fontSize="32" fontWeight="bold" textAnchor="middle">A</text>
              <rect x="325" y="75" width="105" height="90" rx="12" fill="#2563EB" />
              <text x="377" y="130" fill="#FFFFFF" fontSize="32" fontWeight="bold" textAnchor="middle">B</text>
              <rect x="210" y="175" width="105" height="90" rx="12" fill="#D97706" />
              <text x="262" y="230" fill="#FFFFFF" fontSize="32" fontWeight="bold" textAnchor="middle">C</text>
              <rect x="325" y="175" width="105" height="90" rx="12" fill="#16A34A" />
              <text x="377" y="230" fill="#FFFFFF" fontSize="32" fontWeight="bold" textAnchor="middle">D</text>
              <text x="320" y="295" fill="#94A3B8" fontSize="14" fontWeight="bold" textAnchor="middle">4 Tombol Kendali HP</text>
            </svg>
          ),
          alt: '4 Tombol Warna HP Kuis Kilat',
        },
        {
          renderSvg: () => (
            <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
              <rect width="640" height="360" fill="#0B1933" />
              <rect x="220" y="130" width="200" height="180" rx="8" fill="#1E293B" stroke="#475569" strokeWidth="2" />
              <rect x="120" y="170" width="90" height="140" rx="8" fill="#1E293B" stroke="#475569" strokeWidth="2" />
              <rect x="430" y="195" width="90" height="115" rx="8" fill="#1E293B" stroke="#475569" strokeWidth="2" />
              <text x="320" y="190" fill="#FCD34D" fontSize="42" fontWeight="bold" textAnchor="middle">1</text>
              <text x="165" y="230" fill="#94A3B8" fontSize="32" fontWeight="bold" textAnchor="middle">2</text>
              <text x="475" y="245" fill="#B45309" fontSize="28" fontWeight="bold" textAnchor="middle">3</text>
              <text x="320" y="85" fill="#F8FAFC" fontSize="24" fontWeight="bold" textAnchor="middle">Podium Juara Kuis</text>
              <text x="320" y="115" fill="#38BDF8" fontSize="16" fontWeight="bold" textAnchor="middle">Raka • 1,450 Poin</text>
            </svg>
          ),
          alt: 'Podium Juara Kuis',
        },
      ];
    }
    return [
      { isLive: true, alt: 'Live Adu Cepat' },
      {
        renderSvg: () => (
          <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
            <rect width="640" height="360" fill="#0B1933" />
            <rect x="60" y="50" width="520" height="50" rx="12" fill="#152E5E" stroke="#334155" strokeWidth="1.5" />
            <rect x="74" y="66" width="380" height="18" rx="9" fill="#DC2626" />
            <circle cx="454" cy="75" r="14" fill="#FFFFFF" />
            <rect x="60" y="115" width="520" height="50" rx="12" fill="#152E5E" stroke="#334155" strokeWidth="1.5" />
            <rect x="74" y="131" width="290" height="18" rx="9" fill="#2563EB" />
            <circle cx="364" cy="140" r="14" fill="#FFFFFF" />
            <rect x="60" y="180" width="520" height="50" rx="12" fill="#152E5E" stroke="#334155" strokeWidth="1.5" />
            <rect x="74" y="196" width="460" height="18" rx="9" fill="#16A34A" />
            <circle cx="534" cy="205" r="14" fill="#FFFFFF" />
            <rect x="60" y="245" width="520" height="50" rx="12" fill="#152E5E" stroke="#334155" strokeWidth="1.5" />
            <rect x="74" y="261" width="220" height="18" rx="9" fill="#D97706" />
            <circle cx="294" cy="270" r="14" fill="#FFFFFF" />
            <line x1="560" y1="35" x2="560" y2="325" stroke="#F8FAFC" strokeWidth="6" strokeDasharray="12 12" />
          </svg>
        ),
        alt: 'Lintasan 4 Pemain Adu Cepat',
      },
      {
        renderSvg: () => (
          <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
            <rect width="640" height="360" fill="#0B1933" />
            <circle cx="320" cy="180" r="90" fill="#22C55E" />
            <text x="320" y="195" fill="#FFFFFF" fontSize="42" fontWeight="bold" textAnchor="middle">TAP!</text>
            <rect x="200" y="295" width="240" height="16" rx="8" fill="#152E5E" />
            <rect x="200" y="295" width="170" height="16" rx="8" fill="#38BDF8" />
            <text x="320" y="90" fill="#FCD34D" fontSize="20" fontWeight="bold" textAnchor="middle">BOOST +10% AKTIF</text>
          </svg>
        ),
        alt: 'Tombol Tap & Boost Adu Cepat',
      },
      {
        renderSvg: () => (
          <svg viewBox="0 0 640 360" className="gmc-slide-svg" aria-hidden="true">
            <rect width="640" height="360" fill="#0B1933" />
            <rect x="220" y="110" width="200" height="200" rx="10" fill="#152E5E" stroke="#FCD34D" strokeWidth="3" />
            <text x="320" y="170" fill="#4ADE80" fontSize="28" fontWeight="bold" textAnchor="middle">GARIS FINIS</text>
            <text x="320" y="230" fill="#FCD34D" fontSize="36" fontWeight="bold" textAnchor="middle">JUARA 1</text>
            <text x="320" y="270" fill="#F8FAFC" fontSize="20" fontWeight="bold" textAnchor="middle">Raka • 9.4 dtk</text>
          </svg>
        ),
        alt: 'Garis Finis & Podium Adu Cepat',
      },
    ];
  })();

  const currentSlide = slides[activeIndex] ?? slides[0];

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <div className="gmc-root">
      <div className="gmc-stage">
        {currentSlide.isLive ? (
          <GamePreviewShowcase gameId={gameId} variant="carousel" />
        ) : currentSlide.imageUrl ? (
          <img src={currentSlide.imageUrl} alt={currentSlide.alt} className="gmc-stage-img" />
        ) : currentSlide.renderSvg ? (
          currentSlide.renderSvg()
        ) : null}

        <button
          type="button"
          className="gmc-stage-arrow gmc-stage-arrow--left"
          onClick={prevSlide}
          aria-label="Slide sebelumnya"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          className="gmc-stage-arrow gmc-stage-arrow--right"
          onClick={nextSlide}
          aria-label="Slide berikutnya"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      <div className="gmc-strip">
        <button
          type="button"
          className="gmc-strip-nav"
          onClick={prevSlide}
          aria-label="Thumbnail sebelumnya"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="gmc-thumbs">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                className={`gmc-thumb ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Pilih slide ${idx + 1}: ${slide.alt}`}
              >
                {idx === 0 ? (
                  <div className="gmc-thumb-preview-wrap">
                    {gameId === 'sumo' ? (
                      <img src="/previews/sumo-1-arena.jpg" alt={slide.alt} className="gmc-thumb-img" />
                    ) : (
                      <GameCardThumbnail id={gameId} />
                    )}
                    <div className="gmc-play-icon" aria-hidden="true">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFFFFF">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                ) : slide.imageUrl ? (
                  <img src={slide.imageUrl} alt={slide.alt} className="gmc-thumb-img" />
                ) : slide.renderSvg ? (
                  slide.renderSvg()
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="gmc-strip-nav"
          onClick={nextSlide}
          aria-label="Thumbnail berikutnya"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
