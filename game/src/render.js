// render.js — semua gambar Kebun Empat Musim di canvas 2D.
// Bedeng + tahap tumbuh, tukang kebun dengan gayung, HUD (koin, kalender
// musim 28 hari, inventaris benih + panen), toolbelt, dan layar judul/akhir.
// Tanpa aset luar: semua digambar prosedural.

import {
  VIEW_W, VIEW_H, TOP_H, LEFT_W, BOTTOM_H, GARDEN, CROPS, SEASONS,
  DAYS_PER_SEASON, YEAR_DAYS, GOAL_COINS, TOOLS, STAGE_NAMES, PALETTE,
} from './config.js';
import { cropById, seasonOfDay, plotRect, growthStage, isMature, sellPrice, harvestValue, STATES } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---- latar: langit, rumput, pagar ----
function drawBackground(ctx, w) {
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari / awan.
  circle(ctx, 1180, 44, 26, '#ffd94d');
  circle(ctx, 1162, 38, 14, '#ffe98a');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, 300, 40, 60, 14, 'rgba(255,255,255,0.85)');
  ellipse(ctx, 340, 34, 44, 12, 'rgba(255,255,255,0.85)');
  ellipse(ctx, 900, 30, 52, 12, 'rgba(255,255,255,0.8)');
  // Rumput kebun.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8, GARDEN.cols * 170 + 16, GARDEN.rows * 128 + 16);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = GARDEN.x + ((i * 137) % (GARDEN.cols * 170));
    const gy = GARDEN.y + ((i * 89) % (GARDEN.rows * 128));
    ctx.fillRect(gx, gy, 3, 7);
  }
}

// ---- satu bedeng + tanamannya ----
function drawCrop(ctx, cx, baseY, crop, stage, wilted, dead, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 2 ? 2 : 0);
  const leaf = wilted ? '#a8873f' : crop.leaf;
  const deadC = '#8a7a5a';
  if (dead) {
    ctx.strokeStyle = deadC;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY); ctx.lineTo(cx - 16, baseY - 26);
    ctx.moveTo(cx, baseY); ctx.lineTo(cx + 2, baseY - 30);
    ctx.moveTo(cx + 12, baseY); ctx.lineTo(cx + 15, baseY - 24);
    ctx.stroke();
    text(ctx, '✕', cx, baseY - 38, 16, '#5a4a30');
    return;
  }
  if (stage === 0) {
    circle(ctx, cx - 10, baseY - 4, 3.5, '#e8dcc0');
    circle(ctx, cx + 8, baseY - 6, 3.5, '#e8dcc0');
    circle(ctx, cx + 1, baseY - 2, 3.5, '#d9cba6');
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - 14); ctx.stroke();
    ellipse(ctx, cx - 8 + sway, baseY - 14, 9, 5, leaf);
    ellipse(ctx, cx + 8 + sway, baseY - 14, 9, 5, leaf);
    return;
  }
  const bushR = stage === 2 ? 16 : stage === 3 ? 22 : 26;
  const topY = baseY - bushR - (stage === 4 ? 8 : 0);
  // Batang / semak.
  ellipse(ctx, cx + sway, topY + 6, bushR, bushR * 0.75, leaf);
  ellipse(ctx, cx - bushR * 0.6 + sway, topY + 10, bushR * 0.6, bushR * 0.5, leaf);
  ellipse(ctx, cx + bushR * 0.6 + sway, topY + 10, bushR * 0.6, bushR * 0.5, leaf);
  ctx.strokeStyle = wilted ? '#a8873f' : '#2f7d32';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx + sway, topY + 8); ctx.stroke();

  if (crop.id === 'bunga' && stage >= 3) {
    // Bunga Mentari: batang tinggi + kelopak kuning.
    const fy = baseY - 52 - (stage === 4 ? 8 : 0);
    ctx.strokeStyle = leaf; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx + sway, fy); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, cx + sway + Math.cos(a) * 13, fy + Math.sin(a) * 13, 8, 4, '#ffd21f');
    }
    circle(ctx, cx + sway, fy, 9, '#7a4a12');
    return;
  }
  if (crop.id === 'labu' && stage >= 3) {
    const pr = stage === 4 ? 20 : 13;
    circle(ctx, cx + sway, baseY - pr * 0.7, pr, crop.fruit);
    ctx.strokeStyle = '#d96a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + sway, baseY - pr * 0.7 - pr); ctx.lineTo(cx + sway, baseY - pr * 0.7 - pr - 8); ctx.stroke();
    if (stage === 4) { circle(ctx, cx - pr + sway, baseY - pr * 0.5, pr * 0.8, '#ff9a2e'); }
    return;
  }
  if (stage >= 3) {
    const fruits = stage === 4 ? 5 : 3;
    for (let i = 0; i < fruits; i++) {
      const fx = cx + sway + Math.cos(i * 2.4) * (bushR * 0.55);
      const fy = topY + 4 + Math.sin(i * 2.4) * (bushR * 0.4);
      circle(ctx, fx, fy, stage === 4 ? 6.5 : 4.5, crop.fruit);
      circle(ctx, fx - 2, fy - 2, 2, 'rgba(255,255,255,0.55)');
    }
  }
  if (stage === 4) {
    // Cincin siap panen.
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 18, bushR + 10, bushR * 0.8 + 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const tw = 0.5 + 0.5 * Math.sin(t * 4 + cx);
    ctx.fillStyle = `rgba(255,210,31,${0.5 + tw * 0.5})`;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx - bushR - 6, baseY - bushR - 12);
    ctx.fillText('✦', cx + bushR + 6, baseY - bushR - 6);
  }
}

