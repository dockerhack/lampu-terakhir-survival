// gather.js — the day's work: driftwood on the beach, oil barrels
// washed ashore, fishing at the jetty, and cooking at the campfire.
// Everything here answers one key: E.

import { FISH_SPOT, CAMPFIRE, LIGHTHOUSE } from './world.js';
import { addItem } from './inventory.js';
import { repairLamp } from './lamp.js';

const DRIFTWOOD_SPOTS = [
  { x: 220, y: 560 }, { x: 420, y: 620 }, { x: 820, y: 600 }, { x: 1060, y: 560 },
];
const BARREL_SPOTS = [
  { x: 300, y: 480 }, { x: 960, y: 620 },
];
const INTERACT_RANGE = 78;
const COOK_TIME = 2;

// Fresh nodes wash up each dawn: 3-4 driftwood, 2 oil barrels.
export function initDayNodes(S) {
  S.nodes.driftwood = DRIFTWOOD_SPOTS.map((p) => ({ ...p, taken: false }));
  S.nodes.barrels = BARREL_SPOTS.map((p) => ({ ...p, taken: false }));
}

// What is nearest to the keeper that E can use right now? Priority:
// a node, the campfire, the lighthouse, then the jetty.
export function nearestInteractable(S) {
  const k = S.keeper;
  const near = (x, y) => Math.hypot(k.x - x, k.y - y) < INTERACT_RANGE;
  for (const n of S.nodes.driftwood) {
    if (!n.taken && near(n.x, n.y)) return { kind: 'driftwood', node: n, label: 'Ambil kayu apung  (+2 Kayu)' };
  }
  for (const n of S.nodes.barrels) {
    if (!n.taken && near(n.x, n.y)) return { kind: 'barrel', node: n, label: 'Ambil tong minyak  (+1 Minyak)' };
  }
  if (near(CAMPFIRE.x, CAMPFIRE.y)) {
    if (S.cooking.t > 0) return { kind: 'cooking', label: 'Memasak...' };
    if (S.inv.ikan >= 1 && S.inv.kayu >= 1) return { kind: 'cook', label: 'Masak ikan  (1 Ikan + 1 Kayu → 1 Masakan)' };
    return { kind: 'campfire', label: 'Api unggun — butuh 1 Ikan + 1 Kayu untuk memasak' };
  }
  if (near(LIGHTHOUSE.x, LIGHTHOUSE.y + 40)) {
    if (S.lamp.condition < 100) return { kind: 'repair', label: 'Perbaiki lampu  (2 Kayu + 1 Minyak)' };
    return { kind: 'lighthouse', label: 'Lampu prima. Jaga minyakmu untuk malam.' };
  }
  if (near(FISH_SPOT.x, FISH_SPOT.y)) {
    if (S.fishing.state === 'idle') return { kind: 'fish', label: 'Mancing di dermaga  (E untuk melempar kail)' };
    if (S.fishing.state === 'bite') return { kind: 'bite', label: 'STRIKE! Tekan E sekarang!' };
    return { kind: 'fishing', label: 'Menunggu gigitan...' };
  }
  return null;
}

// E does whatever is nearest.
export function doInteract(S) {
  const it = nearestInteractable(S);
  if (!it) return;
  if (it.kind === 'driftwood') {
    it.node.taken = true;
    addItem(S.inv, 'kayu', 2);
    S.gathered += 2;
    S.audio.pickup();
    S.toast = '+2 Kayu.';
    S.toastT = 1.5;
    S.particles.pickup(it.node.x, it.node.y);
  } else if (it.kind === 'barrel') {
    it.node.taken = true;
    addItem(S.inv, 'minyak', 1);
    S.audio.pickup();
    S.toast = '+1 Minyak. Cahaya atau makanan — pilih dengan bijak.';
    S.toastT = 2.5;
    S.particles.pickup(it.node.x, it.node.y);
  } else if (it.kind === 'cook') {
    S.inv.ikan -= 1;
    S.inv.kayu -= 1;
    S.cooking.t = COOK_TIME;
    S.audio.sizzle();
  } else if (it.kind === 'repair') {
    repairLamp(S);
  } else if (it.kind === 'fish') {
    S.fishing.state = 'casting';
    S.fishing.t = 0.6;
    S.audio.cast();
  } else if (it.kind === 'bite') {
    const perfect = S.fishing.t < 0.35;
    S.fishing.state = 'idle';
    addItem(S.inv, 'ikan', perfect ? 2 : 1);
    S.audio.pickup();
    S.toast = perfect ? 'Tangkapan SEMPURNA! +2 Ikan.' : '+1 Ikan.';
    S.toastT = 2;
    S.particles.pickup(FISH_SPOT.x, FISH_SPOT.y);
  } else if (it.kind === 'fishing') {
    // Reeling in early cancels the cast.
    S.fishing.state = 'idle';
    S.toast = 'Kail ditarik kembali.';
    S.toastT = 1.5;
  }
}

