// main.js — boot + loop 60 Hz Kebun Empat Musim.
// Membaca ?shot= untuk scene screenshot, menghubungkan klik/keys ke dunia,
// dan mengekspos window.__game untuk playtest otomatis.

import { VIEW_W, VIEW_H, TOP_H, LEFT_W, BOTTOM_H, GARDEN, CROPS, TOOLS } from './config.js';
import { makeWorld, STATES, plotAt, useTool, buySeed, sellHarvest, endDay, updateWorld } from './world.js';
import { buildShot } from './shots.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { ensureAudio, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const world = shotName ? buildShot(shotName, seed) : makeWorld(seed);
const input = makeInput(canvas);
window.__game = { world, input };
window.__shotReady = false;

// ---- daerah klik panel ----
function seedRowRect(i) {
  return { x: 16, y: TOP_H + 52 + i * 62, w: LEFT_W - 32, h: 56 };
}
function buyButtonRect(i) {
  return { x: 158, y: TOP_H + 52 + i * 62 + 30, w: 34, h: 20 };
}
function sellButtonRect() {
  const y = TOP_H + 52 + 4 * 62 + 6 + 24 + 4 * 20 + 30;
  return { x: 16, y, w: LEFT_W - 32, h: 34 };
}
function toolRect(i) {
  return { x: GARDEN.x + i * 116, y: VIEW_H - BOTTOM_H + 12, w: 108, h: 56 };
}
function endDayRect() {
  return { x: 1080, y: VIEW_H - BOTTOM_H + 12, w: 180, h: 56 };
}
function startButtonRect() {
  return { x: 490, y: 400, w: 300, h: 56 };
}
function restartButtonRect() {
  return { x: 490, y: 420, w: 300, h: 56 };
}
function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function handleClick(p) {
  ensureAudio();
  if (world.state === STATES.TITLE) {
    if (inside(p, startButtonRect())) {
      world.state = STATES.PLAY;
      sfx.click();
    }
    return;
  }
  if (world.state === STATES.YEAR_END) {
    if (inside(p, restartButtonRect())) {
      const fresh = makeWorld((Date.now() % 100000) | 0);
      Object.keys(world).forEach((k) => delete world[k]);
      Object.assign(world, fresh);
      world.state = STATES.PLAY;
      sfx.click();
    }
    return;
  }
  if (world.state === STATES.PAUSED) return;

  // Panel benih: pilih / beli.
  for (let i = 0; i < CROPS.length; i++) {
    if (inside(p, buyButtonRect(i))) {
      world.selectedCrop = CROPS[i].id;
      buySeed(world, CROPS[i].id);
      return;
    }
    if (inside(p, seedRowRect(i))) {
      world.selectedCrop = CROPS[i].id;
      sfx.click();
      return;
    }
  }
  if (inside(p, sellButtonRect())) {
    sellHarvest(world);
    return;
  }
  // Toolbelt.
  for (let i = 0; i < TOOLS.length; i++) {
    if (inside(p, toolRect(i))) {
      world.tool = TOOLS[i].id;
      sfx.click();
      return;
    }
  }
  if (inside(p, endDayRect())) {
    endDay(world);
    return;
  }
  // Bedeng.
  const plot = plotAt(p.x, p.y);
  if (plot >= 0) useTool(world, plot);
}

function handleKeys() {
  if (input.wasPressed('Enter')) {
    ensureAudio();
    if (world.state === STATES.TITLE) { world.state = STATES.PLAY; sfx.click(); }
    else if (world.state === STATES.YEAR_END) {
      const fresh = makeWorld((Date.now() % 100000) | 0);
      Object.keys(world).forEach((k) => delete world[k]);
      Object.assign(world, fresh);
      world.state = STATES.PLAY;
    }
  }
  if (input.wasPressed('KeyR') && world.state === STATES.YEAR_END) {
    const fresh = makeWorld((Date.now() % 100000) | 0);
    Object.keys(world).forEach((k) => delete world[k]);
    Object.assign(world, fresh);
    world.state = STATES.PLAY;
  }
  if (input.wasPressed('KeyP')) {
    if (world.state === STATES.PLAY) { world.state = STATES.PAUSED; sfx.click(); }
    else if (world.state === STATES.PAUSED) { world.state = STATES.PLAY; sfx.click(); }
  }
  if (input.wasPressed('KeyM')) {
    ensureAudio();
    const m = toggleMute();
    world.message = m ? 'Suara dimatikan (M untuk hidupkan).' : 'Suara dihidupkan.';
  }
  if (world.state !== STATES.PLAY) return;
  const toolKeys = { Digit1: 'hoe', Digit2: 'seed', Digit3: 'water', Digit4: 'harvest', Digit5: 'clean' };
  for (const [code, tool] of Object.entries(toolKeys)) {
    if (input.wasPressed(code)) { world.tool = tool; sfx.click(); }
  }
  const cropKeys = { KeyQ: 'tomat', KeyW: 'wortel', KeyE: 'labu', KeyR: 'bunga' };
  for (const [code, crop] of Object.entries(cropKeys)) {
    if (input.wasPressed(code)) { world.selectedCrop = crop; sfx.click(); }
  }
  if (input.wasPressed('KeyB')) buySeed(world, world.selectedCrop);
  if (input.wasPressed('KeyJ')) sellHarvest(world);
  if (input.wasPressed('Space')) endDay(world);
}

// ---- loop ----
let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  const click = input.consumeClick();
  if (click) handleClick(click);
  if (world.state === STATES.PLAY) updateWorld(world, dt);
  else world.time += dt;
  const hover = plotAt(input.mouseX, input.mouseY);
  render(ctx, world, hover);
  input.endFrame();
  frames++;
  if (frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
