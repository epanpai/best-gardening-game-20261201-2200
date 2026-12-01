// main.ts — Kebun Empat Musim entry (Node 22, standard library only).
// Game ini adalah folder game/ di samping file ini: file statis yang dibuka
// browser desktop secara offline (game/index.html + modul ES, tanpa library
// dan tanpa network request). Program ini menyalin game/ dan screenshots/
// ke /output lalu menulis /output/dossier.json dengan library make.fun yang
// di-vendor — dossier yang dibaca juri.
//
// Serve lokal: `node serve.ts`, lalu buka http://localhost:8080.
// Di luar container grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Cap scorer sendiri (reference/gate.json): hanya text_max_bytes yang
// membentuk byte dossier; sisanya menolak entry yang scorer tolak
// (lebih dari 4 screenshot atau satu di atas 256 KiB; lebih dari 993 file
// di game/ atau 48 MiB total, atau path di bawah game/ di atas 1000 byte).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written:');
  console.error(`  ${err.message}`);
  console.error(`  game files: ${countTree(join(out, 'game'))}`);
  console.error(`  screenshots: ${listShots(join(out, 'screenshots'))}`);
  process.exitCode = 1;
}

// ---- bantuan diagnosis lokal: hitung file game/ dan daftar screenshot ----
function countTree(dir: string): string {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    let entries: ReturnType<typeof readdirSync> = [];
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch {
      return 'cannot be read';
    }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) {
        files++;
        bytes += lstatSync(p).size;
      }
    }
  }
  return `${files} files, ${bytes} bytes`;
}

function listShots(dir: string): string {
  try {
    return readdirSync(dir)
      .filter((n) => !n.startsWith('.'))
      .map((n) => `${n} (${lstatSync(join(dir, n)).size} bytes)`)
      .join(', ');
  } catch {
    return 'cannot be read';
  }
}
