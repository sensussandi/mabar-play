import { useState, useEffect } from 'react';
import type { GameId } from '../../../shared/types';

interface ReviewItem {
  id: string;
  number: string;
  title: string;
  description: string;
  imageUrl?: string;
  svgType?: 'quiz-1' | 'quiz-2' | 'quiz-3' | 'quiz-4' | 'race-1' | 'race-2' | 'race-3' | 'race-4';
}

const REVIEW_DATA: Record<GameId, ReviewItem[]> = {
  sumo: [
    {
      id: 'sumo-1',
      number: '01',
      title: 'Stadion Dohyo 3D',
      description: 'Arena pertempuran melingkar dengan tribun penonton dan garis tawara.',
      imageUrl: '/previews/sumo-1-arena.jpg',
    },
    {
      id: 'sumo-2',
      number: '02',
      title: 'Adu Dorong & Dash',
      description: 'Aksi saling dorong cepat menggunakan tombol dash khusus di HP.',
      imageUrl: '/previews/sumo-2-clash.jpg',
    },
    {
      id: 'sumo-3',
      number: '03',
      title: 'Karakter Sumo 3D',
      description: 'Model pegesum karakter 3D lengkap dengan sabuk mawashi warna-warni.',
      imageUrl: '/previews/sumo-3-wrestler.jpg',
    },
    {
      id: 'sumo-4',
      number: '04',
      title: 'Podium & Klasemen',
      description: 'Upacara penghormatan juara dan rekapitulasi poin akhir pertandingan.',
      imageUrl: '/previews/sumo-4-podium.jpg',
    },
  ],
  quiz: [
    {
      id: 'quiz-1',
      number: '01',
      title: 'Pertanyaan Cepat',
      description: 'Soal trivia kilat dengan timer hitung mundur dan kategori budaya.',
      svgType: 'quiz-1',
    },
    {
      id: 'quiz-2',
      number: '02',
      title: '4 Tombol Warna HP',
      description: 'Kendali layar HP berupa empat pilihan jawaban A, B, C, D warna-warni.',
      svgType: 'quiz-2',
    },
    {
      id: 'quiz-3',
      number: '03',
      title: 'Pembahasan & Poin',
      description: 'Sorotan jawaban benar instan dengan penambahan poin bonus nilai.',
      svgType: 'quiz-3',
    },
    {
      id: 'quiz-4',
      number: '04',
      title: 'Podium Juara Kuis',
      description: 'Papan peringkat akhir menampilkan tiga besar jawara trivia.',
      svgType: 'quiz-4',
    },
  ],
  'tap-race': [
    {
      id: 'race-1',
      number: '01',
      title: 'Lintasan 4 Pemain',
      description: 'Empat jalur sprint horizontal real-time untuk semua peserta room.',
      svgType: 'race-1',
    },
    {
      id: 'race-2',
      number: '02',
      title: 'Tap Cepat di HP',
      description: 'Tombol tap masif di controller HP untuk memacu kecepatan lari.',
      svgType: 'race-2',
    },
    {
      id: 'race-3',
      number: '03',
      title: 'Aktifkan Boost +10%',
      description: 'Fitur dorongan tenaga kilat untuk mendahului lawan di trek.',
      svgType: 'race-3',
    },
    {
      id: 'race-4',
      number: '04',
      title: 'Foto Finis & Podium',
      description: 'Garis finis kotak-kotak dan pengalungan pita juara pertama.',
      svgType: 'race-4',
    },
  ],
};

