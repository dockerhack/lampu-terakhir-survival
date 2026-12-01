// inventory.js — the four resources Pak Darma carries: Kayu (driftwood),
// Minyak (oil), Ikan (fish) and Masakan (cooked meals). Oil is the heart
// of the game: every litre is light or a meal, never both.

export function createInventory() {
  return { kayu: 4, minyak: 10, ikan: 0, masakan: 1 };
}

export function addItem(inv, kind, n) {
  inv[kind] = Math.max(0, (inv[kind] || 0) + n);
}

export function hasItems(inv, cost) {
  for (const k of Object.keys(cost)) {
    if ((inv[k] || 0) < cost[k]) return false;
  }
  return true;
}

export function spendItems(inv, cost) {
  if (!hasItems(inv, cost)) return false;
  for (const k of Object.keys(cost)) inv[k] -= cost[k];
  return true;
}

// The four inventory slots, in HUD order, with their labels and colours.
export const SLOTS = [
  { key: 'kayu', label: 'KAYU', color: '#b98a4a' },
  { key: 'minyak', label: 'MINYAK', color: '#e8a13a' },
  { key: 'ikan', label: 'IKAN', color: '#7fb8c9' },
  { key: 'masakan', label: 'MASAKAN', color: '#e07840' },
];
