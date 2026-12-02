# NOVA NET

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/DLiiMaGaming/arcade-game-20261201/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/DLiiMaGaming/arcade-game-20261201/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/c/best-arcade-game-20261201-2000).

Pilot your trawler through a drifting nebula. **Scoop the gold ember motes, dodge the red void mines.** One rule, learned in ten seconds — mastered over a hundred waves.

- **Combo:** consecutive scoops multiply your score, up to x8.
- **GRAZE:** skim past a mine without touching it for +25 and BURST charge.
- **BURST (Space / click):** clears every mine around you once fully charged. A clear lands with a screen shake and a split-second hit-stop, heavier the more threats it removes.
- **Danger ring:** the nearest mine or comet within range is ringed in pulsing red with a `!`, so you always read what can kill you next.
- **HOT motes** glowing near mines pay triple — risk pays.
- **Waves escalate:** faster drift, mine chains, and comet sweeps from wave 3.
- **HUD:** score at the top, hull lives top-left, wave top-right, BURST meter at the bottom. Game over shows your final score, wave reached, and the cause of death. **R restarts instantly.**

## Play

Serve `game/` with any static server and open it in desktop Chrome — no network requests, no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Controls: **Arrows / WASD / mouse** to fly, **Space or click** for BURST, **P** pause, **M** mute, **R** instant restart.

## Layout

- `game/` — the playable game (static files only)
  - `index.html` — the page
  - `src/config.js` — tuning
  - `src/random.js` — seeded RNG
  - `src/input.js` — keyboard + mouse
  - `src/audio.js` — synthesized WebAudio sounds
  - `src/entities.js` — player, motes, mines, comets, particles
  - `src/game.js` — state machine, scoring, waves, collisions
  - `src/render.js` — canvas drawing, HUD, title / pause / game over
  - `src/shots.js` — deterministic screenshot staging (`?shot=title|play|wave|over`)
  - `src/main.js` — boot + fixed-step loop
- `screenshots/` — real renders of the game's own code
- `main.ts` — the make.fun hand-in program (Node 22), writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

License: MIT — see [LICENSE](LICENSE).