function drawPlot(ctx, w, index, hover) {
  const plot = w.plots[index];
  const r = plotRect(index);
  const wet = plot.moisture > 40;
  const soil = wet ? PALETTE.soilWet : PALETTE.soil;
  const soilDark = wet ? PALETTE.soilWetDark : PALETTE.soilDark;

  if (!plot.tilled) {
    // Rumput liar + sedikit bayangan bedeng.
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    rr(ctx, r.x + 2, r.y + 3, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = '#69b455';
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#4d8a3a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const gx = r.x + 18 + i * 28;
      ctx.beginPath();
      ctx.moveTo(gx, r.y + r.h - 14); ctx.lineTo(gx + 4, r.y + r.h - 30); ctx.lineTo(gx + 8, r.y + r.h - 14);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = PALETTE.bedEdge;
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = soil;
    rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 9);
    ctx.fill();
    // Alur tanah.
    ctx.strokeStyle = soilDark;
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      const ly = r.y + (r.h / 4) * i;
      ctx.beginPath(); ctx.moveTo(r.x + 12, ly); ctx.lineTo(r.x + r.w - 12, ly); ctx.stroke();
    }
    if (wet) {
      ctx.fillStyle = 'rgba(77,178,255,0.35)';
      rr(ctx, r.x + 8, r.y + r.h - 20, r.w - 16, 8, 4);
      ctx.fill();
    }
  }

  if (plot.weed) {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    for (const [ox, oy] of [[-52, -34], [48, -30], [52, 26], [-48, 30]]) {
      const wx = r.x + r.w / 2 + ox;
      const wy = r.y + r.h / 2 + oy;
      ctx.beginPath();
      ctx.moveTo(wx, wy); ctx.lineTo(wx - 5, wy - 16); ctx.moveTo(wx, wy); ctx.lineTo(wx + 5, wy - 16); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 18);
      ctx.stroke();
    }
  }

  if (plot.crop) {
    const crop = cropById(plot.crop.type);
    const stage = growthStage(plot);
    drawCrop(ctx, r.x + r.w / 2, r.y + r.h - 16, crop, stage, plot.crop.wilted, plot.crop.dead, w.time);
    if (plot.crop.wilted && !plot.crop.dead) {
      text(ctx, 'LAYU — siram!', r.x + r.w / 2, r.y + 16, 12, '#ffb700', 'bold', 'center');
    }
    if (plot.crop.dead) {
      text(ctx, 'MATI', r.x + r.w / 2, r.y + 16, 12, '#e8e0d0', 'bold', 'center');
    }
  }
  if (plot.pest) {
    const px = r.x + r.w / 2 + 34;
    const py = r.y + 22;
    circle(ctx, px, py, 7, '#3a2a18');
    circle(ctx, px - 3, py - 3, 2, '#ff5a4d');
    circle(ctx, px + 3, py - 3, 2, '#ff5a4d');
    text(ctx, '!', px + 12, py, 15, '#d23c2e', 'bold', 'center');
  }
  if (hover === index) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 13);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ---- tukang kebun memegang gayung di bedeng yang disorot ----
