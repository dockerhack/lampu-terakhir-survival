// main.js — boot, the game loop, the state machine (title / day / night
// / win / game-over), input, and the ?scene= staging hook the screenshots
// use. Every other module does one job; this file wires them together.

import {
  VIEW_W, VIEW_H, DAY_LEN, CYCLE_LEN, isStormNight,
  drawWorld,
} from './world.js';
import { createInventory } from './inventory.js';
import { createKeeper, updateKeeper, updateVitals, eatMeal, drawKeeper } from './keeper.js';
import { createLamp, updateLamp, drawBeam, drawNightDarkness, beamRange } from './lamp.js';
import { wraithsForNight, spawnWraith, maybeSpawnBoss, updateWraiths, dissolveAllWraiths, drawWraiths } from './wraiths.js';
import { initDayNodes, nearestInteractable, doInteract, updateFishing, updateCooking, drawNodes } from './gather.js';
import { tryBuild, drawBuildMenu } from './crafting.js';
import { drawHud } from './hud.js';
import { makeAudio } from './audio.js';
import { makeParticles } from './particles.js';
import { drawTitle, drawWin, drawGameOver } from './screens.js';
import { dawnCallFor, sayRadio, updateRadio } from './radio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// Offscreen canvas for the night-darkness mask (holes cut where light falls).
const maskCanvas = document.createElement('canvas');
maskCanvas.width = VIEW_W;
maskCanvas.height = VIEW_H;

// Best result, kept locally only: nights survived.
function loadBest() {
  try {
    return Number(window.localStorage.getItem('lampu-terakhir-best') || 0) || 0;
  } catch {
    return 0;
  }
}
function saveBest(n) {
  try {
    window.localStorage.setItem('lampu-terakhir-best', String(n));
  } catch {
    // Local storage may be unavailable; the game plays on regardless.
  }
}

// A fresh game: day 1, morning, the lamp full of oil, the island quiet.
function createState() {
  const S = {
    phase: 'title', // title | play | win | over
    day: 1,
    timeInCycle: 0,
    isNight: false,
    storm: false,
    keeper: createKeeper(),
    inv: createInventory(),
    lamp: createLamp(),
    wraiths: [],
    nodes: { driftwood: [], barrels: [] },
    fishing: { state: 'idle', t: 0 },
    cooking: { t: 0 },
    built: { rakit: false, barikade: false },
    health: 100,
    hunger: 100,
    score: 0,
    repelled: 0,
    cooked: 0,
    gathered: 0,
    bossSpawned: false,
    spawnLeft: 0,
    spawnTimer: 0,
    radioText: '',
    radioT: 0,
    toast: '',
    toastT: 0,
    prompt: '',
    buildMenu: false,
    paused: false,
    shake: 0,
    animTime: 0,
    boatX: 900,
    best: loadBest(),
    frozen: false, // ?scene= staging: render a state, do not advance it
    mouse: { x: 640, y: 200 },
    audio: makeAudio(),
    particles: makeParticles(),
  };
  S.particles.list = S.particles.list || [];
  initDayNodes(S);
  return S;
}

let S = createState();

function startGame() {
  S = createState();
  S.phase = 'play';
  sayRadio(S, 'Selamat pagi, Pak Darma. Tujuh malam menantimu. KM Cahaya datang fajar hari ke-8.', 7);
  S.audio.wake();
  S.audio.dawn();
}

function restart() {
  startGame();
}

// ------------------------------------------------------------- the day/night cycle

function onNightStart() {
  S.isNight = true;
  S.spawnLeft = wraithsForNight(S.day, S.storm);
  S.spawnTimer = 2;
  maybeSpawnBoss(S);
  sayRadio(S, `Malam ${S.day} — jaga lampumu, Pak. Hantu laut datang dari gelap.`, 5);
}

function onDawn() {
  S.timeInCycle = 0;
  S.day += 1;
  S.isNight = false;
  dissolveAllWraiths(S);
  initDayNodes(S);
  S.fishing.state = 'idle';
  S.cooking.t = 0;
  S.bossSpawned = false;
  if (S.day > 7) {
    // Dawn after night 7: the rescue boat arrives. The player won.
    S.phase = 'win';
    S.score += Math.floor(S.inv.minyak) * 5;
    S.audio.win();
    S.audio.setHum(false);
    if (S.best < 7) saveBest(7);
    S.best = Math.max(S.best, 7);
    return;
  }
  S.storm = isStormNight(S.day);
  S.score += 100;
  sayRadio(S, dawnCallFor(S.day), 8);
  S.audio.dawn();
  if (S.built.rakit) {
    S.inv.masakan += 1;
    S.toast = 'Rakit penjemur: +1 Masakan kering.';
    S.toastT = 3;
  }
  if (S.best < S.day - 1) {
    saveBest(S.day - 1);
    S.best = S.day - 1;
  }
}

