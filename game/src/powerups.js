// Power-ups: the floating capsules enemies drop, and what each one does.
// Spread (triple shot), Rapid (faster fire), Shield (one free hit) and the
// rare 1UP (an extra life). They drift down slowly and bob so they are easy
// to spot against the starfield.
import { VIEW, POWERUPS } from './config.js';

export const POWERUP_KINDS = ['spread', 'rapid', 'shield', 'life'];

export function makePowerup(x, y, kind) {
  return { x, y, kind, t: 0, vy: 70, radius: 15, dead: false };
}

/** Roll a drop for a killed enemy: 12% drop, of which a small slice is a life. */
export function rollDrop(rng) {
  const roll = rng();
  if (roll > 0.12) return null;
  if (rng() < 0.02 / 0.12) return 'life';
  const kinds = ['spread', 'rapid', 'shield'];
  return kinds[Math.floor(rng() * kinds.length)];
}

export function powerupLabel(kind) {
  switch (kind) {
    case 'spread': return 'SPREAD';
    case 'rapid': return 'RAPID';
    case 'shield': return 'SHIELD';
    case 'life': return '1UP';
    default: return '?';
  }
}

export function powerupColour(kind) {
  return POWERUPS[kind].colour;
}

export function updatePowerups(list, dt) {
  for (const p of list) {
    p.t += dt;
    p.y += p.vy * dt;
    if (p.y > VIEW.height + 24) p.dead = true;
  }
}
