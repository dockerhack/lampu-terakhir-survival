// world.js — the island of Pulau Karang Api: its layout, the day/night
// cycle, the clock, the weather, and drawing the island itself. Nothing
// here knows about the player or the wraiths; it only knows the place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The island is one ellipse seen whole: sand ring outside, grass inside.
export const ISLAND = { cx: 640, cy: 405, rx: 505, ry: 255 };
export const BEACH = { cx: 640, cy: 405, rx: 545, ry: 288 };

// Fixed places on the island. The lighthouse stands centre-north; the
// jetty reaches east into the sea; the campfire sits near the lighthouse.
export const LIGHTHOUSE = { x: 640, y: 250 };
export const LAMP_TOP = { x: 640, y: 132 };
export const CAMPFIRE = { x: 540, y: 350 };
export const JETTY = { x0: 985, y: 415, x1: 1175, y: 415 };
export const FISH_SPOT = { x: 1150, y: 415 };
export const RAKIT_SPOT = { x: 478, y: 392 };
export const BARIKADE_SPOT = { x: 885, y: 480 };

// A full day-night cycle is 100 seconds of play: 60 of day, 40 of night.
export const DAY_LEN = 60;
export const NIGHT_LEN = 40;
export const CYCLE_LEN = DAY_LEN + NIGHT_LEN;

// Nights 3 and 6 are storms: rain, a shorter beam, faster wraiths.
export const STORM_NIGHTS = [3, 6];

export function isStormNight(day) {
  return STORM_NIGHTS.includes(day);
}

export function isNightAt(timeInCycle) {
  return timeInCycle >= DAY_LEN;
}