function drawGardener(ctx, w, plotIndex) {
  const r = plotRect(plotIndex);
  const gx = r.x + r.w / 2;
  const gy = r.y + r.h + 2;
  const bob = Math.sin(w.time * 2) * 1.5;
  // Bayangan.
  ellipse(ctx, gx, gy + 26, 26, 7, 'rgba(0,0,0,0.18)');
  // Kaki + badan (overall biru).
  ctx.fillStyle = '#3a6fd8';
  rr(ctx, gx - 13, gy - 2 + bob, 26, 26, 8);
  ctx.fill();
  // Kepala + topi jerami.
  circle(ctx, gx, gy - 12 + bob, 12, '#ffcf9e');
  ellipse(ctx, gx, gy - 20 + bob, 20, 6, '#e8c25a');
  ctx.fillStyle = '#c78d12';
  ctx.fillRect(gx - 9, gy - 30 + bob, 18, 8);
  // Lengan memegang gayung ke arah bedeng.
  ctx.strokeStyle = '#ffcf9e';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(gx + 10, gy + 4 + bob); ctx.lineTo(gx + 30, gy - 8 + bob); ctx.stroke();
  // Gayung hijau di tangan.
  ctx.fillStyle = '#2e8b3a';
  rr(ctx, gx + 26, gy - 16 + bob, 26, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#57b25e';
  ctx.fillRect(gx + 26, gy - 20 + bob, 26, 5);
  ctx.strokeStyle = '#2e8b3a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(gx + 50, gy - 12 + bob); ctx.lineTo(gx + 62, gy - 2 + bob); ctx.stroke();
  // Tetesan air saat menyiram.
  if (w.watering) {
    ctx.fillStyle = '#4db2ff';
    for (let i = 0; i < 6; i++) {
      const dx = 34 + i * 7 + Math.sin(w.time * 9 + i) * 3;
      const dy = -2 + ((w.watering.t * 220 + i * 18) % 60);
      circle(ctx, gx + dx, gy + dy, 3, '#4db2ff');
    }
  }
}

// ---- bar atas: judul, koin, kalender musim 28 hari, cuaca, target ----
function drawTopBar(ctx, w) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, TOP_H - 3, VIEW_W, 3);
  text(ctx, '🌱 KEBUN', 16, 24, 24, '#2e8b3a');
  text(ctx, 'EMPAT MUSIM', 16, 48, 13, PALETTE.inkSoft);
  // Koin.
  circle(ctx, 218, 34, 15, PALETTE.gold);
  text(ctx, '¢', 218, 35, 16, '#7a5200', 'bold', 'center');
  text(ctx, `${w.coins}`, 238, 34, 24, PALETTE.ink);
  text(ctx, `target ${GOAL_COINS}`, 238, 54, 11, PALETTE.inkSoft);
  // Kalender musim: 28 sel, 4 musim.
  const calX = 400;
  const calY = 12;
  const cw = 21;
  const ch = 26;
  text(ctx, 'KALENDER MUSIM', calX, 10, 10, PALETTE.inkSoft, 'bold', 'left');
  for (let d = 1; d <= YEAR_DAYS; d++) {
    const s = SEASONS[Math.floor((d - 1) / DAYS_PER_SEASON)];
    const x = calX + (d - 1) * cw;
    ctx.fillStyle = d === w.day ? '#ffffff' : s.color;
    rr(ctx, x, calY + 8, cw - 2, ch, 4);
    ctx.fill();
    ctx.strokeStyle = d === w.day ? '#d23c2e' : s.dark;
    ctx.lineWidth = d === w.day ? 3 : 1;
    rr(ctx, x, calY + 8, cw - 2, ch, 4);
    ctx.stroke();
    text(ctx, `${d}`, x + (cw - 2) / 2, calY + 22, 11, PALETTE.ink, 'bold', 'center');
  }
  for (let i = 0; i < SEASONS.length; i++) {
    const x = calX + i * DAYS_PER_SEASON * cw;
    text(ctx, SEASONS[i].name, x + 2, calY + 46, 10, SEASONS[i].dark, 'bold', 'left');
  }
  // Hari + cuaca.
  const season = seasonOfDay(w.day);
  text(ctx, `Hari ${w.day}/${YEAR_DAYS}`, 1010, 22, 18, PALETTE.ink);
  text(ctx, `Musim ${season.name} • ${w.weather === 'hujan' ? '🌧 Hujan' : '☀️ Cerah'}`, 1010, 44, 13, season.dark);
  // Progres target.
  const p = Math.min(1, w.coins / GOAL_COINS);
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, 1010, 58, 240, 8, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, 1010, 58, 240 * p, 8, 4);
  ctx.fill();
}

