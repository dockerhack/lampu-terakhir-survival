// wraiths.js — the sea wraiths ("hantu laut") and Ratu Laut, the sea
// queen who rises on night 7. They drift in from the dark sea toward the
// lighthouse and the keeper; the beam pushes them back and dissolves them.

import { LIGHTHOUSE, BARIKADE_SPOT } from './world.js';
import { beamCovers } from './lamp.js';

const WRAITH_DISSOLVE_TIME = 3; // seconds held in the beam to dissolve
const BOSS_DISSOLVE_TIME = 8;

export function createWraith(x, y, boss) {
  return {
    x, y,
    boss: !!boss,
    r: boss ? 46 : 20,
    beamTime: 0,
    hitCd: 0,
    wobble: Math.random() * Math.PI * 2,
    speed: boss ? 16 : 24,
  };
}

// How many wraiths a night brings: more as the nights pass, more in a storm.
export function wraithsForNight(day, storm) {
  let n = 2 + day;
  if (storm) n += 2;
  return n;
}

// Spawn points: the dark sea at the canvas edges, away from the jetty.
const SPAWN_EDGES = [
  { x: 60, y: 120 }, { x: 200, y: 660 }, { x: 1220, y: 120 },
  { x: 1100, y: 660 }, { x: 60, y: 360 }, { x: 1220, y: 560 },
];

export function spawnWraith(S, boss) {
  const edge = SPAWN_EDGES[Math.floor(Math.random() * SPAWN_EDGES.length)];
  const w = createWraith(edge.x + (Math.random() * 40 - 20), edge.y + (Math.random() * 30 - 15), boss);
  S.wraiths.push(w);
  S.audio.hiss();
  return w;
}

// Night 7: Ratu Laut rises instead of the first regular wraith.
export function maybeSpawnBoss(S) {
  if (S.day === 7 && !S.bossSpawned) {
    S.bossSpawned = true;
    const boss = spawnWraith(S, true);
    boss.x = 640;
    boss.y = 40;
    S.radioText = 'RATU LAUT BANGKIT! Tahan lampumu padanya, Pak!';
    S.radioT = 6;
    S.audio.boss();
  }
}

// Drift toward the keeper or the lighthouse; the beam pushes back and
// burns; a hit on the keeper costs 15 health and shakes the screen.
export function updateWraiths(S, dt) {
  const stormBoost = S.storm ? 1.25 : 1;
  for (let i = S.wraiths.length - 1; i >= 0; i--) {
    const w = S.wraiths[i];
    w.hitCd = Math.max(0, w.hitCd - dt);
    w.wobble += dt * 2;
    const inBeam = beamCovers(S, w.x, w.y);
    if (inBeam) {
      w.beamTime += dt;
      // The beam shoves the wraith back out to sea.
      const dx = w.x - LIGHTHOUSE.x;
      const dy = w.y - LIGHTHOUSE.y;
      const d = Math.hypot(dx, dy) || 1;
      w.x += (dx / d) * 46 * dt;
      w.y += (dy / d) * 46 * dt;
      if (Math.random() < dt * 6) S.particles.wisp(w.x, w.y);
      const limit = w.boss ? BOSS_DISSOLVE_TIME : WRAITH_DISSOLVE_TIME;
      if (w.beamTime >= limit) {
        dissolveWraith(S, i);
        continue;
      }
    } else {
      w.beamTime = Math.max(0, w.beamTime - dt * 0.5);
    }
    // Pick the nearer target: the keeper, or the lighthouse itself.
    const dk = Math.hypot(S.keeper.x - w.x, S.keeper.y - w.y);
    const dl = Math.hypot(LIGHTHOUSE.x - w.x, LIGHTHOUSE.y - w.y);
    const tx = dk < dl ? S.keeper.x : LIGHTHOUSE.x;
    const ty = dk < dl ? S.keeper.y : LIGHTHOUSE.y;
    let sp = w.speed * stormBoost * (0.9 + 0.2 * Math.sin(w.wobble));
    // The coral barricade slows wraiths that cross it.
    if (S.built.barikade) {
      const db = Math.hypot(BARIKADE_SPOT.x - w.x, BARIKADE_SPOT.y - w.y);
      if (db < 70) sp *= 0.5;
    }
    const dx = tx - w.x;
    const dy = ty - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.x += (dx / d) * sp * dt;
    w.y += (dy / d) * sp * dt;
    // A wraith that reaches the keeper hits him.
    if (dk < 30 && w.hitCd <= 0) {
      S.health = Math.max(0, S.health - 15);
      S.shake = 0.5;
      w.hitCd = 2;
      const kx = S.keeper.x - w.x;
      const ky = S.keeper.y - w.y;
      const kd = Math.hypot(kx, ky) || 1;
      w.x -= (kx / kd) * 120;
      w.y -= (ky / kd) * 120;
      S.audio.hit();
    }
    // A wraith that reaches the lighthouse gnaws at the lamp.
    if (dl < 70) {
      S.lamp.condition = Math.max(0, S.lamp.condition - 1.5 * dt);
    }
  }
}