// ------------------------------------------------------------- update

function update(dt) {
  S.animTime += dt;
  if (S.toastT > 0) S.toastT -= dt;
  updateRadio(S, dt);
  if (S.phase === 'win') {
    S.boatX = Math.min(760, S.boatX - dt * 12);
    return;
  }
  if (S.phase !== 'play' || S.paused || S.frozen) {
    // A staged scene does not advance, but its rain, embers and moths
    // still move so the screenshot reads alive.
    if (S.frozen && S.phase === 'play') S.particles.update(dt, S);
    return;
  }

  const wasNight = S.isNight;
  S.timeInCycle += dt;
  S.isNight = S.timeInCycle >= DAY_LEN;
  if (S.isNight && !wasNight) onNightStart();
  if (S.timeInCycle >= CYCLE_LEN) {
    onDawn();
    if (S.phase !== 'play') return;
  }

  updateKeeper(S, dt, input);
  updateVitals(S, dt);
  if (S.phase !== 'play') return;
  updateLamp(S, dt);
  updateFishing(S, dt);
  updateCooking(S, dt);
  S.audio.setHum(S.lamp.beamOn);

  // Wraith spawns, a few seconds apart through the night.
  if (S.isNight && S.spawnLeft > 0) {
    S.spawnTimer -= dt;
    if (S.spawnTimer <= 0) {
      spawnWraith(S, false);
      S.spawnLeft -= 1;
      S.spawnTimer = 5;
    }
  }
  updateWraiths(S, dt);
  if (S.phase !== 'play') return;

  S.particles.update(dt, S);
  S.shake = Math.max(0, S.shake - dt);

  // The interaction prompt follows whatever is nearest to the keeper.
  const it = nearestInteractable(S);
  S.prompt = it ? it.label : '';
}

// ------------------------------------------------------------- render

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (S.phase === 'title') {
    drawTitle(ctx, S);
    return;
  }
  if (S.phase === 'win') {
    drawWin(ctx, S);
    return;
  }
  if (S.phase === 'over') {
    drawGameOver(ctx, S);
    return;
  }
  ctx.save();
  if (S.shake > 0) {
    const m = S.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawWorld(ctx, S);
  drawNodes(ctx, S);
  if (S.isNight) drawBeam(ctx, S);
  if (S.isNight) drawNightDarkness(ctx, S, maskCanvas);
  drawWraiths(ctx, S);
  drawKeeper(ctx, S);
  S.particles.draw(ctx);
  ctx.restore();
  drawHud(ctx, S);
  if (S.buildMenu) drawBuildMenu(ctx, S);
}

// ------------------------------------------------------------- input

const input = {
  left: false, right: false, up: false, down: false, dash: false,
};

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

window.addEventListener('keydown', (e) => {
  S.audio.wake();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'arrowleft' || k === 'a') input.left = true;
  if (k === 'arrowright' || k === 'd') input.right = true;
  if (k === 'arrowup' || k === 'w') input.up = true;
  if (k === 'arrowdown' || k === 's') input.down = true;
  if (k === ' ') input.dash = true;
  if (e.repeat) return;
  if (k === 'enter' && S.phase === 'title') startGame();
  if (k === 'r' && (S.phase === 'win' || S.phase === 'over')) restart();
  if (k === 'm') {
    S.audio.muted = !S.audio.muted;
    S.audio.setHum(false);
  }
  if (S.phase !== 'play') return;
  if (k === 'p') S.paused = !S.paused;
  if (S.paused) return;
  if (k === 'e') doInteract(S);
  if (k === 'q') eatMeal(S);
  if (k === 'b' || k === 'escape') S.buildMenu = !S.buildMenu;
  if (S.buildMenu && ['1', '2', '3', '4'].includes(k)) tryBuild(S, k);
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') input.left = false;
  if (k === 'arrowright' || k === 'd') input.right = false;
  if (k === 'arrowup' || k === 'w') input.up = false;
  if (k === 'arrowdown' || k === 's') input.down = false;
  if (k === ' ') input.dash = false;
});