// ---- panel kiri: inventaris benih + panen ----
function drawLeftPanel(ctx, w, hover) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 8, TOP_H + 8, LEFT_W - 16, 534, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 8, TOP_H + 8, LEFT_W - 16, 534, 12);
  ctx.stroke();
  let y = TOP_H + 26;
  text(ctx, '🌾 BENIH (klik pilih)', 20, y, 14, PALETTE.ink);
  y += 26;
  for (const crop of CROPS) {
    const selected = w.selectedCrop === crop.id;
    const rowY = y;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf4';
    rr(ctx, 16, rowY, LEFT_W - 32, 56, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#d9a400' : '#e8dcc0';
    ctx.lineWidth = selected ? 3 : 1;
    rr(ctx, 16, rowY, LEFT_W - 32, 56, 8);
    ctx.stroke();
    circle(ctx, 34, rowY + 18, 9, crop.color);
    const fav = crop.season === seasonOfDay(w.day).id;
    text(ctx, fav ? `${crop.name} ★` : crop.name, 50, rowY + 14, 13, PALETTE.ink);
    text(ctx, `${crop.days} hari • ${crop.sell} koin`, 50, rowY + 32, 11, PALETTE.inkSoft);
    text(ctx, `x${w.seeds[crop.id]}`, 50, rowY + 48, 12, PALETTE.ink);
    // Tombol beli.
    ctx.fillStyle = '#2e8b3a';
    rr(ctx, 158, rowY + 30, 34, 20, 5);
    ctx.fill();
    text(ctx, `+${crop.seedCost}¢`, 175, rowY + 41, 11, '#ffffff', 'bold', 'center');
    y += 62;
  }
  y += 6;
  text(ctx, '🧺 PANEN', 20, y, 14, PALETTE.ink);
  y += 24;
  for (const crop of CROPS) {
    text(ctx, `● ${crop.name}`, 20, y, 12, PALETTE.ink);
    text(ctx, `x${w.harvest[crop.id]}`, 150, y, 12, PALETTE.ink, 'bold', 'right');
    y += 20;
  }
  const value = harvestValue(w);
  text(ctx, `Nilai panen: ${value} koin`, 20, y + 4, 12, PALETTE.inkSoft);
  y += 30;
  ctx.fillStyle = value > 0 ? '#d9a400' : '#b9a06a';
  rr(ctx, 16, y, LEFT_W - 32, 34, 8);
  ctx.fill();
  text(ctx, `JUAL PANEN (J)`, 20 + (LEFT_W - 40) / 2, y + 18, 14, '#ffffff', 'bold', 'center');
  y += 48;
  text(ctx, 'Cara main: 1 Cangkul, 2 Tanam,', 20, y, 11, PALETTE.ink);
  text(ctx, '3 Siram, 4 Panen, Spasi: hari.', 20, y + 16, 11, PALETTE.ink);
  text(ctx, 'Siram tiap hari biar tak layu.', 20, y + 32, 11, PALETTE.inkSoft);
}

