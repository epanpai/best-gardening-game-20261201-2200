// config.js — konstanta, tanaman, musim, palet dan tuning Kebun Empat Musim.
// Satu-satunya tempat angka permainan tinggal: dunia, render dan shot
// membaca dari sini, jadi menyeimbangkan game berarti mengedit file ini.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// ---- papan ----
export const TOP_H = 70;          // bar atas: judul, koin, kalender musim
export const LEFT_W = 212;        // panel kiri: benih + panen
export const BOTTOM_H = 92;       // toolbelt + pesan
export const GARDEN = { x: 224, y: 82, cols: 6, rows: 4, cellW: 170, cellH: 128 };
export const DAYS_PER_SEASON = 7;
export const SEASONS_PER_YEAR = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS_PER_YEAR; // 28 hari
export const GOAL_COINS = 500;    // target koin sebelum tahun berakhir
export const START_COINS = 40;

// ---- musim: nama, warna, laju tumbuh global, peluang hujan ----
export const SEASONS = [
  { id: 'semi',   name: 'Semi',   color: '#8fce6e', dark: '#4d8a3a', growth: 1.0, rain: 0.30, blurb: 'Benih cepat tumbuh' },
  { id: 'panas',  name: 'Panas',  color: '#ffcf4d', dark: '#c78d12', growth: 1.1, rain: 0.15, blurb: 'Matahari penuh' },
  { id: 'gugur',  name: 'Gugur',  color: '#ff9a4d', dark: '#b35c14', growth: 0.9, rain: 0.25, blurb: 'Panen melimpah' },
  { id: 'dingin', name: 'Dingin', color: '#9fc6e8', dark: '#4d7ea8', growth: 0.6, rain: 0.20, blurb: 'Tumbuh melambat' },
];

// ---- tanaman: jadwal panen berbeda = pilihan nyata mau tanam apa ----
// days: hari sampai matang. yield: bonus hasil di musim favorit.
export const CROPS = [
  { id: 'tomat',  name: 'Tomat Senja',  days: 3, seedCost: 5,  sell: 12, season: 'panas',  color: '#e8483f', leaf: '#3f9e4d', fruit: '#ff5a4d', desc: 'Cepat panen, untung kecil' },
  { id: 'wortel', name: 'Wortel Emas',  days: 4, seedCost: 8,  sell: 22, season: 'gugur',  color: '#ff8c2e', leaf: '#57b25e', fruit: '#ff9a1f', desc: 'Seimbang, andalan kebun' },
  { id: 'labu',   name: 'Labu Raksasa', days: 6, seedCost: 15, sell: 48, season: 'semi',   color: '#ff7a1a', leaf: '#2f7d32', fruit: '#ff8c1a', desc: 'Lama, bayaran besar' },
  { id: 'bunga',  name: 'Bunga Mentari', days: 5, seedCost: 10, sell: 30, season: 'panas', color: '#ffd21f', leaf: '#3f9e4d', fruit: '#ffcf00', desc: 'Bonus besar di musim Panas' },
];

// Tahap tumbuh 0..4: benih, kecambah, tumbuh, hampir matang, siap panen.
export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Hampir matang', 'Siap panen!'];
export const STAGE_FRACTIONS = [0, 0.25, 0.5, 0.78, 1.0];

// ---- alat (toolbelt bawah) ----
export const TOOLS = [
  { id: 'hoe',     key: '1', name: 'Cangkul',  desc: 'Gemburkan bedeng kosong' },
  { id: 'seed',    key: '2', name: 'Benih',    desc: 'Tanam benih terpilih' },
  { id: 'water',   key: '3', name: 'Gayung',   desc: 'Siram sampai lembap' },
  { id: 'harvest', key: '4', name: 'Panen',    desc: 'Petik yang sudah matang' },
  { id: 'clean',   key: '5', name: 'Bersihkan', desc: 'Cabut gulma / hama / tanaman mati' },
];

// ---- tuning harian ----
export const MOISTURE_DRY_PER_DAY = 38;   // kelembapan hilang tiap hari
export const MOISTURE_WATERED = 100;      // kelembapan setelah disiram
export const WEED_CHANCE = 0.14;          // gulma muncul di bedeng kosong tiap hari
export const PEST_CHANCE = 0.09;          // hama muncul di satu tanaman tiap hari
export const DRY_DAYS_TO_WILT = 2;        // hari kering beruntun sebelum layu
export const DRY_DAYS_TO_DIE = 3;         // hari kering beruntun sebelum mati
export const FAVORITE_YIELD_BONUS = 0.5;  // +50% harga jual di musim favorit
export const RAIN_MOISTURE = 100;

// ---- palet ----
export const PALETTE = {
  skyTop: '#bfe8ff', skyBottom: '#eaf7d8',
  grass: '#7cc46a', grassDark: '#5da84f',
  soil: '#7a5230', soilDark: '#5e3d22', soilWet: '#4e3018', soilWetDark: '#3a2210',
  bedEdge: '#a9713f',
  panel: '#fff8e7', panelEdge: '#d9c48f',
  ink: '#3a2a18', inkSoft: '#6b543a',
  gold: '#ffb700', danger: '#d23c2e', good: '#2e8b3a',
  water: '#4db2ff',
};
