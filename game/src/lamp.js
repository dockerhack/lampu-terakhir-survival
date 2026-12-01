// lamp.js — the lighthouse lamp: the beam Pak Darma aims with the mouse,
// the oil it drinks while it burns, and the lamp's condition. Light is
// life here: the beam is the shelter, the weapon and the fuel drain.

import { LAMP_TOP, isStormNight } from './world.js';

const BEAM_RANGE = 520;
const BEAM_HALF_ANGLE = 0.17;
const WIDE_HALF_ANGLE = 0.26;
const OIL_DRAIN_PER_SEC = 0.12; // ~5 litres a night
const CONDITION_DECAY_PER_SEC = 0.15;

export function createLamp() {
  return {
    condition: 100,
    beamOn: false,
    beamAngle: -Math.PI / 2, // starts pointing up, out to sea
    wide: false,
  };
}

export function beamRange(S) {
  const base = BEAM_RANGE * (S.storm ? 0.7 : 1);
  return base;
}

export function beamHalfAngle(S) {
  return S.lamp.wide ? WIDE_HALF_ANGLE : BEAM_HALF_ANGLE;
}

// Aim the beam at the mouse; at night the lamp burns while it has oil
// and a working lamp, and drinks oil as it burns.
export function updateLamp(S, dt) {
  const lamp = S.lamp;
  const dx = S.mouse.x - LAMP_TOP.x;
  const dy = S.mouse.y - LAMP_TOP.y;
  if (dx !== 0 || dy !== 0) lamp.beamAngle = Math.atan2(dy, dx);
  const canBurn = S.isNight && S.inv.minyak > 0;
  void canBurn;
  lamp.beamOn = S.isNight && S.inv.minyak > 0 && lamp.condition > 0;
  if (lamp.beamOn) {
    S.inv.minyak = Math.max(0, S.inv.minyak - OIL_DRAIN_PER_SEC * dt);
    lamp.condition = Math.max(0, lamp.condition - CONDITION_DECAY_PER_SEC * dt);
    if (S.inv.minyak <= 0 || lamp.condition <= 0) lamp.beamOn = false;
  }
}

// Is a point inside the beam cone? The wraiths ask this every frame.
export function beamCovers(S, x, y) {
  if (!S.lamp.beamOn) return false;
  const dx = x - LAMP_TOP.x;
  const dy = y - LAMP_TOP.y;
  const dist = Math.hypot(dx, dy);
  if (dist > beamRange(S)) return false;
  let diff = Math.atan2(dy, dx) - S.lamp.beamAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < beamHalfAngle(S) + 0.06;
}

// Repair the lamp at the lighthouse: 2 Kayu + 1 Minyak, +45 condition.
export function repairLamp(S) {
  if (S.lamp.condition >= 100) {
    S.toast = 'Lampu sudah prima.';
    S.toastT = 2;
    return false;
  }
  if (S.inv.kayu < 2 || S.inv.minyak < 1) {
    S.toast = 'Perbaiki lampu butuh 2 Kayu + 1 Minyak.';
    S.toastT = 2.5;
    return false;
  }
  S.inv.kayu -= 2;
  S.inv.minyak -= 1;
  S.lamp.condition = Math.min(100, S.lamp.condition + 45);
  S.audio.repair();
  S.toast = 'Lampu diperbaiki. Cahayanya kembali terang.';
  S.toastT = 2.5;
  return true;
}

// The beam itself: a warm amber cone, brighter near the lamp.
export function drawBeam(ctx, S) {
  if (!S.lamp.beamOn) return;
  const range = beamRange(S);
  const half = beamHalfAngle(S);
  const a = S.lamp.beamAngle;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(LAMP_TOP.x, LAMP_TOP.y, 10, LAMP_TOP.x, LAMP_TOP.y, range);
  grad.addColorStop(0, 'rgba(255, 214, 110, 0.55)');
  grad.addColorStop(0.6, 'rgba(255, 180, 70, 0.28)');
  grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(LAMP_TOP.x, LAMP_TOP.y);
  ctx.arc(LAMP_TOP.x, LAMP_TOP.y, range, a - half, a + half);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// The night itself: a deep indigo sheet with holes cut where light
// falls — the beam cone, the lamp glow and Pak Darma's lantern radius.
export function drawNightDarkness(ctx, S, maskCanvas) {
  const mctx = maskCanvas.getContext('2d');
  mctx.clearRect(0, 0, 1280, 720);
  mctx.fillStyle = 'rgba(8, 10, 34, 0.84)';
  mctx.fillRect(0, 0, 1280, 720);
  mctx.globalCompositeOperation = 'destination-out';
  // Lantern radius around the keeper.
  const lg = mctx.createRadialGradient(S.keeper.x, S.keeper.y, 8, S.keeper.x, S.keeper.y, 110);
  lg.addColorStop(0, 'rgba(0,0,0,1)');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = lg;
  mctx.beginPath();
  mctx.arc(S.keeper.x, S.keeper.y, 110, 0, Math.PI * 2);
  mctx.fill();
  // Campfire glow.
  const fg = mctx.createRadialGradient(540, 350, 4, 540, 350, 80);
  fg.addColorStop(0, 'rgba(0,0,0,0.9)');
  fg.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = fg;
  mctx.beginPath();
  mctx.arc(540, 350, 80, 0, Math.PI * 2);
  mctx.fill();
  // The beam cone.
  if (S.lamp.beamOn) {
    const range = beamRange(S);
    const half = beamHalfAngle(S);
    const a = S.lamp.beamAngle;
    const bg = mctx.createRadialGradient(LAMP_TOP.x, LAMP_TOP.y, 10, LAMP_TOP.x, LAMP_TOP.y, range);
    bg.addColorStop(0, 'rgba(0,0,0,1)');
    bg.addColorStop(1, 'rgba(0,0,0,0.15)');
    mctx.fillStyle = bg;
    mctx.beginPath();
    mctx.moveTo(LAMP_TOP.x, LAMP_TOP.y);
    mctx.arc(LAMP_TOP.x, LAMP_TOP.y, range, a - half, a + half);
    mctx.closePath();
    mctx.fill();
  }
  mctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(maskCanvas, 0, 0);
}