// ---- toolbelt bawah ----
function drawBottomBar(ctx, w) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, VIEW_H - BOTTOM_H, VIEW_W, BOTTOM_H);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, VIEW_H - BOTTOM_H, VIEW_W, 3);
  let x = GARDEN.x;
  for (const tool of TOOLS) {
    const selected = w.tool === tool.id;
    ctx.fillStyle = selected ? '#2e8b3a' : '#fffdf4';
    rr(ctx, x, VIEW_H - BOTTOM_H + 12, 108, 56, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#1d5c26' : '#d9c48f';
    ctx.lineWidth = selected ? 3 : 1;
    rr(ctx, x, VIEW_H - BOTTOM_H + 12, 108, 56, 10);
    ctx.stroke();
    const icon = { hoe: '⛏', seed: '🌱', water: '🚿', harvest: '🧺', clean: '🧹' }[tool.id];
    text(ctx, `${icon} ${tool.key}`, x + 54, VIEW_H - BOTTOM_H + 28, 15, selected ? '#ffffff' : PALETTE.ink, 'bold', 'center');
    text(ctx, tool.name, x + 54, VIEW_H - BOTTOM_H + 50, 12, selected ? '#ffffff' : PALETTE.ink, 'bold', 'center');
    x += 116;
  }
  // Pesan (dipotong dengan … agar tidak tertutup tombol Akhiri Hari).
  const msgX = GARDEN.x + 600;
  const msgMaxW = 240;
  let msg = w.message;
  ctx.font = `bold 13px ${FONT}`;
  while (msg.length > 4 && ctx.measureText(msg).width > msgMaxW) msg = msg.slice(0, -2);
  if (msg !== w.message) msg = msg.slice(0, -1) + '…';
  text(ctx, msg, msgX, VIEW_H - BOTTOM_H + 30, 13, PALETTE.ink, 'bold', 'left');
  let note = w.weatherNote;
  ctx.font = `bold 12px ${FONT}`;
  while (note.length > 4 && ctx.measureText(note).width > msgMaxW) note = note.slice(0, -2);
  if (note !== w.weatherNote) note = note.slice(0, -1) + '…';
  text(ctx, note, msgX, VIEW_H - BOTTOM_H + 52, 12, '#4d7ea8', 'bold', 'left');
  // Tombol akhiri hari.
  ctx.fillStyle = '#d9a400';
  rr(ctx, 1080, VIEW_H - BOTTOM_H + 12, 180, 56, 10);
  ctx.fill();
  text(ctx, '☀ AKHIRI HARI', 1170, VIEW_H - BOTTOM_H + 32, 16, '#ffffff', 'bold', 'center');
  text(ctx, '(Spasi)', 1170, VIEW_H - BOTTOM_H + 52, 11, '#fff3c4', 'bold', 'center');
}

// ---- hujan ----
function drawRain(ctx, w) {
  ctx.strokeStyle = 'rgba(120,180,255,0.7)';
  ctx.lineWidth = 2;
  for (const d of w.rainDrops) {
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 6, d.y + 18);
    ctx.stroke();
  }
}

// ---- layar judul / jeda / akhir tahun ----
function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(20,40,20,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 330, 150, 620, 380, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  rr(ctx, 330, 150, 620, 380, 18);
  ctx.stroke();
  text(ctx, '🌱 KEBUN EMPAT MUSIM', 640, 205, 36, '#2e8b3a', 'bold', 'center');
  text(ctx, 'Tanam, siram, panen — lewati empat musim dalam 28 hari!', 640, 250, 16, PALETTE.ink, 'bold', 'center');
  text(ctx, 'Tomat cepat panen, Labu bayaran besar, Bunga bersinar di musim Panas.', 640, 278, 14, PALETTE.inkSoft, 'bold', 'center');
  text(ctx, 'Siram tiap hari agar tanaman tidak layu. Kumpulkan 500 koin!', 640, 302, 14, PALETTE.inkSoft, 'bold', 'center');
  text(ctx, 'Mouse: pilih alat & bedeng   •   1-5: alat   •   Q/W/E/R: benih', 640, 340, 13, PALETTE.ink, 'bold', 'center');
  text(ctx, 'B: beli benih   •   J: jual panen   •   Spasi: akhiri hari   •   P: jeda', 640, 364, 13, PALETTE.ink, 'bold', 'center');
  ctx.fillStyle = '#2e8b3a';
  rr(ctx, 490, 400, 300, 56, 12);
  ctx.fill();
  text(ctx, 'MULAI BERKEBUN (Enter)', 640, 429, 18, '#ffffff', 'bold', 'center');
  text(ctx, 'Game asli — art & suara dibuat prosedural, tanpa aset luar.', 640, 490, 12, PALETTE.inkSoft, 'bold', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,40,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '⏸ JEDA', 640, 330, 48, '#ffffff', 'bold', 'center');
  text(ctx, 'Tekan P untuk lanjut', 640, 380, 18, '#ffffff', 'bold', 'center');
}

