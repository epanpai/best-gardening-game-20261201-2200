// shots.js — scene deterministik untuk screenshot, via ?shot=.
// Setiap scene membangun dunia tetap dari seed, jadi URL yang sama selalu
// merender frame yang sama: start (judul), play (hari 9, sedang menyiram),
// harvest (hari 15, banyak matang) dan end (ringkasan akhir tahun).
// Hanya state permainan asli — tanpa edit atau komposit.

import { CROPS, SEASONS } from './config.js';
import { STATES, makeWorld, plotAt, useTool, buySeed, sellHarvest, endDay } from './world.js';

function tillAll(w, indices) {
  w.tool = 'hoe';
  for (const i of indices) useTool(w, i);
}

function plantAt(w, index, cropId, ageDays, moisture = 100) {
  const plot = w.plots[index];
  if (!plot.tilled) {
    w.tool = 'hoe';
    useTool(w, index);
  }
  w.selectedCrop = cropId;
  w.tool = 'seed';
  if (!plot.crop) {
    w.seeds[cropId] = Math.max(w.seeds[cropId], 1);
    useTool(w, index);
  }
  if (plot.crop) {
    plot.crop.age = ageDays;
    plot.moisture = moisture;
  }
}

// Kebun campuran: semua tahap tumbuh terlihat sekaligus.
function mixedGarden(w, day) {
  const plan = [
    // [plot, crop, umur hari]
    [0, 'tomat', 3.0], [1, 'tomat', 1.2], [2, 'wortel', 2.0], [3, 'wortel', 4.0],
    [4, 'labu', 1.0], [5, 'labu', 6.0], [6, 'bunga', 0.4], [7, 'bunga', 5.0],
    [8, 'tomat', 0.0], [9, 'wortel', 3.0], [10, 'labu', 3.5], [11, 'bunga', 2.5],
    [12, 'tomat', 2.2], [13, 'wortel', 0.6], [14, 'labu', 5.0], [15, 'bunga', 4.2],
    [16, 'tomat', 3.0], [17, 'wortel', 4.0], [18, 'labu', 0.8], [19, 'bunga', 1.5],
    [20, 'tomat', 1.6], [21, 'wortel', 2.8], [22, 'labu', 4.4], [23, 'bunga', 5.0],
  ];
  tillAll(w, plan.map((p) => p[0]));
  for (const [i, crop, age] of plan) plantAt(w, i, crop, age);
  w.day = day;
}

function buildStart(w) {
  mixedGarden(w, 1);
  w.coins = 40;
  w.seeds = { tomat: 3, wortel: 3, labu: 2, bunga: 2 };
  w.tool = 'water';
  w.gardenerPlot = 9;
  w.watering = { x: 0, y: 0, t: 0.3 };
  // Posisi gayung di bedeng 9 (wortel hampir matang).
  const r = { x: 224 + 3 * 170 + 6, y: 82 + 1 * 128 + 6, w: 158, h: 116 };
  w.watering = { x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0.3 };
  w.message = 'Selamat datang di Kebun Empat Musim! Cangkul bedeng, tanam benih, siram tiap hari.';
  w.state = STATES.TITLE;
}

function buildPlay(w) {
  mixedGarden(w, 9);
  w.coins = 128;
  w.seeds = { tomat: 4, wortel: 2, labu: 3, bunga: 1 };
  w.harvest = { tomat: 2, wortel: 1, labu: 0, bunga: 1 };
  w.totalHarvested = 9;
  w.totalEarned = 88;
  w.tool = 'water';
  w.selectedCrop = 'wortel';
  w.gardenerPlot = 10;
  w.watering = { x: 0, y: 0, t: 0.25 };
  w.message = 'Hari 9 — musim Panas. Siram tanamanmu!';
  w.state = STATES.PLAY;
}

function buildHarvest(w) {
  mixedGarden(w, 15);
  // Banyak tanaman dibuat matang penuh.
  for (const i of [0, 3, 5, 7, 9, 14, 16, 17, 23]) {
    const plot = w.plots[i];
    if (plot.crop) {
      const crop = CROPS.find((c) => c.id === plot.crop.type);
      plot.crop.age = crop.days;
    }
  }
  w.coins = 264;
  w.seeds = { tomat: 5, wortel: 4, labu: 2, bunga: 3 };
  w.harvest = { tomat: 6, wortel: 4, labu: 2, bunga: 5 };
  w.totalHarvested = 23;
  w.totalEarned = 224;
  w.tool = 'harvest';
  w.selectedCrop = 'labu';
  w.gardenerPlot = 5;
  w.message = 'Banyak tanaman siap panen! Petik (alat 4), lalu jual (J).';
  w.state = STATES.PLAY;
}

function buildEnd(w) {
  mixedGarden(w, 28);
  w.coins = 612;
  w.harvest = { tomat: 3, wortel: 2, labu: 1, bunga: 2 };
  w.totalHarvested = 47;
  w.totalEarned = 572;
  w.yearEndWin = true;
  w.message = 'Tahun berkebun selesai — Panen Raya!';
  w.state = STATES.YEAR_END;
}

export function buildShot(name, seed) {
  const w = makeWorld(seed);
  if (name === 'start') buildStart(w);
  else if (name === 'play') buildPlay(w);
  else if (name === 'harvest') buildHarvest(w);
  else if (name === 'end') buildEnd(w);
  else buildStart(w);
  return w;
}

// Dipakai main.js untuk playtest: dunia biasa dari seed.
export { makeWorld, STATES, plotAt, useTool, buySeed, sellHarvest, endDay };
