// Rubik's Cube solver: Kociemba's two-phase algorithm (the kit's shipped baseline,
// twophase.mjs, MIT — see NOTICE), run over six deterministic views of each cube with a
// fixed node budget each, keeping the shortest solution found.
//
// The house baseline stops at its first solution of at most 22 moves. This entry instead
// lets the search keep going for shorter solutions (twophase's solve() with first: false)
// and runs it on six views: the cube as given, rotated so the R/L axis plays the U/D
// role, rotated so the F/B axis does, and the inverse cube of each of those three (a
// solution of the inverse, inverted, solves the original). Every candidate is checked
// against the original cube before it is accepted, so a wrong view can never ship a
// non-solving answer.
//
// Everything is budgeted by work, never by the clock: each view gets exactly 2,500,000
// search nodes, so two executions write the same bytes. If every view fails to find a
// solution (never seen in testing), one first-solution search with a 20,000,000-node
// budget runs as a safety net; if even that fails, the cube gets an empty answer.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { chmodSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROT, applyPerm, mapMovesBack, inverseCube, inverseMoves } from './orient.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Search nodes per view (six views per cube). */
const NODES_PER_VIEW = 2500000;
/** Node budget of the first-solution safety net, used only when all six views fail. */
const FALLBACK_NODES = 20000000;

initTables();
for (const id of readdirSync(I).sort().filter((d) => /^i\d{3}$/.test(d))) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  let best = null;
  if (cube !== null) {
    for (const R of Object.values(ROT)) {
      const rotated = Cube.fromFacelets(applyPerm(facelets, R.perm, R.rename));
      const views = [
        { state: rotated, back: (m) => mapMovesBack(m, R.faceMap) },
        { state: inverseCube(rotated), back: (m) => mapMovesBack(inverseMoves(m), R.faceMap) },
      ];
      for (const v of views) {
        const { moves } = solve(v.state, { maxLength: 22, nodes: NODES_PER_VIEW, first: false });
        if (!moves) continue;
        const cand = v.back(moves);
        if (!Cube.fromFacelets(facelets).apply(cand).isSolved()) continue;
        if (best === null || cand.length < best.length) best = cand;
      }
    }
    if (best === null) {
      const { moves } = solve(cube, { maxLength: 22, nodes: FALLBACK_NODES, first: true });
      if (moves) best = moves;
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  const outPath = join(O, id, 'solution.txt');
  writeFileSync(outPath, (best ?? []).map(moveName).join(' ') + '\n', { mode: 0o644 });
  chmodSync(outPath, 0o644); // the mode option above is masked by the umask; force 0644
}