function drawYearEnd(ctx, w) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 330, 130, 620, 430, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  rr(ctx, 330, 130, 620, 430, 18);
  ctx.stroke();
  if (w.yearEndWin) {
    text(ctx, '🏆 PANEN RAYA!', 640, 190, 40, '#c78d12', 'bold', 'center');
    text(ctx, 'Kamu mencapai target 500 koin — Master Kebun!', 640, 235, 16, PALETTE.ink, 'bold', 'center');
  } else {
    text(ctx, '🍂 MUSIM BERAKHIR', 640, 190, 40, '#8a6d3b', 'bold', 'center');
    text(ctx, `Target 500 koin belum tercapai (${w.coins} koin). Coba lagi!`, 640, 235, 16, PALETTE.ink, 'bold', 'center');
  }
  text(ctx, `Koin akhir: ${w.coins}`, 640, 285, 20, PALETTE.ink, 'bold', 'center');
  text(ctx, `Total panen: ${w.totalHarvested} tanaman`, 640, 318, 18, PALETTE.ink, 'bold', 'center');
  text(ctx, `Total penghasilan: ${w.totalEarned} koin`, 640, 348, 18, PALETTE.ink, 'bold', 'center');
  const rank = w.coins >= 800 ? 'Legenda Kebun' : w.coins >= 500 ? 'Master Kebun' : w.coins >= 250 ? 'Tukang Kebun Andal' : 'Pemula Berkebun';
  text(ctx, `Gelar: ${rank}`, 640, 385, 18, '#2e8b3a', 'bold', 'center');
  ctx.fillStyle = '#2e8b3a';
  rr(ctx, 490, 420, 300, 56, 12);
  ctx.fill();
  text(ctx, 'MAIN LAGI (R)', 640, 449, 18, '#ffffff', 'bold', 'center');
  text(ctx, 'Terima kasih sudah berkebun di Kebun Empat Musim.', 640, 515, 12, PALETTE.inkSoft, 'bold', 'center');
}

// ---- render utama ----
export function render(ctx, w, hoverPlot) {
  drawBackground(ctx, w);
  for (let i = 0; i < w.plots.length; i++) drawPlot(ctx, w, i, hoverPlot);
  // Tukang kebun berdiri di bedeng yang disorot (atau tengah kebun).
  const gardenerPlot = hoverPlot >= 0 ? hoverPlot : (w.gardenerPlot ?? 9);
  drawGardener(ctx, w, gardenerPlot);
  drawRain(ctx, w);
  drawTopBar(ctx, w);
  drawLeftPanel(ctx, w, hoverPlot);
  drawBottomBar(ctx, w);
  if (w.state === STATES.TITLE) drawTitle(ctx, w);
  if (w.state === STATES.PAUSED) drawPaused(ctx);
  if (w.state === STATES.YEAR_END) drawYearEnd(ctx, w);
  // Tooltip bedeng.
  if (hoverPlot >= 0 && w.state === STATES.PLAY) {
    const plot = w.plots[hoverPlot];
    const r = plotRect(hoverPlot);
    let tip = 'Rumput — cangkul dulu (1)';
    if (plot.tilled && !plot.crop) tip = plot.weed ? 'Gulma! Bersihkan (5)' : 'Bedeng gembur — tanam (2)';
    if (plot.crop) {
      const crop = cropById(plot.crop.type);
      tip = `${crop.name} — ${STAGE_NAMES[growthStage(plot)]}${plot.crop.wilted ? ' • LAYU' : ''} • lembap ${Math.round(plot.moisture)}%`;
    }
    const tw = ctx.measureText(tip).width + 24;
    ctx.fillStyle = 'rgba(30,25,15,0.9)';
    rr(ctx, Math.min(r.x, VIEW_W - tw - 8), r.y - 30, tw, 24, 6);
    ctx.fill();
    text(ctx, tip, Math.min(r.x, VIEW_W - tw - 8) + 12, r.y - 18, 12, '#ffffff', 'bold', 'left');
  }
}