// The fishing clock: cast, wait for the bite, then a short strike window.
export function updateFishing(S, dt) {
  const f = S.fishing;
  if (f.state === 'casting') {
    f.t -= dt;
    if (f.t <= 0) {
      f.state = 'waiting';
      f.t = 2 + Math.random() * 3; // 2-5 seconds until the bite
    }
  } else if (f.state === 'waiting') {
    f.t -= dt;
    if (f.t <= 0) {
      f.state = 'bite';
      f.t = 1.2; // strike window
      S.audio.bite();
    }
  } else if (f.state === 'bite') {
    f.t -= dt;
    if (f.t <= 0) {
      f.state = 'idle'; // the fish got away
      S.toast = 'Ikan lepas... lempar lagi.';
      S.toastT = 2;
    }
  }
}

// Cooking finishes at the campfire: one Masakan, counted for the score.
export function updateCooking(S, dt) {
  if (S.cooking.t > 0) {
    S.cooking.t -= dt;
    if (Math.random() < dt * 8) S.particles.ember(CAMPFIRE.x, CAMPFIRE.y - 10);
    if (S.cooking.t <= 0) {
      addItem(S.inv, 'masakan', 1);
      S.cooked += 1;
      S.audio.cooked();
      S.toast = '+1 Masakan. Perut kenyang, malam pun tenang.';
      S.toastT = 2.5;
    }
  }
}

// Draw the nodes, the bobber, and the strike "!" — the player must see
// what to gather and when to strike.
export function drawNodes(ctx, S) {
  for (const n of S.nodes.driftwood) {
    if (n.taken) continue;
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(n.x - 16, n.y + 4);
    ctx.lineTo(n.x + 14, n.y - 6);
    ctx.moveTo(n.x - 10, n.y - 8);
    ctx.lineTo(n.x + 16, n.y + 2);
    ctx.stroke();
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.arc(n.x, n.y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const n of S.nodes.barrels) {
    if (n.taken) continue;
    ctx.fillStyle = '#5a6a7a';
    ctx.beginPath();
    ctx.roundRect(n.x - 10, n.y - 14, 20, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.fillRect(n.x - 10, n.y - 4, 20, 5);
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MINYAK', n.x, n.y - 20);
  }
  // The fishing line and bobber, and the big "!" when a fish bites.
  const f = S.fishing;
  if (f.state !== 'idle') {
    const k = S.keeper;
    ctx.strokeStyle = 'rgba(240,240,240,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(k.x, k.y - 10);
    ctx.lineTo(FISH_SPOT.x + 14, FISH_SPOT.y + 2);
    ctx.stroke();
    ctx.fillStyle = '#e84a3d';
    ctx.beginPath();
    ctx.arc(FISH_SPOT.x + 14, FISH_SPOT.y + 2, 5, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'bite') {
      const pop = 1 + Math.sin(S.animTime * 14) * 0.15;
      ctx.save();
      ctx.translate(FISH_SPOT.x + 14, FISH_SPOT.y - 34);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd23d';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#7a2d00';
      ctx.lineWidth = 6;
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  }
  // Cooking progress ring over the campfire.
  if (S.cooking.t > 0) {
    const frac = 1 - S.cooking.t / COOK_TIME;
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(CAMPFIRE.x, CAMPFIRE.y - 30, 16, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}