canvas.addEventListener('mousemove', (e) => {
  S.mouse = canvasPos(e);
});
canvas.addEventListener('click', (e) => {
  S.audio.wake();
  S.mouse = canvasPos(e);
  if (S.phase === 'title') startGame();
});

// ------------------------------------------------------------- ?scene= staging

// The screenshots stage a real state of the real game: title, a day of
// gathering, a night of defence, or the dawn win screen. Staging changes
// nothing about normal play — without the parameter the game starts at
// the title screen and plays from day 1.
function stageScene(scene) {
  if (scene === 'day') {
    S = createState();
    S.phase = 'play';
    S.day = 1;
    S.timeInCycle = 24; // midday
    S.keeper.x = 1120;
    S.keeper.y = 415;
    S.fishing.state = 'waiting';
    S.fishing.t = 3;
    S.inv.kayu = 6;
    S.inv.minyak = 8;
    S.inv.ikan = 2;
    S.inv.masakan = 1;
    S.built.rakit = true;
    S.frozen = true;
  } else if (scene === 'night') {
    S = createState();
    S.phase = 'play';
    S.day = 3;
    S.timeInCycle = 78; // deep night
    S.isNight = true;
    S.keeper.x = 640;
    S.keeper.y = 330;
    S.inv.kayu = 5;
    S.inv.minyak = 7;
    S.inv.ikan = 1;
    S.inv.masakan = 2;
    S.lamp.condition = 82;
    S.lamp.beamOn = true;
    S.lamp.beamAngle = 2.34; // aimed at the wraith on the left
    S.wraiths.push({ x: 300, y: 480, boss: false, r: 20, beamTime: 2.1, hitCd: 0, wobble: 1.2, speed: 24 });
    S.wraiths.push({ x: 1080, y: 560, boss: false, r: 20, beamTime: 0, hitCd: 0, wobble: 2.6, speed: 24 });
    S.wraiths.push({ x: 180, y: 180, boss: false, r: 20, beamTime: 0, hitCd: 0, wobble: 0.4, speed: 24 });
    S.repelled = 4;
    S.frozen = true;
  } else if (scene === 'storm') {
    S = createState();
    S.phase = 'play';
    S.day = 6;
    S.timeInCycle = 82;
    S.isNight = true;
    S.storm = true;
    S.keeper.x = 660;
    S.keeper.y = 330;
    S.inv.kayu = 3;
    S.inv.minyak = 5;
    S.inv.ikan = 0;
    S.inv.masakan = 1;
    S.lamp.condition = 64;
    S.lamp.beamOn = true;
    S.lamp.beamAngle = 0.8; // aimed at the wraith on the right
    S.wraiths.push({ x: 880, y: 380, boss: false, r: 20, beamTime: 2.6, hitCd: 0, wobble: 0.9, speed: 30 });
    S.wraiths.push({ x: 240, y: 600, boss: false, r: 20, beamTime: 0, hitCd: 0, wobble: 3.1, speed: 30 });
    S.built.barikade = true;
    S.repelled = 11;
    S.frozen = true;
  } else if (scene === 'end') {
    S = createState();
    S.phase = 'win';
    S.day = 8;
    S.inv.minyak = 6;
    S.repelled = 19;
    S.cooked = 5;
    S.score = 700 + 19 * 25 + 5 * 10 + 6 * 5;
    S.boatX = 760;
    S.frozen = true;
  }
  // 'title' (or anything else) leaves the title screen as it is.
}

// ------------------------------------------------------------- loop

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
stageScene(params.get('scene'));
requestAnimationFrame(frame);

// A small handle for the play-test: the real state, readable live.
window.__lampu = {
  state() {
    return {
      phase: S.phase, day: S.day, timeInCycle: S.timeInCycle,
      isNight: S.isNight, storm: S.storm,
      x: S.keeper.x, y: S.keeper.y,
      health: S.health, hunger: S.hunger,
      inv: { ...S.inv }, lamp: { ...S.lamp },
      wraiths: S.wraiths.length, repelled: S.repelled,
      wraithPos: S.wraiths.map((w) => ({ x: Math.round(w.x), y: Math.round(w.y), boss: w.boss })),
      cooked: S.cooked, score: S.score,
      fishing: S.fishing.state, cooking: S.cooking.t,
      prompt: S.prompt, radio: S.radioText,
    };
  },
};
