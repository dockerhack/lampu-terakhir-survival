// hud.js — every readout on screen, drawn in the same flat hand-painted
// art as the world: the day and clock, Mbak Sari's radio banner, the
// objective, health and hunger bars, the inventory, and the big MINYAK
// gauge — the core resource, so it gets the biggest treatment.

import { clockLabel } from './world.js';
import { SLOTS } from './inventory.js';

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(8, 10, 34, 0.65)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label}`, x + 8, y + h / 2 + 5);
}

export function drawHud(ctx, S) {
  ctx.textAlign = 'left';
  // Top-left: HARI N/7 + clock + weather.
  ctx.fillStyle = 'rgba(8, 10, 34, 0.65)';
  ctx.beginPath();
  ctx.roundRect(16, 14, 250, 74, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a0';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`HARI ${S.day}/7`, 30, 44);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  const icon = S.isNight ? '☾' : '☀';
  ctx.fillText(`${icon} ${clockLabel(S.timeInCycle)}`, 30, 72);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = S.storm ? '#9fb8ff' : '#cfe8ff';
  ctx.fillText(S.storm ? '🌧 BADAI' : S.isNight ? 'Malam tenang' : 'Siang cerah', 168, 72);

  // Top-right: the objective.
  ctx.fillStyle = 'rgba(8, 10, 34, 0.65)';
  ctx.beginPath();
  ctx.roundRect(1010, 14, 254, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎯 Bertahan sampai fajar', 1137, 40);
  ctx.textAlign = 'left';

  // Top-centre: Mbak Sari's radio banner.
  if (S.radioT > 0 && S.radioText) {
    const lines = wrapText(ctx, S.radioText, 560, '16px sans-serif');
    const rh = 30 + lines.length * 20;
    ctx.fillStyle = 'rgba(20, 32, 64, 0.88)';
    ctx.strokeStyle = '#e8a13a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(360, 12, 560, rh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📻 MBAK SARI — RADIO DARAT', 640, 34);
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    lines.forEach((ln, i) => ctx.fillText(ln, 640, 56 + i * 20));
    ctx.textAlign = 'left';
  }

  // Bottom-left: health and hunger.
  bar(ctx, 16, 636, 240, 26, S.health / 100, '#e84a3d', `Sehat ${Math.ceil(S.health)}`, '♥');
  bar(ctx, 16, 668, 240, 26, S.hunger / 100, '#e8a13a', `Lapar ${Math.ceil(S.hunger)}`, '🐟');

  // Bottom-right: inventory slots + the BIG oil gauge.
  const ix = 1000;
  const iy = 596;
  ctx.fillStyle = 'rgba(8, 10, 34, 0.65)';
  ctx.beginPath();
  ctx.roundRect(ix - 8, iy - 8, 272, 104, 10);
  ctx.fill();
  SLOTS.forEach((slot, i) => {
    const sx = ix + i * 66;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(sx, iy, 58, 58, 8);
    ctx.fill();
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(sx + 29, iy + 20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(S.inv[slot.key]), sx + 29, iy + 48);
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#d8d2c2';
    ctx.fillText(slot.label, sx + 29, iy + 12);
    ctx.textAlign = 'left';
  });
  // The big MINYAK gauge: the core resource, labelled in full.
  const gx = ix;
  const gy = iy + 64;
  ctx.fillStyle = 'rgba(8, 10, 34, 0.65)';
  ctx.beginPath();
  ctx.roundRect(gx, gy, 264, 24, 8);
  ctx.fill();
  const oilFrac = Math.min(1, S.inv.minyak / 20);
  ctx.fillStyle = S.inv.minyak <= 2 ? '#e84a3d' : '#e8a13a';
  if (oilFrac > 0) {
    ctx.beginPath();
    ctx.roundRect(gx + 2, gy + 2, (264 - 4) * oilFrac, 20, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`MINYAK ${Math.floor(S.inv.minyak)} L`, gx + 132, gy + 17);
  ctx.textAlign = 'left';

  // Lamp condition, small, under the oil gauge.
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Kondisi lampu: ${Math.ceil(S.lamp.condition)}%`, gx, gy + 38);

  // Toast line: short feedback above the inventory.
  if (S.toastT > 0 && S.toast) {
    ctx.fillStyle = 'rgba(8, 10, 34, 0.8)';
    const tw = ctx.measureText(S.toast).width + 24;
    ctx.beginPath();
    ctx.roundRect(640 - tw / 2, 600, tw, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(S.toast, 640, 620);
    ctx.textAlign = 'left';
  }

  // Interaction prompt, above the keeper.
  const prompt = S.prompt;
  if (prompt && S.phase === 'play') {
    ctx.font = 'bold 16px sans-serif';
    const pw = ctx.measureText(prompt).width + 28;
    ctx.fillStyle = 'rgba(8, 10, 34, 0.85)';
    ctx.beginPath();
    ctx.roundRect(S.keeper.x - pw / 2, S.keeper.y - 78, pw, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.textAlign = 'center';
    ctx.fillText(`[E] ${prompt}`, S.keeper.x, S.keeper.y - 57);
    ctx.textAlign = 'left';
  }

  // Controls reminder, faint, bottom-centre.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD gerak · E interaksi · Q makan · B bangun · Space lompat cepat · P jeda · M suara', 640, 712);
  ctx.textAlign = 'left';

  // Pause veil.
  if (S.paused) {
    ctx.fillStyle = 'rgba(8, 10, 34, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA — tekan P untuk lanjut', 640, 360);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, maxWidth, font) {
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}