function ReviewItemVisual({ item }: { item: ReviewItem }) {
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        className="review-box-img"
        loading="lazy"
      />
    );
  }

  return (
    <svg className="review-box-svg" viewBox="0 0 320 180" aria-hidden="true">
      {item.svgType === 'quiz-1' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="20" y="18" width="280" height="10" rx="5" fill="#152E5E" />
          <rect x="20" y="18" width="190" height="10" rx="5" fill="#38BDF8" />
          <rect x="20" y="38" width="120" height="22" rx="6" fill="#1E3A8A" />
          <text x="30" y="54" fill="#93C5FD" fontSize="10" fontWeight="bold">BUDAYA NUSANTARA</text>
          <rect x="20" y="70" width="280" height="50" rx="8" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <text x="32" y="94" fill="#F8FAFC" fontSize="12" fontWeight="bold">Alat musik tradisional dari bambu?</text>
          <rect x="20" y="132" width="134" height="32" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <rect x="28" y="139" width="18" height="18" rx="4" fill="#EF4444" />
          <text x="54" y="152" fill="#E2E8F0" fontSize="11" fontWeight="bold">Angklung</text>
          <rect x="166" y="132" width="134" height="32" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <rect x="174" y="139" width="18" height="18" rx="4" fill="#3B82F6" />
          <text x="200" y="152" fill="#E2E8F0" fontSize="11" fontWeight="bold">Sasando</text>
        </>
      )}
      {item.svgType === 'quiz-2' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="90" y="14" width="140" height="152" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <rect x="140" y="20" width="40" height="5" rx="2" fill="#475569" />
          <rect x="104" y="44" width="54" height="42" rx="8" fill="#EF4444" />
          <text x="123" y="70" fill="#FFFFFF" fontSize="16" fontWeight="bold">A</text>
          <rect x="162" y="44" width="54" height="42" rx="8" fill="#3B82F6" />
          <text x="181" y="70" fill="#FFFFFF" fontSize="16" fontWeight="bold">B</text>
          <rect x="104" y="92" width="54" height="42" rx="8" fill="#F59E0B" />
          <text x="123" y="118" fill="#FFFFFF" fontSize="16" fontWeight="bold">C</text>
          <rect x="162" y="92" width="54" height="42" rx="8" fill="#22C55E" />
          <text x="181" y="118" fill="#FFFFFF" fontSize="16" fontWeight="bold">D</text>
          <text x="128" y="152" fill="#94A3B8" fontSize="10">Pilih Jawaban HP</text>
        </>
      )}
      {item.svgType === 'quiz-3' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="20" y="20" width="280" height="100" rx="10" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <text x="35" y="48" fill="#38BDF8" fontSize="12" fontWeight="bold">PEMBAHASAN KUIS</text>
          <rect x="35" y="62" width="250" height="34" rx="6" fill="#14532D" stroke="#22C55E" strokeWidth="1.5" />
          <circle cx="52" cy="79" r="8" fill="#22C55E" />
          <text x="70" y="83" fill="#F0FDF4" fontSize="12" fontWeight="bold">A. Angklung (Benar)</text>
          <rect x="195" y="130" width="105" height="32" rx="16" fill="#F59E0B" />
          <text x="212" y="151" fill="#FFFFFF" fontSize="13" fontWeight="bold">+150 POIN</text>
          <text x="35" y="148" fill="#94A3B8" fontSize="11">Bonus Cepat Tepat</text>
        </>
      )}
      {item.svgType === 'quiz-4' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="110" y="70" width="100" height="85" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <rect x="50" y="90" width="54" height="65" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <rect x="216" y="105" width="54" height="50" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <text x="155" y="115" fill="#FCD34D" fontSize="22" fontWeight="bold" textAnchor="middle">1</text>
          <text x="77" y="130" fill="#94A3B8" fontSize="18" fontWeight="bold" textAnchor="middle">2</text>
          <text x="243" y="142" fill="#B45309" fontSize="16" fontWeight="bold" textAnchor="middle">3</text>
          <text x="155" y="52" fill="#F8FAFC" fontSize="13" fontWeight="bold" textAnchor="middle">Raka (Juara 1)</text>
          <text x="77" y="75" fill="#E2E8F0" fontSize="11" textAnchor="middle">Nadia</text>
          <text x="243" y="92" fill="#E2E8F0" fontSize="11" textAnchor="middle">Bima</text>
          <rect x="20" y="155" width="280" height="6" rx="3" fill="#334155" />
        </>
      )}
      {item.svgType === 'race-1' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="20" y="24" width="280" height="26" rx="6" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <rect x="24" y="30" width="190" height="14" rx="4" fill="#EF4444" />
          <rect x="20" y="58" width="280" height="26" rx="6" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <rect x="24" y="64" width="140" height="14" rx="4" fill="#3B82F6" />
          <rect x="20" y="92" width="280" height="26" rx="6" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <rect x="24" y="98" width="220" height="14" rx="4" fill="#22C55E" />
          <rect x="20" y="126" width="280" height="26" rx="6" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <rect x="24" y="132" width="110" height="14" rx="4" fill="#F59E0B" />
          <line x1="285" y1="20" x2="285" y2="160" stroke="#F8FAFC" strokeWidth="4" strokeDasharray="6 6" />
        </>
      )}
      {item.svgType === 'race-2' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="100" y="15" width="120" height="150" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <circle cx="160" cy="90" r="42" fill="#22C55E" />
          <text x="160" y="96" fill="#FFFFFF" fontSize="18" fontWeight="bold" textAnchor="middle">TAP!</text>
          <rect x="115" y="132" width="90" height="8" rx="4" fill="#334155" />
          <rect x="115" y="132" width="65" height="8" rx="4" fill="#38BDF8" />
          <text x="160" y="42" fill="#94A3B8" fontSize="11" textAnchor="middle">142 Ketukan</text>
        </>
      )}
      {item.svgType === 'race-3' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="20" y="40" width="280" height="50" rx="8" fill="#152E5E" stroke="#334155" strokeWidth="1" />
          <path d="M40 65 L 180 65" stroke="#F59E0B" strokeWidth="8" strokeLinecap="round" strokeDasharray="12 6" />
          <circle cx="190" cy="65" r="14" fill="#22C55E" />
          <rect x="90" y="110" width="140" height="36" rx="18" fill="#F59E0B" />
          <text x="160" y="133" fill="#1E1B4B" fontSize="13" fontWeight="bold" textAnchor="middle">BOOST +10% AKTIF</text>
        </>
      )}
      {item.svgType === 'race-4' && (
        <>
          <rect width="320" height="180" fill="#0B1933" />
          <rect x="100" y="15" width="120" height="30" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <text x="160" y="35" fill="#4ADE80" fontSize="14" fontWeight="bold" textAnchor="middle">GARIS FINIS</text>
          <path d="M60 70 L 260 70 L 280 100 L 260 130 L 60 130 L 40 100 Z" fill="#152E5E" stroke="#FCD34D" strokeWidth="2" />
          <text x="160" y="106" fill="#FCD34D" fontSize="18" fontWeight="bold" textAnchor="middle">JUARA 1 RAKA</text>
        </>
      )}
    </svg>
  );
}