// The in-game clock: day runs 06:00-18:00, night 18:00-06:00.
export function clockLabel(timeInCycle) {
  let hours;
  if (timeInCycle < DAY_LEN) hours = 6 + (timeInCycle / DAY_LEN) * 12;
  else hours = 18 + ((timeInCycle - DAY_LEN) / NIGHT_LEN) * 12;
  hours = hours % 24;
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// Palm trees and rocks, placed once so the island reads the same every run.
const PALMS = [
  { x: 250, y: 330, s: 1.0 }, { x: 300, y: 520, s: 0.85 }, { x: 430, y: 560, s: 1.1 },
  { x: 760, y: 540, s: 0.95 }, { x: 900, y: 300, s: 1.0 }, { x: 1010, y: 520, s: 0.8 },
  { x: 180, y: 430, s: 0.9 }, { x: 1080, y: 330, s: 0.9 },
];
const ROCKS = [
  { x: 350, y: 300, r: 16 }, { x: 830, y: 330, r: 13 }, { x: 700, y: 580, r: 18 },
  { x: 470, y: 470, r: 11 }, { x: 980, y: 470, r: 14 },
];

// Keep a point inside the walkable island (grass + beach), outside the
// lighthouse's stone base. The jetty is checked first: it sticks out
// past the island's ellipse, so the ellipse clamp must not pull the
// keeper off the planks.
export function clampToIsland(x, y) {
  // The jetty is walkable: a plank strip east of the island.
  if (y > JETTY.y - 14 && y < JETTY.y + 14 && x > JETTY.x0 - 10 && x <= JETTY.x1 + 6) {
    return { x: Math.min(x, JETTY.x1 + 6), y };
  }
  const dx = (x - ISLAND.cx) / (ISLAND.rx - 8);
  const dy = (y - ISLAND.cy) / (ISLAND.ry - 8);
  const d = dx * dx + dy * dy;
  if (d > 1) {
    const s = 1 / Math.sqrt(d);
    x = ISLAND.cx + dx * s * (ISLAND.rx - 8);
    y = ISLAND.cy + dy * s * (ISLAND.ry - 8);
  }
  const lx = x - LIGHTHOUSE.x;
  const ly = y - LIGHTHOUSE.y;
  const ld = Math.sqrt(lx * lx + ly * ly);
  if (ld < 46 && ld > 0.01) {
    x = LIGHTHOUSE.x + (lx / ld) * 46;
    y = LIGHTHOUSE.y + (ly / ld) * 46;
  }
  return { x, y };
}

function drawPalm(ctx, p, night) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s);
  ctx.strokeStyle = night ? '#5a4632' : '#7a5a34';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -28, 14, -44);
  ctx.stroke();
  ctx.fillStyle = night ? '#1d4d33' : '#2e7d4f';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    ctx.beginPath();
    ctx.moveTo(14, -44);
    ctx.quadraticCurveTo(14 + Math.cos(a) * 26, -44 + Math.sin(a) * 20 - 8, 14 + Math.cos(a) * 42, -44 + Math.sin(a) * 30 + 10);
    ctx.quadraticCurveTo(14 + Math.cos(a) * 22, -44 + Math.sin(a) * 16 + 4, 14, -44);
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, r, night) {
  ctx.fillStyle = night ? '#3a3f52' : '#8d93a5';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, r.r, r.r * 0.7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#2c3040' : '#6e7488';
  ctx.beginPath();
  ctx.ellipse(r.x - r.r * 0.25, r.y - r.r * 0.2, r.r * 0.55, r.r * 0.35, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

// Draw the sea, the island, the lighthouse, the jetty and the campfire.
// `night` picks the palette; the beam and the darkness come later.
export function drawWorld(ctx, S) {
  const night = S.isNight;
  // Sea.
  const sea = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (night) {
    sea.addColorStop(0, '#0a0e28');
    sea.addColorStop(1, '#101838');
  } else {
    sea.addColorStop(0, '#3ec6d8');
    sea.addColorStop(1, '#1d8fb0');
  }
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun or moon.
  if (!night) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1120, 90, 52, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(1120, 90, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9d2f2';
    ctx.beginPath();
    ctx.arc(1112, 84, 6, 0, Math.PI * 2);
    ctx.arc(1128, 96, 4, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 173) % 1280;
      const sy = (i * 97) % 200;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Gentle wave rings around the island.
  ctx.strokeStyle = night ? 'rgba(160,190,255,0.18)' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(BEACH.cx, BEACH.cy, BEACH.rx + 18 + i * 16, BEACH.ry + 12 + i * 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sand ring, then grass interior.
  ctx.fillStyle = night ? '#8a7a58' : '#e8cf96';
  ctx.beginPath();
  ctx.ellipse(BEACH.cx, BEACH.cy, BEACH.rx, BEACH.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#2c4a2e' : '#69b455';
  ctx.beginPath();
  ctx.ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts.
  ctx.fillStyle = night ? '#243d26' : '#57a047';
  for (let i = 0; i < 40; i++) {
    const gx = 200 + ((i * 211) % 880);
    const gy = 260 + ((i * 137) % 280);
    ctx.fillRect(gx, gy, 5, 3);
  }

  for (const r of ROCKS) drawRock(ctx, r, night);
  for (const p of PALMS) drawPalm(ctx, p, night);

  drawJetty(ctx, S);
  drawCampfire(ctx, S);
  drawBuilt(ctx, S);
  drawLighthouse(ctx, S);
}

function drawJetty(ctx, S) {
  const night = S.isNight;
  ctx.fillStyle = night ? '#4a3826' : '#8a6a42';
  ctx.fillRect(JETTY.x0 - 6, JETTY.y - 12, JETTY.x1 - JETTY.x0 + 12, 24);
  ctx.strokeStyle = night ? '#33261a' : '#6b4f2e';
  ctx.lineWidth = 2;
  for (let x = JETTY.x0; x < JETTY.x1; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, JETTY.y - 12);
    ctx.lineTo(x, JETTY.y + 12);
    ctx.stroke();
  }
  // Jetty posts.
  ctx.fillStyle = night ? '#3a2c1e' : '#6b4f2e';
  ctx.fillRect(JETTY.x1 - 4, JETTY.y - 20, 8, 40);
  ctx.fillRect(JETTY.x0 + 2, JETTY.y - 18, 8, 36);
}

function drawCampfire(ctx, S) {
  const night = S.isNight;
  const flick = 1 + Math.sin(S.animTime * 9) * 0.12;
  // Stone ring.
  ctx.fillStyle = night ? '#3a3f52' : '#8d93a5';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(CAMPFIRE.x + Math.cos(a) * 22, CAMPFIRE.y + Math.sin(a) * 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(CAMPFIRE.x - 12, CAMPFIRE.y + 6);
  ctx.lineTo(CAMPFIRE.x + 12, CAMPFIRE.y - 4);
  ctx.moveTo(CAMPFIRE.x + 12, CAMPFIRE.y + 6);
  ctx.lineTo(CAMPFIRE.x - 12, CAMPFIRE.y - 4);
  ctx.stroke();
  // Flame.
  const fh = 26 * flick;
  const grad = ctx.createRadialGradient(CAMPFIRE.x, CAMPFIRE.y - 8, 2, CAMPFIRE.x, CAMPFIRE.y - 8, 26);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.5, '#ff9a3d');
  grad.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(CAMPFIRE.x, CAMPFIRE.y - 8, 16, fh, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm glow at night.
  if (night) {
    const glow = ctx.createRadialGradient(CAMPFIRE.x, CAMPFIRE.y, 4, CAMPFIRE.x, CAMPFIRE.y, 90);
    glow.addColorStop(0, 'rgba(255,170,80,0.35)');
    glow.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CAMPFIRE.x, CAMPFIRE.y, 90, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Things the player built: the fish-drying rack and the coral barricade.
function drawBuilt(ctx, S) {
  const night = S.isNight;
  if (S.built.rakit) {
    ctx.strokeStyle = night ? '#4a3826' : '#8a6a42';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(RAKIT_SPOT.x - 22, RAKIT_SPOT.y + 12);
    ctx.lineTo(RAKIT_SPOT.x - 22, RAKIT_SPOT.y - 16);
    ctx.moveTo(RAKIT_SPOT.x + 22, RAKIT_SPOT.y + 12);
    ctx.lineTo(RAKIT_SPOT.x + 22, RAKIT_SPOT.y - 16);
    ctx.moveTo(RAKIT_SPOT.x - 24, RAKIT_SPOT.y - 8);
    ctx.lineTo(RAKIT_SPOT.x + 24, RAKIT_SPOT.y - 8);
    ctx.stroke();
    // Fish drying on the rack.
    ctx.fillStyle = night ? '#7a8a9a' : '#9fb4c8';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(RAKIT_SPOT.x + i * 15, RAKIT_SPOT.y - 2, 8, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (S.built.barikade) {
    ctx.fillStyle = night ? '#4a4f63' : '#9aa0b5';
    for (let i = 0; i < 5; i++) {
      const bx = BARIKADE_SPOT.x - 40 + i * 20;
      ctx.beginPath();
      ctx.moveTo(bx, BARIKADE_SPOT.y + 14);
      ctx.lineTo(bx + 8, BARIKADE_SPOT.y - 16 - (i % 2) * 6);
      ctx.lineTo(bx + 16, BARIKADE_SPOT.y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawLighthouse(ctx, S) {
  const night = S.isNight;
  const x = LIGHTHOUSE.x;
  const y = LIGHTHOUSE.y;
  // Stone base.
  ctx.fillStyle = night ? '#5c5f70' : '#b9bcc9';
  ctx.beginPath();
  ctx.ellipse(x, y + 58, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tower: white bands with a red band, hand-painted flat colours.
  ctx.fillStyle = night ? '#c9cdd9' : '#f4f1e6';
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 56);
  ctx.lineTo(x - 18, y - 78);
  ctx.lineTo(x + 18, y - 78);
  ctx.lineTo(x + 30, y + 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? '#a33d3d' : '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 25, y + 6);
  ctx.lineTo(x - 21, y - 34);
  ctx.lineTo(x + 21, y - 34);
  ctx.lineTo(x + 25, y + 6);
  ctx.closePath();
  ctx.fill();
  // Gallery + lamp room.
  ctx.fillStyle = night ? '#2e3242' : '#3d4457';
  ctx.fillRect(x - 26, y - 84, 52, 8);
  const lampOn = S.lamp.beamOn;
  const glow = ctx.createRadialGradient(x, y - 98, 2, x, y - 98, lampOn ? 46 : 22);
  if (lampOn) {
    glow.addColorStop(0, '#fff6c8');
    glow.addColorStop(0.4, '#ffd76a');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
  } else {
    glow.addColorStop(0, '#8a8fa3');
    glow.addColorStop(1, 'rgba(138,143,163,0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 98, lampOn ? 46 : 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lampOn ? '#ffe9a0' : '#6a6f82';
  ctx.fillRect(x - 14, y - 112, 28, 26);
  ctx.fillStyle = night ? '#2e3242' : '#3d4457';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 112);
  ctx.lineTo(x, y - 128);
  ctx.lineTo(x + 18, y - 112);
  ctx.closePath();
  ctx.fill();
  // Wrench icon when the lamp needs repair.
  if (S.lamp.condition < 55) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔧', x + 44, y - 60);
  }
}
