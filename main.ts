// Emberfall hand-in (Node 22, standard library only): the game is the plain
// static files under game/ plus the screenshots/ renders, and this program
// hands them in. It copies both folders beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with the kit's vendored buildDossier library, unchanged. It runs twice in
// the grader and both runs must write the same bytes, so it removes any
// previous game/, screenshots/ and dossier.json in the output directory
// before copying, and writes nothing else there.
//
// Play it locally with any static server rooted at game/, for example:
//   cd game && python3 -m http.server 8080
// then open http://localhost:8080 in a desktop browser.
//
// The screenshots/ renders are taken from the running game with the staged
// scenes behind ?shot=start|play|end (see game/src/shots.js); the first by
// name, 1-play.png, is the cover, and 3-end.png shows the game-over panel
// with its final score. Screenshots are copied in as captured, never edited.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(out, name), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: the dossier text cap shapes the
// bytes buildDossier writes; the rest refuse an entry the scorer would
// refuse (more than 4 screenshots or one over 256 KiB; more than 993
// entries or 48 MiB under game/, or a game/ path over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
