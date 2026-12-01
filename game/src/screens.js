// screens.js — the title screen (with Pak Darma's note to the judge),
// the win screen at dawn with the rescue boat, and the game-over screen.
// All drawn with the same flat colours as the world.

import { LIGHTHOUSE } from './world.js';

// 49 tally marks: nine groups of five, plus four — one for every litre
// of oil Pak Darma counted. Four upright strokes, the fifth crossing
// them diagonally; five groups to a row.
function drawTallies(ctx, x, y, count) {
  ctx.strokeStyle = '#2a2118';
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const group = Math.floor(i / 5);
    const pos = i % 5;
    const row = Math.floor(group / 5);
    const col = group % 5;
    const gx = x + col * 52;
    const gy = y + row * 28;
    if (pos < 4) {
      const sx = gx + pos * 7;
      ctx.beginPath();
      ctx.moveTo(sx, gy - 10);
      ctx.lineTo(sx, gy + 10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(gx - 2, gy + 10);
      ctx.lineTo(gx + 24, gy - 10);
      ctx.stroke();
    }
  }
}

export function drawTitle(ctx, S) {
  // Dusk sky behind the title: indigo above, amber at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#1a2050');
  sky.addColorStop(0.55, '#4a3a6a');
  sky.addColorStop(1, '#e8a13a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Sea band.
  ctx.fillStyle = '#1d4a6a';
  ctx.fillRect(0, 560, 1280, 160);
  // A big lighthouse silhouette, centre-frame, below the subtitle.
  ctx.fillStyle = '#12152e';
  ctx.beginPath();
  ctx.moveTo(560, 560);
  ctx.lineTo(600, 220);
  ctx.lineTo(680, 220);
  ctx.lineTo(720, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(592, 190, 96, 34);
  // Its beam sweeping across the dusk.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sweep = -0.5 + Math.sin(S.animTime * 0.5) * 0.35;
  const grad = ctx.createRadialGradient(640, 207, 10, 640, 207, 700);
  grad.addColorStop(0, 'rgba(255, 214, 110, 0.5)');
  grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(640, 207);
  ctx.arc(640, 207, 700, sweep - 0.12, sweep + 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 78px Georgia, serif';
  ctx.fillText('LAMPU TERAKHIR', 640, 120);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Tujuh malam di Pulau Karang Api — cahaya atau makanan, tak pernah keduanya.', 640, 158);

  // The judge note, on a paper card.
  ctx.fillStyle = '#f4ead2';
  ctx.strokeStyle = '#b98a4a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(390, 300, 500, 190, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('“Dear Judge —', 640, 336);
  ctx.fillText('I kept the lamp lit for 7 nights.', 640, 366);
  ctx.fillText('I counted every litre: 49.', 640, 396);
  ctx.fillText('— Pak Darma”', 640, 426);
  drawTallies(ctx, 510, 452, 49);

  // Start prompt, pulsing.
  const pulse = 0.7 + Math.sin(S.animTime * 3) * 0.3;
  ctx.fillStyle = `rgba(255, 233, 160, ${pulse})`;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  KLIK atau tekan ENTER untuk mulai', 640, 540);
  ctx.fillStyle = '#d8d2c2';
  ctx.font = '17px sans-serif';
  ctx.fillText('WASD gerak · Mouse mengarahkan sorot lampu · E interaksi · Q makan · B bangun · Space lompat cepat', 640, 580);
  ctx.fillText('Siang: kumpulkan Kayu, Minyak dan Ikan. Malam: sorot lampu mengusir hantu laut. Minyak habis = gelap.', 640, 606);
  if (S.best > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Rekor terbaikmu: ${S.best} malam`, 640, 640);
  }
  ctx.textAlign = 'left';
}

// The dawn after night 7: the rescue boat KM Cahaya on the horizon,
// the lamp still lit, the win line and the stats.
export function drawWin(ctx, S) {
  // Dawn sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#2a3a6a');
  sky.addColorStop(0.5, '#e8a13a');
  sky.addColorStop(1, '#ffd76a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Sea.
  ctx.fillStyle = '#2a7a9a';
  ctx.fillRect(0, 480, 1280, 240);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(100 + i * 240, 520 + (i % 2) * 40, 120, 3);
  }
  // The rescue boat KM Cahaya, sailing in from the right.
  const bx = S.boatX;
  const by = 500;
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.moveTo(bx - 90, by);
  ctx.lineTo(bx + 90, by);
  ctx.lineTo(bx + 70, by + 26);
  ctx.lineTo(bx - 70, by + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(bx - 90, by, 180, 8);
  ctx.fillStyle = '#3d4457';
  ctx.fillRect(bx - 10, by - 64, 8, 64);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(bx - 4, by - 64);
  ctx.lineTo(bx + 56, by - 20);
  ctx.lineTo(bx - 4, by - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KM CAHAYA', bx, by + 44);

  // The lighthouse, lamp still lit, small on the left.
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.moveTo(150, 480);
  ctx.lineTo(168, 330);
  ctx.lineTo(196, 330);
  ctx.lineTo(214, 480);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(162, 400, 40, 26);
  const glow = ctx.createRadialGradient(182, 318, 4, 182, 318, 60);
  glow.addColorStop(0, 'rgba(255, 233, 160, 0.95)');
  glow.addColorStop(1, 'rgba(255, 233, 160, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(182, 318, 60, 0, Math.PI * 2);
  ctx.fill();

  // The win line and the stats.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('7 MALAM — LAMPU TAK PERNAH PADAM', 640, 120);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#fff3c4';
  ctx.fillText('Kapal KM Cahaya membawamu pulang. Pulau Karang Api tetap terang.', 640, 156);
  ctx.fillStyle = 'rgba(8, 10, 34, 0.7)';
  ctx.beginPath();
  ctx.roundRect(440, 190, 400, 200, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  const stats = [
    `Malam bertahan: 7 / 7`,
    `Hantu diusir: ${S.repelled}`,
    `Minyak tersisa: ${Math.floor(S.inv.minyak)} L`,
    `Ikan dimasak: ${S.cooked}`,
    `SKOR: ${S.score}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, 640, 228 + i * 32));
  const pulse = 0.7 + Math.sin(S.animTime * 3) * 0.3;
  ctx.fillStyle = `rgba(255, 233, 160, ${pulse})`;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Tekan R untuk bermain lagi', 640, 420);
  ctx.textAlign = 'left';
}

// Health reached zero: the lamp went out.
export function drawGameOver(ctx, S) {
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a93b8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Lampunya padam...', 640, 280);
  ctx.fillStyle = '#d8d2c2';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Kegelapan menelan Pulau Karang Api pada malam ke-' + S.day + '.', 640, 330);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Hantu diusir: ${S.repelled}   ·   Ikan dimasak: ${S.cooked}   ·   Skor: ${S.score}`, 640, 380);
  const pulse = 0.7 + Math.sin(S.animTime * 3) * 0.3;
  ctx.fillStyle = `rgba(255, 233, 160, ${pulse})`;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Tekan R untuk mencoba lagi', 640, 440);
  ctx.textAlign = 'left';
}
