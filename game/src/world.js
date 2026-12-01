// world.js — state dan aturan Kebun Empat Musim.
// Bedeng, tanaman, air, musim, cuaca, gulma, hama, dan ekonomi benih-panen
// tinggal di sini; render hanya menggambar apa yang dikatakan dunia ini.

import {
  CROPS, SEASONS, GARDEN, YEAR_DAYS, DAYS_PER_SEASON, GOAL_COINS, START_COINS,
  MOISTURE_DRY_PER_DAY, MOISTURE_WATERED, WEED_CHANCE, PEST_CHANCE,
  DRY_DAYS_TO_WILT, DRY_DAYS_TO_DIE, FAVORITE_YIELD_BONUS, RAIN_MOISTURE,
} from './config.js';
import { mulberry32, chance, pick } from './random.js';
import { sfx } from './audio.js';

export const STATES = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', YEAR_END: 'yearEnd' };

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function makePlot() {
  return { tilled: false, moisture: 0, crop: null, weed: false, pest: false };
}

export function makeWorld(seed = 1) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i++) plots.push(makePlot());
  return {
    rng,
    state: STATES.TITLE,
    day: 1,
    coins: START_COINS,
    plots,
    seeds: { tomat: 3, wortel: 3, labu: 2, bunga: 2 },
    harvest: { tomat: 0, wortel: 0, labu: 0, bunga: 0 },
    selectedCrop: 'tomat',
    tool: 'hoe',
    totalHarvested: 0,
    totalEarned: 0,
    weather: 'cerah',      // cerah | hujan
    weatherNote: '',
    message: 'Selamat datang di Kebun Empat Musim! Cangkul bedeng, tanam benih, siram tiap hari.',
    messageT: 0,
    time: 0,
    watering: null,        // {x, y, t} animasi siraman di bedeng
    sparkles: [],          // {x, y, t, color} partikel panen
    rainDrops: [],
    muted: false,
    yearEndWin: false,
  };
}

// ---- posisi bedeng di layar ----
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * GARDEN.cellW + 6,
    y: GARDEN.y + row * GARDEN.cellH + 6,
    w: GARDEN.cellW - 12,
    h: GARDEN.cellH - 12,
  };
}

export function plotAt(x, y) {
  if (x < GARDEN.x || y < GARDEN.y) return -1;
  const col = Math.floor((x - GARDEN.x) / GARDEN.cellW);
  const row = Math.floor((y - GARDEN.y) / GARDEN.cellH);
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return -1;
  return row * GARDEN.cols + col;
}

// ---- tahap tumbuh 0..4 dari umur (hari tumbuh) ----
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop.type);
  const f = Math.min(1, plot.crop.age / crop.days);
  if (f >= 1) return 4;
  if (f >= 0.78) return 3;
  if (f >= 0.5) return 2;
  if (f >= 0.25) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.crop && growthStage(plot) === 4;
}

export function sellPrice(cropId, day) {
  const crop = cropById(cropId);
  const season = seasonOfDay(day);
  const bonus = crop.season === season.id ? 1 + FAVORITE_YIELD_BONUS : 1;
  return Math.round(crop.sell * bonus);
}

function say(w, msg) {
  w.message = msg;
  w.messageT = 4;
}

// ---- aksi alat di satu bedeng ----
export function useTool(w, index) {
  const plot = w.plots[index];
  if (!plot) return false;
  const r = plotRect(index);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;

  if (w.tool === 'hoe') {
    if (plot.tilled) { say(w, 'Bedeng ini sudah gembur.'); sfx.error(); return false; }
    if (plot.crop || plot.weed) { say(w, 'Bersihkan dulu sebelum mencangkul.'); sfx.error(); return false; }
    plot.tilled = true;
    plot.moisture = 20;
    sfx.plant();
    say(w, 'Bedeng digemburkan. Sekarang tanam benih!');
    return true;
  }
  if (w.tool === 'seed') {
    const crop = cropById(w.selectedCrop);
    if (!plot.tilled) { say(w, 'Cangkul dulu bedengnya (alat 1).'); sfx.error(); return false; }
    if (plot.crop) { say(w, 'Bedeng ini sudah ditanami.'); sfx.error(); return false; }
    if (plot.weed) { say(w, 'Cabut gulmanya dulu (alat 5).'); sfx.error(); return false; }
    if (w.seeds[crop.id] <= 0) { say(w, `Benih ${crop.name} habis — beli dulu (B).`); sfx.error(); return false; }
    if (crop.id === 'bunga' && seasonOfDay(w.day).id === 'dingin') {
      say(w, 'Bunga Mentari tidak bisa ditanam di musim Dingin.');
      sfx.error();
      return false;
    }
    w.seeds[crop.id]--;
    plot.crop = { type: crop.id, age: 0, dryDays: 0, wilted: false };
    plot.moisture = Math.max(plot.moisture, 30);
    sfx.plant();
    say(w, `${crop.name} ditanam. Siram agar tumbuh (alat 3).`);
    return true;
  }
  if (w.tool === 'water') {
    if (!plot.tilled) { say(w, 'Tidak ada yang disiram di sini.'); sfx.error(); return false; }
    if (plot.moisture >= MOISTURE_WATERED) { say(w, 'Tanah sudah lembap.'); return false; }
    plot.moisture = MOISTURE_WATERED;
    if (plot.crop) plot.crop.dryDays = 0;
    if (plot.crop) plot.crop.wilted = false;
    w.watering = { x: cx, y: cy, t: 0 };
    sfx.water();
    return true;
  }
  if (w.tool === 'harvest') {
    if (!isMature(plot)) {
      say(w, plot.crop ? 'Belum matang — tunggu sampai berbunga/berbuah penuh.' : 'Tidak ada yang bisa dipanen di sini.');
      sfx.error();
      return false;
    }
    const crop = cropById(plot.crop.type);
    w.harvest[crop.id]++;
    w.totalHarvested++;
    plot.crop = null;
    for (let i = 0; i < 10; i++) {
      w.sparkles.push({ x: cx + (w.rng() - 0.5) * 90, y: cy + (w.rng() - 0.5) * 50, t: 0, color: crop.fruit });
    }
    sfx.harvest();
    say(w, `${crop.name} dipanen! Jual dengan tombol Jual (J).`);
    return true;
  }
  if (w.tool === 'clean') {
    if (plot.pest) {
      plot.pest = false;
      sfx.click();
      say(w, 'Hama diusir! Tanaman selamat.');
      return true;
    }
    if (plot.weed) {
      plot.weed = false;
      sfx.click();
      say(w, 'Gulma dicabut. Bedeng siap ditanami.');
      return true;
    }
    if (plot.crop && plot.crop.dead) {
      plot.crop = null;
      sfx.click();
      say(w, 'Tanaman mati dibersihkan.');
      return true;
    }
    say(w, 'Tidak ada yang perlu dibersihkan di sini.');
    return false;
  }
  return false;
}

