import type { QuizCategory, QuizQuestion } from '../../shared/types';

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'q-01',
    category: 'Geografi',
    question: 'Pulau terbesar yang seluruh wilayahnya berada di Indonesia adalah...',
    options: ['Sumatra', 'Kalimantan', 'Sulawesi', 'Jawa'],
    correctIndex: 0,
    topicKey: 'general',
  },
  {
    id: 'q-02',
    category: 'Sains',
    question: 'Planet terbesar di tata surya kita adalah...',
    options: ['Saturnus', 'Neptunus', 'Jupiter', 'Uranus'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-03',
    category: 'Teknologi',
    question: 'Kepanjangan dari singkatan "HTTP" pada alamat web adalah...',
    options: [
      'HyperText Transfer Protocol',
      'High Tech Transmission Path',
      'Hyperlink Terminal Text Program',
      'Host Transfer Text Process',
    ],
    correctIndex: 0,
    topicKey: 'general',
  },
  {
    id: 'q-04',
    category: 'Kuliner',
    question: 'Rendang, salah satu makanan terenak di dunia, berasal dari provinsi...',
    options: ['Sumatra Utara', 'Sumatra Barat', 'Riau', 'Lampung'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-05',
    category: 'Sains',
    question: 'Gas apa yang paling banyak terkandung di atmosfer Bumi?',
    options: ['Oksigen', 'Karbon Dioksida', 'Nitrogen', 'Hidrogen'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-06',
    category: 'Pengetahuan Umum',
    question: 'Berapa jumlah warna dalam pelangi standar?',
    options: ['5 warna', '6 warna', '7 warna', '8 warna'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-07',
    category: 'Budaya Pop',
    question: 'Karakter tukang ledeng ikonik berkumis dari Nintendo bernama...',
    options: ['Sonic', 'Mario', 'Link', 'Kirby'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-08',
    category: 'Geografi',
    question: 'Danau vulkanik terbesar di Indonesia dan Asia Tenggara adalah...',
    options: ['Danau Singkarak', 'Danau Sentani', 'Danau Toba', 'Danau Maninjau'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-09',
    category: 'Sains',
    question: 'Hewan mamalia darat tercepat di dunia adalah...',
    options: ['Singa', 'Cheetah', 'Kuda Arab', 'Rusa Kutub'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-10',
    category: 'Sejarah',
    question: 'Hari Kemerdekaan Republik Indonesia diperingati setiap tanggal...',
    options: ['1 Juni', '17 Agustus', '28 Oktober', '10 November'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-11',
    category: 'Teknologi',
    question: 'Simbol kimia untuk unsur yang paling utama dalam pembuatan chip komputer adalah...',
    options: ['Si (Silikon)', 'Au (Emas)', 'Fe (Besi)', 'Cu (Tembaga)'],
    correctIndex: 0,
    topicKey: 'general',
  },
  {
    id: 'q-12',
    category: 'Pengetahuan Umum',
    question: 'Alat musik tradisional angklung dari Jawa Barat terbuat dari...',
    options: ['Kayu Jati', 'Rotan', 'Bambu', 'Tembaga'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-13',
    category: 'Olahraga',
    question: 'Berapa jumlah pemain inti dalam satu tim sepak bola di lapangan?',
    options: ['9 orang', '10 orang', '11 orang', '12 orang'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-14',
    category: 'Sains',
    question: 'Berapa jumlah tulang pada kerangka manusia dewasa secara umum?',
    options: ['156 tulang', '206 tulang', '256 tulang', '306 tulang'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-15',
    category: 'Geografi',
    question: 'Negara yang dijuluki "Negeri Matahari Terbit" adalah...',
    options: ['Korea Selatan', 'Thailand', 'Jepang', 'Tiongkok'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-16',
    category: 'Budaya Pop',
    question: 'Dalam permainan catur, bidak yang bergerak membentuk huruf "L" adalah...',
    options: ['Benteng', 'Gajah', 'Kuda', 'Menteri'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-17',
    category: 'Sains',
    question: 'Air murni mendidih pada tekanan 1 atmosfer di suhu...',
    options: ['80 °C', '90 °C', '100 °C', '120 °C'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-18',
    category: 'Kuliner',
    question: 'Pempek merupakan makanan khas dari kota...',
    options: ['Makassar', 'Palembang', 'Semarang', 'Pontianak'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-19',
    category: 'Teknologi',
    question: 'Berapa bit yang terdapat dalam 1 byte data komputer?',
    options: ['4 bit', '8 bit', '16 bit', '32 bit'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-20',
    category: 'Geografi',
    question: 'Sungai terpanjang di Indonesia adalah...',
    options: ['Sungai Musi', 'Sungai Bengawan Solo', 'Sungai Kapuas', 'Sungai Mahakam'],
    correctIndex: 2,
    topicKey: 'general',
  },
  {
    id: 'q-21',
    category: 'Pengetahuan Umum',
    question: 'Candi Borobudur terletak di provinsi...',
    options: ['DI Yogyakarta', 'Jawa Tengah', 'Jawa Timur', 'Jawa Barat'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-22',
    category: 'Sains',
    question: 'Hewan laut cerdas yang memiliki tiga jantung adalah...',
    options: ['Lumba-lumba', 'Gurita', 'Hiu Martil', 'Paus Biru'],
    correctIndex: 1,
    topicKey: 'general',
  },
  {
    id: 'q-23',
    category: 'Budaya Pop',
    question: 'Satuan mata uang resmi negara Jepang adalah...',
    options: ['Won', 'Baht', 'Yuan', 'Yen'],
    correctIndex: 3,
    topicKey: 'general',
  },
  {
    id: 'q-24',
    category: 'Pengetahuan Umum',
    question: 'Bulan dengan jumlah hari paling sedikit dalam kalender Masehi adalah...',
    options: ['Januari', 'Februari', 'April', 'November'],
    correctIndex: 1,
    topicKey: 'general',
  },
];

export const FLAG_QUESTIONS: QuizQuestion[] = [
  { id: 'flag-jp', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Jepang', 'Korea Selatan', 'Singapura', 'Bangladesh'], correctIndex: 0, flagCode: 'JP', topicKey: 'flags' },
  { id: 'flag-id', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Polandia', 'Monako', 'Indonesia', 'Austria'], correctIndex: 2, flagCode: 'ID', topicKey: 'flags' },
  { id: 'flag-fr', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Belanda', 'Prancis', 'Rusia', 'Italia'], correctIndex: 1, flagCode: 'FR', topicKey: 'flags' },
  { id: 'flag-de', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Belgia', 'Jerman', 'Spanyol', 'Ghana'], correctIndex: 1, flagCode: 'DE', topicKey: 'flags' },
  { id: 'flag-it', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Italia', 'Meksiko', 'Hungaria', 'Irlandia'], correctIndex: 0, flagCode: 'IT', topicKey: 'flags' },
  { id: 'flag-nl', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Kroasia', 'Luksemburg', 'Belanda', 'Prancis'], correctIndex: 2, flagCode: 'NL', topicKey: 'flags' },
  { id: 'flag-se', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Swedia', 'Norwegia', 'Finlandia', 'Denmark'], correctIndex: 0, flagCode: 'SE', topicKey: 'flags' },
  { id: 'flag-ch', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Austria', 'Denmark', 'Swiss', 'Tonga'], correctIndex: 2, flagCode: 'CH', topicKey: 'flags' },
  { id: 'flag-gb', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Australia', 'Selandia Baru', 'Inggris', 'Islandia'], correctIndex: 2, flagCode: 'GB', topicKey: 'flags' },
  { id: 'flag-br', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Argentina', 'Brasil', 'Portugal', 'Jamaika'], correctIndex: 1, flagCode: 'BR', topicKey: 'flags' },
  { id: 'flag-kr', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Jepang', 'Tiongkok', 'Korea Selatan', 'Vietnam'], correctIndex: 2, flagCode: 'KR', topicKey: 'flags' },
  { id: 'flag-th', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Thailand', 'Kamboja', 'Malaysia', 'Laos'], correctIndex: 0, flagCode: 'TH', topicKey: 'flags' },
  { id: 'flag-my', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Indonesia', 'Malaysia', 'Amerika Serikat', 'Liberia'], correctIndex: 1, flagCode: 'MY', topicKey: 'flags' },
  { id: 'flag-sg', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Singapura', 'Turki', 'Tunisia', 'Polandia'], correctIndex: 0, flagCode: 'SG', topicKey: 'flags' },
  { id: 'flag-vn', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Tiongkok', 'Maroko', 'Vietnam', 'Kamerun'], correctIndex: 2, flagCode: 'VN', topicKey: 'flags' },
  { id: 'flag-us', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Liberia', 'Malaysia', 'Amerika Serikat', 'Kuba'], correctIndex: 2, flagCode: 'US', topicKey: 'flags' },
  { id: 'flag-ca', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Kanada', 'Peru', 'Austria', 'Lebanon'], correctIndex: 0, flagCode: 'CA', topicKey: 'flags' },
  { id: 'flag-au', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Selandia Baru', 'Australia', 'Fiji', 'Inggris'], correctIndex: 1, flagCode: 'AU', topicKey: 'flags' },
  { id: 'flag-ar', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Uruguay', 'Honduras', 'Argentina', 'Yunani'], correctIndex: 2, flagCode: 'AR', topicKey: 'flags' },
  { id: 'flag-es', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Portugal', 'Spanyol', 'Kolombia', 'Rumania'], correctIndex: 1, flagCode: 'ES', topicKey: 'flags' },
  { id: 'flag-tr', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Tunisia', 'Pakistan', 'Turki', 'Aljazair'], correctIndex: 2, flagCode: 'TR', topicKey: 'flags' },
  { id: 'flag-mx', category: 'Tebak Bendera', question: 'Negara apakah ini?', options: ['Italia', 'Meksiko', 'Hungaria', 'Iran'], correctIndex: 1, flagCode: 'MX', topicKey: 'flags' },
];

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function uniqueOptions(correct: number): [string, string, string, string] {
  const set = new Set<number>([correct]);
  const offsets = [2, 4, 8, 10, -2, -4, -8, -10, 1, -1, 3, -3, 5, -5, 6, -6, 7, -7, 9, -9];
  for (const off of offsets) {
    if (set.size >= 4) break;
    const v = correct + off;
    if (v !== correct && v >= -200 && v <= 400) set.add(v);
  }
  while (set.size < 4) set.add(correct + set.size + 11);
  const opts = shuffle(Array.from(set)).slice(0, 4) as number[];
  if (!opts.includes(correct)) opts[0] = correct;
  const final = shuffle(opts);
  return final.map(String) as [string, string, string, string];
}

export function generateMathQuestions(count: number): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const kind = i % 5;
    let question = '';
    let answer = 0;
    if (kind === 0) {
      const a = randInt(12, 49);
      const b = randInt(8, 39);
      question = `${a} + ${b} = ?`;
      answer = a + b;
    } else if (kind === 1) {
      const a = randInt(25, 99);
      const b = randInt(5, a - 1);
      question = `${a} − ${b} = ?`;
      answer = a - b;
    } else if (kind === 2) {
      const a = randInt(6, 18);
      const b = randInt(3, 12);
      question = `${a} × ${b} = ?`;
      answer = a * b;
    } else if (kind === 3) {
      const b = randInt(3, 12);
      const answerVal = randInt(4, 20);
      const a = b * answerVal;
      question = `${a} ÷ ${b} = ?`;
      answer = answerVal;
    } else {
      const a = randInt(6, 14);
      const b = randInt(3, 9);
      const c = randInt(5, 30);
      question = `${a} × ${b} − ${c} = ?`;
      answer = a * b - c;
    }
    const options = uniqueOptions(answer);
    const correctIndex = options.indexOf(String(answer)) as 0 | 1 | 2 | 3;
    questions.push({
      id: `math-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
      category: 'Matematika',
      question,
      options,
      correctIndex,
      topicKey: 'math',
    });
  }
  return questions;
}

export function buildQuizQuestions(category: QuizCategory, totalRounds: number): QuizQuestion[] {
  const n = Math.max(1, totalRounds);
  if (category === 'math') {
    return generateMathQuestions(n);
  }
  if (category === 'general') {
    const pool = shuffle(QUIZ_QUESTIONS).map((q) => ({ ...q, topicKey: 'general' as const }));
    return pool.slice(0, n);
  }
  if (category === 'flags') {
    return shuffle(FLAG_QUESTIONS).slice(0, n);
  }

  // mixed: balanced from all 3 pools
  const base = Math.floor(n / 3);
  let rem = n - base * 3;
  const mathCount = base + (rem > 0 ? 1 : 0);
  rem = Math.max(0, rem - 1);
  const generalCount = base + (rem > 0 ? 1 : 0);
  const flagsCount = n - mathCount - generalCount;

  const mathQs = generateMathQuestions(mathCount).map((q) => ({
    ...q,
    category: 'Campuran • Matematika',
  }));
  const generalQs = shuffle(QUIZ_QUESTIONS)
    .slice(0, generalCount)
    .map((q) => ({ ...q, topicKey: 'general' as const, category: 'Campuran • Umum' }));
  const flagQs = shuffle(FLAG_QUESTIONS)
    .slice(0, flagsCount)
    .map((q) => ({ ...q, category: 'Campuran • Bendera' }));

  return shuffle([...mathQs, ...generalQs, ...flagQs]).slice(0, n);
}
