// The deterministic screenshot scenes behind ?shot=title|play|wave|gameover.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (stay under the nearest
// threat, keep firing, dodge the closest enemy bullet), so every frame is
// what a short game really looks like and the same seed always gives the
// same frame.
import { VIEW } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 9;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 40;
const END_LIMIT_SECONDS = 240;

const PLAY_HORIZON = 0.55;
const END_HORIZON = 0.18;

/** Seconds until the ship, drifting in `dir`, meets an enemy bullet. */
function bulletThreat(world, dir, horizon) {
  const p = world.player;
  const speed = 460;
  for (let t = STEP; t <= horizon; t += STEP) {
    const x = Math.min(VIEW.width - 20, Math.max(20, p.x + dir * speed * t));
    for (const b of world.bullets) {
      if (b.friendly || b.dead) continue;
      const bx = b.x + b.vx * t;
      const by = b.y + b.vy * t;
      if (Math.abs(bx - x) < 26 && Math.abs(by - p.y) < 26) return t;
    }
  }
  return Infinity;
}

/** The autopilot's input for this step: dodge first, then chase a target. */
function autopilot(world, horizon) {
  const p = world.player;
  const dirs = [0, -1, 1];
  let best = 0;
  let bestTime = bulletThreat(world, 0, horizon);
  for (const d of dirs) {
    const t = bulletThreat(world, d, horizon);
    if (t > bestTime) { bestTime = t; best = d; }
  }
  // When nothing threatens, drift toward the lowest enemy to keep the fight busy.
  if (bestTime === Infinity) {
    let target = null;
    for (const e of world.enemies) {
      if (!target || e.y > target.y) target = e;
    }
    if (target) {
      const dx = target.x - p.x;
      if (Math.abs(dx) > 24) best = dx > 0 ? 1 : -1;
    }
  }
  return {
    left: best === -1, right: best === 1, up: false, down: false,
    firing: true, pointerActive: false,
    steerX: () => best, steerY: () => 0,
  };
}

/** Play `seconds` of game with the autopilot; stop early on game over. */
function playForward(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilot(world, horizon), true);
    if (world.screen === SCREEN_OVER) break;
  }
}

/** How busy a frame is: enemies count double, bullets and capsules single. */
function density(world) {
  return world.enemies.length * 2 + world.bullets.length + world.powerups.length;
}

/**
 * Play `seconds` forward, remember the busiest moment, then replay from the
 * start to exactly that moment. The world is re-seeded on reset, so the
 * replay lands on the same frame the first pass measured.
 */
function playToBusiest(world, seconds, horizon) {
  let bestT = 0.25;
  let bestD = -1;
  const chunk = 0.25;
  for (let t = chunk; t <= seconds; t += chunk) {
    playForward(world, chunk, horizon);
    if (world.screen === SCREEN_OVER) break;
    const d = density(world);
    if (d > bestD) { bestD = d; bestT = t; }
  }
  world.reset();
  world.startGame();
  playForward(world, bestT, horizon);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'gameover') {
    // Title over a live demo: play to the busiest moment behind the overlay,
    // then flip the screen back to title so the overlay draws over the field.
    world.startGame();
    playToBusiest(world, TITLE_SECONDS, PLAY_HORIZON);
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  world.startGame();
  if (name === 'play') {
    playToBusiest(world, PLAY_SECONDS, PLAY_HORIZON);
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'wave') {
    playToBusiest(world, WAVE_SECONDS, PLAY_HORIZON);
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  playForward(world, END_LIMIT_SECONDS, END_HORIZON);
  return { screen: SCREEN_OVER };
}
