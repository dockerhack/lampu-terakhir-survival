// LAMPU TERAKHIR — the hand-in program for best-survival-game-20261130-2200.
//
// Written fresh for this entry by the builder session. It copies the
// playable game and the screenshots into the output directory, then writes
// the dossier the gate compares byte for byte. It runs with Node 22's
// standard library only: no install, no build step, no network.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The repository root, beside this file; the game and screenshots live here.
const HERE = dirname(fileURLToPath(import.meta.url));
// The grader hands us /output; outside it MAKEFUN_OUTPUT_DIR stands in.
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the bounty gate uses for this competition.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Copy one top-level folder (game/ or screenshots/) into the output,
// replacing whatever an earlier run left there so the output is exact.
function copyFolder(name: string): void {
  const from = join(HERE, name);
  const to = join(OUT, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

try {
  mkdirSync(OUT, { recursive: true });
  copyFolder('game');
  copyFolder('screenshots');
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`dossier written: ${dossier.length} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
  } else {
    console.error(`hand-in failed: ${(err as Error).message}`);
  }
  process.exit(1);
}
