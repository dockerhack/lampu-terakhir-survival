// keeper.js — Pak Darma, the lighthouse keeper: his movement, his dash,
// his hunger and health, and eating a cooked meal (Q).

import { clampToIsland } from './world.js';

const WALK_SPEED = 185;
const DASH_SPEED = 520;
const DASH_TIME = 0.18;
const DASH_COOLDOWN = 1.1;

export function createKeeper() {
  return {
    x: 640, y: 340, // at the lighthouse base
    vx: 0, vy: 0,
    face: 1, // 1 faces right, -1 faces left
    moving: false,
    dashT: 0, dashCd: 0,
    squash: 0, // squash-and-stretch timer after a dash
  };
}

// Move with WASD or the arrow keys; Space dashes. The build menu and
// the fishing cast both freeze movement while they are open.
export function updateKeeper(S, dt, input) {
  const k = S.keeper;
  if (S.buildMenu || S.fishing.state === 'casting' || S.paused) {
    k.vx = 0;
    k.vy = 0;
    k.moving = false;
    return;
  }
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  k.dashCd = Math.max(0, k.dashCd - dt);
  if (input.dash && k.dashCd <= 0 && len > 0) {
    k.dashT = DASH_TIME;
    k.dashCd = DASH_COOLDOWN;
    k.squash = 0.22;
    S.audio.dash();
  }
  let speed = WALK_SPEED;
  if (k.dashT > 0) {
    k.dashT -= dt;
    speed = DASH_SPEED;
  }
  k.vx = mx * speed;
  k.vy = my * speed;
  k.moving = len > 0;
  if (mx !== 0) k.face = mx > 0 ? 1 : -1;
  const next = clampToIsland(k.x + k.vx * dt, k.y + k.vy * dt);
  k.x = next.x;
  k.y = next.y;
  k.squash = Math.max(0, k.squash - dt);
}

// Hunger drains all the time; an empty stomach drains health, and a full
// one lets health grow back slowly during the day.
export function updateVitals(S, dt) {
  S.hunger = Math.max(0, S.hunger - dt * 0.42);
  if (S.hunger <= 0) {
    S.health = Math.max(0, S.health - dt * 2);
  } else if (!S.isNight && S.hunger > 50) {
    S.health = Math.min(100, S.health + dt * 1.5);
  }
  if (S.health <= 0 && S.phase === 'play') {
    S.phase = 'over';
    S.audio.gameOver();
  }
}

// Eat a cooked meal: +40 hunger, +10 health. Q only works with Masakan.
export function eatMeal(S) {
  if (S.inv.masakan <= 0) {
    S.toast = 'Tidak ada Masakan — masak dulu di api unggun (E).';
    S.toastT = 2.5;
    return false;
  }
  S.inv.masakan -= 1;
  S.hunger = Math.min(100, S.hunger + 40);
  S.health = Math.min(100, S.health + 10);
  S.audio.eat();
  S.toast = 'Pak Darma makan. Lapar terobati.';
  S.toastT = 2;
  return true;
}

// Pak Darma: white shirt, straw hat, a lantern in hand. Small but
// distinct, with squash-and-stretch on the dash.
export function drawKeeper(ctx, S) {
  const k = S.keeper;
  const night = S.isNight;
  const bob = k.moving ? Math.sin(S.animTime * 11) * 2 : Math.sin(S.animTime * 2) * 1;
  const sq = k.squash > 0 ? 1 - k.squash * 0.9 : 1;
  ctx.save();
  ctx.translate(k.x, k.y + bob * 0.4);
  ctx.scale(2 - sq > 1.4 ? 1.4 : 2 - sq, sq);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#3d4457';
  ctx.fillRect(-7, 2, 5, 10);
  ctx.fillRect(2, 2, 5, 10);
  // White shirt.
  ctx.fillStyle = night ? '#d8dbe6' : '#f7f5ee';
  ctx.beginPath();
  ctx.roundRect(-11, -14, 22, 18, 5);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -20, 8, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#d9b45c';
  ctx.beginPath();
  ctx.ellipse(0, -25, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -26, 7, Math.PI, 0);
  ctx.fill();
  // Lantern in hand: a warm glow at night.
  const lx = 14 * k.face;
  ctx.fillStyle = '#3d4457';
  ctx.fillRect(lx - 3, -12, 6, 10);
  if (night) {
    const glow = ctx.createRadialGradient(lx, -7, 1, lx, -7, 16);
    glow.addColorStop(0, 'rgba(255,210,110,0.95)');
    glow.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, -7, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(lx - 2, -10, 4, 6);
  ctx.restore();
}
