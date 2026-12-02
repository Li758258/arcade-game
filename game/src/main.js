// NEON VOID — bootstrap: wires the world, the renderer, the input and the
// sound together, runs the frame loop, and stages the deterministic
// ?shot= scenes (and the ?auto=full playthrough the local tester drives).
import { VIEW } from './config.js';
import { World, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';
import { render } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const autoFull = params.get('auto') === 'full';
const fast = Number(params.get('fast') || '1') || 1;

const sounds = new SoundBank();
const world = new World(shotName ? 1337 : undefined);
world.sounds = sounds;

const input = new Input(canvas, (action) => {
  sounds.unlock();
  if (action === 'start') {
    if (world.screen === SCREEN_TITLE || world.screen === SCREEN_OVER) world.startGame();
  } else if (action === 'restart') {
    if (world.screen !== SCREEN_TITLE) world.startGame();
  } else if (action === 'pause') {
    if (world.screen === SCREEN_PLAY) world.paused = !world.paused;
  } else if (action === 'mute') {
    sounds.toggleMute();
  }
});

let last = performance.now();
let shotDone = false;
let autoDone = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    if (autoFull && !autoDone) {
      // Playthrough test: autopilot at multiplied time until the game ends
      // or wave 5 is cleared, then publish the result for the tester.
      if (world.screen === SCREEN_TITLE) world.startGame();
      const pilot = makePilot();
      for (let i = 0; i < fast; i += 1) {
        world.step(1 / 60, pilot, true);
        if (world.screen === SCREEN_OVER || world.wave >= 5) { autoDone = true; break; }
      }
      window.__gameState = world.screen === SCREEN_OVER ? 'over' : (world.wave >= 5 ? 'cleared' : 'playing');
    } else if (world.screen === SCREEN_PLAY && !world.paused) {
      world.step(dt, input);
    } else {
      world.step(dt, input); // title ambience: starfield and particles drift
    }
  }
  render(ctx, world, now / 1000);
  requestAnimationFrame(frame);
}

// A small inline autopilot for the ?auto=full playthrough: chase the lowest
// enemy and dodge by strafing away from the nearest incoming bullet.
function makePilot() {
  return {
    left: false, right: false, up: false, down: false, firing: true, pointerActive: false,
    steerX() {
      const p = world.player;
      let threat = null;
      for (const b of world.bullets) {
        if (b.friendly || b.dead) continue;
        if (b.y < p.y && b.y > p.y - 260 && Math.abs(b.x - p.x) < 60) { threat = b; break; }
      }
      if (threat) return threat.x > p.x ? -1 : 1;
      let target = null;
      for (const e of world.enemies) if (!target || e.y > target.y) target = e;
      if (target && Math.abs(target.x - p.x) > 20) return target.x > p.x ? 1 : -1;
      return 0;
    },
    steerY() { return 0; },
  };
}

if (shotName) {
  // Deterministic scene: stage it synchronously, draw once, publish readiness.
  stageShot(shotName, world);
  render(ctx, world, 7);
  window.__shotReady = true;
  window.__gameState = world.screen;
  window.__game = world;
} else {
  window.__game = world;
  window.__gameState = 'title';
  requestAnimationFrame(frame);
}