interface GameReviewGalleryProps {
  gameId: GameId;
  gameTitle: string;
}

export function GameReviewGallery({ gameId, gameTitle }: GameReviewGalleryProps) {
  const [activeItem, setActiveItem] = useState<ReviewItem | null>(null);
  const items = REVIEW_DATA[gameId] ?? REVIEW_DATA.sumo;

  useEffect(() => {
    setActiveItem(null);
  }, [gameId]);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem]);

  return (
    <section className="review-gallery-section" aria-label={`Galeri Tampilan ${gameTitle}`}>
      <div className="review-gallery-header">
        <h2>Galeri Tampilan: {gameTitle}</h2>
        <span className="review-gallery-helper">Klik kotak gambar untuk memperbesar</span>
      </div>
      <div className="review-gallery-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="review-box-card"
            onClick={() => setActiveItem(item)}
            aria-label={`Perbesar tampilan ${item.title}`}
          >
            <div className="review-box-visual">
              <ReviewItemVisual item={item} />
            </div>
            <div className="review-gallery-caption">
              <div className="review-caption-title">
                <span className="review-num-badge">{item.number}</span>
                <span>{item.title}</span>
              </div>
              <p className="review-caption-desc">{item.description}</p>
            </div>
          </button>
        ))}
      </div>

      {activeItem && (
        <div
          className="review-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail gambar ${activeItem.title}`}
          onClick={() => setActiveItem(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setActiveItem(null);
          }}
        >
          <div
            className="review-lightbox-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="review-lightbox-media">
              <ReviewItemVisual item={activeItem} />
            </div>
            <div className="review-lightbox-content">
              <div className="review-lightbox-header">
                <span className="review-num-badge">{activeItem.number}</span>
                <h3>{activeItem.title}</h3>
              </div>
              <p>{activeItem.description}</p>
              <button
                type="button"
                className="btn btn-indigo review-close-btn"
                onClick={() => setActiveItem(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
