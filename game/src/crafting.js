// crafting.js — the build menu (B) and its four recipes. Building is
// how the day's gathering answers the night's danger: a rack that dries
// fish, a barricade that slows wraiths, a wide lens for the beam, and a
// lamp repair.

import { hasItems, spendItems } from './inventory.js';

export const RECIPES = [
  {
    key: '1', id: 'rakit', name: 'Rakit Penjemur Ikan',
    cost: { kayu: 3 },
    desc: '3 Kayu — jemur ikan jadi bekal: +1 Masakan setiap fajar.',
  },
  {
    key: '2', id: 'barikade', name: 'Barikade Karang',
    cost: { kayu: 4 },
    desc: '4 Kayu — karang runcing: hantu yang melintas jadi lambat.',
  },
  {
    key: '3', id: 'lensa', name: 'Lensa Lebar',
    cost: { minyak: 2, kayu: 1 },
    desc: '2 Minyak + 1 Kayu — sorot lampu melebar 50%.',
  },
  {
    key: '4', id: 'lampu', name: 'Perbaiki Lampu',
    cost: { kayu: 2, minyak: 1 },
    desc: '2 Kayu + 1 Minyak — kondisi lampu pulih 45.',
  },
];

function costLabel(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${v} ${k === 'kayu' ? 'Kayu' : k === 'minyak' ? 'Minyak' : k}`)
    .join(' + ');
}

// Build one recipe by its number key. Returns true when it was built.
export function tryBuild(S, key) {
  const recipe = RECIPES.find((r) => r.key === key);
  if (!recipe) return false;
  if (recipe.id === 'rakit' && S.built.rakit) {
    S.toast = 'Rakit penjemur sudah berdiri.';
    S.toastT = 2;
    return false;
  }
  if (recipe.id === 'barikade' && S.built.barikade) {
    S.toast = 'Barikade karang sudah berdiri.';
    S.toastT = 2;
    return false;
  }
  if (recipe.id === 'lensa' && S.lamp.wide) {
    S.toast = 'Lensa lebar sudah terpasang.';
    S.toastT = 2;
    return false;
  }
  if (!hasItems(S.inv, recipe.cost)) {
    S.toast = `Butuh ${costLabel(recipe.cost)} untuk ${recipe.name}.`;
    S.toastT = 2.5;
    return false;
  }
  spendItems(S.inv, recipe.cost);
  if (recipe.id === 'rakit') S.built.rakit = true;
  if (recipe.id === 'barikade') S.built.barikade = true;
  if (recipe.id === 'lensa') S.lamp.wide = true;
  if (recipe.id === 'lampu') S.lamp.condition = Math.min(100, S.lamp.condition + 45);
  S.audio.build();
  S.toast = `${recipe.name} selesai dibangun.`;
  S.toastT = 2.5;
  S.buildMenu = false;
  return true;
}

// The build menu overlay: four recipes, their costs, and what they do.
export function drawBuildMenu(ctx, S) {
  ctx.fillStyle = 'rgba(8, 10, 34, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f4ead2';
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 3;
  const bx = 340;
  const by = 130;
  const bw = 600;
  const bh = 430;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a2118';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BANGUN — tekan 1-4', 640, by + 46);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#6a5a42';
  ctx.fillText('B / Esc untuk menutup. Kayu dan Minyakmu ada di kanan bawah.', 640, by + 72);
  RECIPES.forEach((r, i) => {
    const y = by + 110 + i * 84;
    const owned = (r.id === 'rakit' && S.built.rakit) || (r.id === 'barikade' && S.built.barikade) || (r.id === 'lensa' && S.lamp.wide);
    const afford = hasItems(S.inv, r.cost);
    ctx.fillStyle = owned ? '#d8cfc0' : afford ? '#fff8e6' : '#e8ddc8';
    ctx.beginPath();
    ctx.roundRect(bx + 24, y, bw - 48, 70, 10);
    ctx.fill();
    ctx.fillStyle = '#2a2118';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.key}] ${r.name}`, bx + 44, y + 28);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#5a4a32';
    ctx.fillText(r.desc, bx + 44, y + 52);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = owned ? '#8a7a5a' : afford ? '#2e7d4f' : '#a33d3d';
    ctx.fillText(owned ? 'SUDAH DIBANGUN' : costLabel(r.cost), bx + bw - 44, y + 28);
    ctx.textAlign = 'center';
  });
}
