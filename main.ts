// Turkey Run: hand the game in. Copy game/ and the screenshots into /output
// and write /output/dossier.json with the kit's buildDossier, as the starter
// does. The screenshots live in the repo as base64 text (screenshots-b64/),
// so the repository stays plain text, and are decoded byte-identically here.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only. Deterministic: two runs write the same bytes.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's own caps (reference/gate.json), as the starter passes them. */
const TEXT_MAX_BYTES = 163_840;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 262_144 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

/**
 * Decode the base64 screenshots in `screenshots-b64/` into PNGs in `to`.
 * The PNGs are stored base64-encoded in the repo (so the repo stays plain text)
 * and decoded here, byte-identical to the rendered captures.
 */
function decodeScreenshots(from, to) {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const decoded = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.') || !name.endsWith('.b64')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    const pngName = name.slice(0, -4); // strip .b64
    writeFileSync(join(to, pngName), Buffer.from(readFileSync(path, 'utf8'), 'base64'));
    decoded.push(pngName);
  }
  return decoded;
}

const shots = decodeScreenshots(join(here, 'screenshots-b64'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`turkey run: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3 or 4, the title, a run in play and an end screen\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`turkey run: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    game_max_files: 993,
    game_max_bytes: 50_331_648,
    game_path_max_bytes: 1000,
  }),
);

process.stdout.write(`turkey run: wrote ${join(out, 'game')}, ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`);