// ---- ekonomi ----
export function buySeed(w, cropId) {
  const crop = cropById(cropId);
  if (w.coins < crop.seedCost) {
    say(w, `Koin kurang untuk benih ${crop.name} (${crop.seedCost} koin).`);
    sfx.error();
    return false;
  }
  w.coins -= crop.seedCost;
  w.seeds[cropId]++;
  sfx.buy();
  say(w, `Beli 1 benih ${crop.name} (${crop.seedCost} koin).`);
  return true;
}

export function harvestValue(w) {
  let total = 0;
  for (const crop of CROPS) total += w.harvest[crop.id] * sellPrice(crop.id, w.day);
  return total;
}

export function sellHarvest(w) {
  const value = harvestValue(w);
  if (value <= 0) {
    say(w, 'Belum ada panen untuk dijual — panen dulu (alat 4).');
    sfx.error();
    return false;
  }
  w.coins += value;
  w.totalEarned += value;
  for (const crop of CROPS) w.harvest[crop.id] = 0;
  sfx.coin();
  say(w, `Panen terjual +${value} koin! Total koin: ${w.coins}.`);
  return true;
}

// ---- ganti hari: tumbuh, kering, cuaca, gulma, hama ----
export function endDay(w) {
  const season = seasonOfDay(w.day);
  const rain = chance(w.rng, season.rain);
  w.weather = rain ? 'hujan' : 'cerah';
  w.weatherNote = rain ? 'Hujan turun — semua bedeng lembap!' : '';
  if (rain) sfx.rain();

  for (const plot of w.plots) {
    if (rain) plot.moisture = RAIN_MOISTURE;
    else plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRY_PER_DAY);

    if (plot.crop && !plot.crop.dead) {
      const crop = cropById(plot.crop.type);
      if (plot.moisture > 0) {
        const rate = season.growth * (crop.season === season.id ? 1.25 : 1);
        plot.crop.age += rate;
        plot.crop.dryDays = 0;
      } else {
        plot.crop.dryDays++;
        if (plot.crop.dryDays >= DRY_DAYS_TO_DIE) {
          plot.crop.dead = true;
          plot.crop.wilted = true;
        } else if (plot.crop.dryDays >= DRY_DAYS_TO_WILT) {
          plot.crop.wilted = true;
        }
      }
      // Hama memakan tanaman yang dibiarkan.
      if (plot.pest && chance(w.rng, 0.5)) {
        plot.crop.age = Math.max(0, plot.crop.age - 1);
      }
    }
    if (!plot.crop && plot.tilled && !plot.weed && chance(w.rng, WEED_CHANCE)) {
      plot.weed = true;
    }
  }
  // Satu hama baru di tanaman acak.
  if (chance(w.rng, PEST_CHANCE)) {
    const grown = w.plots.filter((p) => p.crop && !p.crop.dead && !p.pest);
    if (grown.length > 0) pick(w.rng, grown).pest = true;
  }

  w.day++;
  if (w.day > YEAR_DAYS) {
    w.state = STATES.YEAR_END;
    w.yearEndWin = w.coins >= GOAL_COINS;
    if (w.yearEndWin) sfx.win();
    else sfx.day();
  } else {
    sfx.day();
    const next = seasonOfDay(w.day);
    say(w, rain
      ? `Hari ${w.day} — ${next.name}. ${w.weatherNote}`
      : `Hari ${w.day} — musim ${next.name}. ${next.blurb}. Siram tanamanmu!`);
  }
  w.watering = null;
}

// ---- update tiap frame: animasi ----
export function updateWorld(w, dt) {
  w.time += dt;
  if (w.messageT > 0) w.messageT -= dt;
  if (w.watering) {
    w.watering.t += dt;
    if (w.watering.t > 0.7) w.watering = null;
  }
  w.sparkles = w.sparkles.filter((s) => {
    s.t += dt;
    return s.t < 0.9;
  });
  if (w.weather === 'hujan' && w.state === STATES.PLAY) {
    if (w.rainDrops.length < 60 && w.rng() < 0.6) {
      w.rainDrops.push({ x: 220 + w.rng() * 1040, y: 80, v: 420 + w.rng() * 160 });
    }
  }
  for (const d of w.rainDrops) d.y += d.v * dt;
  w.rainDrops = w.rainDrops.filter((d) => d.y < 620);
  if (w.weather !== 'hujan') w.rainDrops = [];
}
