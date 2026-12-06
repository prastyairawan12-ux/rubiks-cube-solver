# rubiks-cube-solver

[![Bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![Rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/prastyairawan12-ux/rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)
[![Reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/prastyairawan12-ux/rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206)

A Rubik's Cube solver for the [make.fun bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206): one program answers 10 scrambled cubes in a single run, as short as it can in the half-turn metric.

## Approach

The house baseline (Kociemba two-phase, cubejs 1.3.2 port, `twophase.mjs`, MIT — see `NOTICE`) stops at its first solution of at most 22 moves. This entry keeps searching for shorter solutions and runs the search over six deterministic views of each cube:

- the cube as given,
- rotated so the R/L axis plays the U/D role,
- rotated so the F/B axis plays the U/D role,
- and the inverse cube of each of those three (solving the inverse and inverting the solution solves the original).

Each view gets a fixed budget of 2,500,000 search nodes — budgeted by work, never by the clock, so two executions write identical bytes. Every candidate solution is verified against the original cube before it is accepted. If all six views fail (never seen in testing), a first-solution search with a 20,000,000-node budget runs as a safety net.

## Results on the practice set

| | mean points | score |
|---|---|---|
| House baseline (first ≤ 22) | 585.4 | 585,405 |
| This entry | 700.9 | 700,906 |

Per-cube practice results: i001 19, i002 20, i003 20, i004 19, i005 19, i006 19, i007 20, i008 19, i009 20, i010 16 moves. On 20 freshly drawn random cubes of the same distribution it scored 731.8 mean (baseline 571.0 on the same set), all 20 solved. Full 10-cube run takes ~8 seconds on this machine, well inside the 60-second wall.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Reads `/input/<id>/cube.txt`, writes `/output/<id>/solution.txt` (moves separated by spaces, at most 1,024 bytes). Node 22, no installs, no network.
