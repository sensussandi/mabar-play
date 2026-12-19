import type { GameCatalogItem } from './types';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const ROOM_CODE_LENGTH = 4;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const MAX_NAME_LENGTH = 16;

export const AVATARS: readonly string[] = [
  '🦊',
  '🐼',
  '🐸',
  '🐙',
  '🦄',
  '🤖',
  '🐯',
  '👽',
];

export const PLAYER_COLORS: readonly string[] = [
  '#FF4D6D', // Neon Pink-Red
  '#00E5FF', // Electric Cyan
  '#FFD166', // Vibrant Amber
  '#06D6A0', // Mint Green
  '#A855F7', // Vivid Purple
  '#FF8A00', // Neon Orange
  '#38BDF8', // Sky Blue
  '#F472B6', // Hot Pink
];

export const PROFILE_COLORS: readonly string[] = ['#A5D7E8', '#6E86E5', '#4ADE80', '#F4F8FB'];

export const GAME_CATALOG: readonly GameCatalogItem[] = [
  {
    id: 'sumo',
    title: 'Sumo Arena',
    category: 'Aksi & Arena',
    tagline: 'Dorong lawan keluar ring!',
    description:
      'Adu tabrak di arena melingkar yang makin mengecil. Bertahan paling lama untuk jadi juara!',
    controlsHint: 'Gerakkan joystick sentuh di HP untuk menabrak lawan',
    icon: '🥊',
    accentColor: '#FF4D6D',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
  },
  {
    id: 'quiz',
    title: 'Kuis Kilat',
    category: 'Kuis & Trivia',
    tagline: 'Jawab cepat, raih poin tertinggi!',
    description:
      '5 pertanyaan seru seputar pengetahuan umum, sains, dan budaya pop. Makin cepat menjawab benar, makin besar poinnya!',
    controlsHint: 'Pilih tombol A, B, C, atau D berwarna di layar HP',
    icon: '⚡',
    accentColor: '#FFD166',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
  },
  {
    id: 'tap-race',
    title: 'Adu Cepat',
    category: 'Party',
    tagline: 'Tap secepat mungkin menuju garis finis!',
    description:
      'Balapan adu jempol di lintasan neon. Manfaatkan tombol Boost di waktu yang tepat untuk menyalip lawan!',
    controlsHint: 'Ketuk tombol TAP terus-menerus dan aktifkan BOOST saat siap',
    icon: '🏎️',
    accentColor: '#00E5FF',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
  },
];

export const UPCOMING_GAMES = [
  { id: 'tebak-gambar', title: 'Tebak Gambar', subtitle: 'Tebak gambar seru', category: 'Party', playersLabel: '2–8 Pemain' },
  { id: 'bom-waktu', title: 'Bom Waktu', subtitle: 'Tegangan Cepat • Oper HP', category: 'Party', playersLabel: '2–8 Pemain' },
  { id: 'lompat-awan', title: 'Lompat Awan', subtitle: 'Platformer • Pad HP', category: 'Party', playersLabel: '2–4 Pemain' },
  { id: 'lomba-ketik', title: 'Lomba Ketik', subtitle: 'Adu Kata • Keyboard HP', category: 'Party', playersLabel: '2–8 Pemain' },
  { id: 'menara-orbit', title: 'Menara Orbit', subtitle: 'Kerja Sama • Timing Tap', category: 'Party', playersLabel: '2–8 Pemain' },
];