// A dissolved wraith becomes wisps and counts toward the score. The boss
// splits into three wraiths when the beam finally takes her.
export function dissolveWraith(S, index) {
  const w = S.wraiths[index];
  S.wraiths.splice(index, 1);
  S.repelled += 1;
  S.score += w.boss ? 100 : 25;
  for (let i = 0; i < 10; i++) S.particles.wisp(w.x, w.y);
  S.audio.dissolve();
  if (w.boss) {
    S.radioText = 'Ratu Laut pecah menjadi tiga hantu kecil!';
    S.radioT = 4;
    for (let i = 0; i < 3; i++) {
      spawnWraith(S, false);
      const nw = S.wraiths[S.wraiths.length - 1];
      nw.x = w.x + (i - 1) * 60;
      nw.y = w.y + 40;
    }
  }
}

// Dawn dissolves every wraith still on the island.
export function dissolveAllWraiths(S) {
  for (const w of S.wraiths) {
    for (let i = 0; i < 6; i++) S.particles.wisp(w.x, w.y);
  }
  S.wraiths.length = 0;
}

// Pale blue-green wisps with hollow eyes — readable even in the dark.
export function drawWraiths(ctx, S) {
  for (const w of S.wraiths) {
    const inBeam = beamCovers(S, w.x, w.y);
    const flicker = 0.75 + Math.sin(S.animTime * 6 + w.wobble) * 0.25;
    const glow = ctx.createRadialGradient(w.x, w.y, 2, w.x, w.y, w.r * 1.8);
    glow.addColorStop(0, `rgba(150, 230, 210, ${0.55 * flicker})`);
    glow.addColorStop(1, 'rgba(150, 230, 210, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r * 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Wisp body.
    ctx.fillStyle = inBeam ? 'rgba(220, 250, 240, 0.95)' : `rgba(170, 225, 205, ${0.85 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 0.7, w.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x - w.r * 0.7, w.y);
    ctx.quadraticCurveTo(w.x - w.r * 0.3, w.y + w.r * 1.5, w.x, w.y + w.r * 1.3);
    ctx.quadraticCurveTo(w.x + w.r * 0.3, w.y + w.r * 1.5, w.x + w.r * 0.7, w.y);
    ctx.closePath();
    ctx.fill();
    // Hollow eyes.
    ctx.fillStyle = '#0b1026';
    const er = w.boss ? 6 : 4;
    ctx.beginPath();
    ctx.arc(w.x - w.r * 0.28, w.y - w.r * 0.25, er, 0, Math.PI * 2);
    ctx.arc(w.x + w.r * 0.28, w.y - w.r * 0.25, er, 0, Math.PI * 2);
    ctx.fill();
    if (w.boss) {
      // Ratu Laut wears a crown of foam.
      ctx.fillStyle = '#e8f4ff';
      ctx.beginPath();
      ctx.moveTo(w.x - 22, w.y - w.r * 0.8);
      ctx.lineTo(w.x - 11, w.y - w.r * 1.25);
      ctx.lineTo(w.x, w.y - w.r * 0.85);
      ctx.lineTo(w.x + 11, w.y - w.r * 1.25);
      ctx.lineTo(w.x + 22, w.y - w.r * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    // Beam-burn progress ring: the player sees the dissolve coming.
    if (inBeam) {
      const limit = w.boss ? BOSS_DISSOLVE_TIME : WRAITH_DISSOLVE_TIME;
      const frac = Math.min(1, w.beamTime / limit);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r + 10, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  }
}
