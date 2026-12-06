// Whole-cube rotations and the inverse cube, for running the two-phase search over
// several deterministic views of the same cube and keeping the shortest solution.
//
// A facelet string names faces U, R, F, D, L, B in Kociemba order, nine facelets each,
// read row by row as seen from outside the cube (U up for R, F, L and B; F at the bottom
// of U's picture and at the top of D's). Each facelet has a 3D position and an outward
// normal; a whole-cube rotation moves every sticker to the facelet with the rotated
// position and normal, and renames its letter to the face it rotates onto (the convention
// fixes each face's centre letter to its position, so letters must be renamed too).
// A move on a face of the rotated cube is the same turn of the face that rotated onto
// it, so solutions map back face by face with the power unchanged.
import { Cube } from './cube.mjs';

export const FACES = 'URFDLB';

function posOf(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}
const NORM = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
const keyOf = (p, n) => `${p[0]},${p[1]},${p[2]}|${n[0]},${n[1]},${n[2]}`;
const idxByKey = new Map();
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const face = FACES[f];
      idxByKey.set(keyOf(posOf(face, r, c), NORM[face]), f * 9 + r * 3 + c);
    }
  }
}

// rot: [x, y, z] -> [x', y', z']. Returns {perm, faceMap, rename}:
//   perm[i] = index the sticker at i moves to;
//   rename[origFace] = face its stickers rotate onto;
//   faceMap[rotatedFace] = original face (for mapping moves back).
export function rotation(rot) {
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const face = FACES[f];
        const p = posOf(face, r, c);
        const n = NORM[face];
        const j = idxByKey.get(keyOf(rot(p), rot(n)));
        if (j === undefined) throw new Error('bad rotation');
        perm[f * 9 + r * 3 + c] = j;
      }
    }
  }
  const rename = {};
  const faceMap = {};
  for (const orig of FACES) {
    const rn = rot(NORM[orig]);
    const rotFace = [...FACES].find((g) => NORM[g].join() === rn.join());
    rename[orig] = rotFace;
    faceMap[rotFace] = orig;
  }
  return { perm, faceMap, rename };
}

// The rotated facelet string: stickers move by perm, letters renamed by rename.
export function applyPerm(s, perm, rename) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[perm[i]] = rename[s[i]];
  return out.join('');
}

// Map moves found in the rotated frame back to the original cube's faces.
export function mapMovesBack(moves, faceMap) {
  return moves.map((m) => {
    const face = FACES[(m / 3) | 0];
    return FACES.indexOf(faceMap[face]) * 3 + (m % 3);
  });
}

// The inverse of a move sequence: reverse order, invert each move.
export function inverseMoves(moves) {
  return moves
    .slice()
    .reverse()
    .map((m) => {
      const p = m % 3;
      return ((m / 3) | 0) * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
    });
}

// The inverse cube state, at cubie level: solving it and inverting the solution
// solves the original cube.
export function inverseCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

// The three phase-2 axes: U/D as shipped, R/L as up/down, F/B as up/down.
export const ROT = {
  I: rotation(([x, y, z]) => [x, y, z]),
  Rz: rotation(([x, y, z]) => [-y, x, z]),
  RxInv: rotation(([x, y, z]) => [x, z, -y]),
};
