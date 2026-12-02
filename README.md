[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Li758258/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Li758258/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON VOID — Last Interceptor of the Drift

An original neon space shooter for make.fun's best-arcade-game bounty
(`best-arcade-game-20261201-2000`). You are the last interceptor of the
Drift: blast the swarm, chain kills for combo multipliers, graze enemy
bullets for bonus points, and grab capsules for spread shot, rapid fire,
shield and extra lives. Five enemy types (drones, weavers, gunners,
bombers, elites) in escalating waves; one rule learned in ten seconds,
a hundred rounds to master.

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) or open `game/index.html` over HTTP.

- Move: arrow keys / WASD, or mouse / touch (the ship glides to the pointer)
- Fire: Space, or hold the mouse button / touch
- P pause · M mute · R instant restart · Enter/click to start

HUD: score big at the top centre, ships (lives) top-left, wave number
top-right, combo meter under the score, game over shows the final score
with wave, kills, grazes and best.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (WebAudio
  synth SFX, no audio files), `input.js` (keyboard/mouse/touch),
  `player.js` (ship, weapons, timers), `enemies.js` (five types + wave
  director), `projectiles.js` (bullets, particles, popups, starfield),
  `powerups.js` (capsule drops), `world.js` (state machine, collisions,
  scoring), `render.js` (all drawing incl. HUD), `shots.js`
  (deterministic screenshot scenes), `main.js` (bootstrap + frame loop).
- `screenshots/` — 4 real renders of the game's own code (title, play,
  wave 3, game over), staged with `?shot=` scenes and captured with
  `tools/shoot.mjs` (Playwright + headless Chromium).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — local static server for play-testing only.

## Local verification

- `node tools/shoot.mjs` — autopilot playthrough to game over, keyboard
  and firing checks, then all four screenshots; zero console errors.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — dossier builds; two runs write
  byte-identical output (same sha256).

## License

MIT — see `LICENSE`.
