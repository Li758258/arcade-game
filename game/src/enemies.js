// Enemies: five types, each with its own movement pattern, and the wave
// director that decides what spawns, in what formation, and when.
import { ENEMIES, VIEW, WAVES } from './config.js';
import { pickWeighted, randInt } from './random.js';

let nextId = 1;

export function makeEnemy(type, x, y, wave, rng) {
  const def = ENEMIES[type];
  const speed = def.speed * (1 + (wave - 1) * WAVES.speedGrowth);
  return {
    id: nextId += 1,
    type, x, y,
    hp: def.hp, maxHp: def.hp,
    radius: def.radius, speed,
    score: def.score, colour: def.colour,
    t: 0,                       // age in seconds, drives the movement pattern
    baseX: x,                   // anchor for sine / zigzag drift
    fireTimer: 1.2 + rng() * 1.6,
    diveVx: 0, diveVy: 0,
    diving: false,
    flash: 0,                   // hit flash, seconds left
    dead: false,
  };
}

/** Which types may appear in this wave, weighted toward the cheap ones. */
function waveTable(wave) {
  const table = [
    { value: 'drone', weight: 10 },
    { value: 'weaver', weight: wave >= 2 ? 6 : 0 },
    { value: 'gunner', weight: wave >= 2 ? 4 : 0 },
    { value: 'bomber', weight: wave >= 3 ? 3 : 0 },
    { value: 'elite', weight: wave >= 3 ? 1 : 0 },
  ];
  return table.filter((entry) => entry.weight > 0);
}

/** One spawn formation: a row, a V, a column or a scattered line. */
function formationPositions(kind, count, rng) {
  const positions = [];
  if (kind === 'row') {
    const gap = VIEW.width / (count + 1);
    for (let i = 0; i < count; i += 1) positions.push({ x: gap * (i + 1), y: -30 - (i % 2) * 40 });
  } else if (kind === 'vee') {
    for (let i = 0; i < count; i += 1) positions.push({ x: VIEW.width / 2 + (i - (count - 1) / 2) * 90, y: -30 - Math.abs(i - (count - 1) / 2) * 55 });
  } else if (kind === 'column') {
    const x = 120 + rng() * (VIEW.width - 240);
    for (let i = 0; i < count; i += 1) positions.push({ x, y: -30 - i * 55 });
  } else {
    for (let i = 0; i < count; i += 1) positions.push({ x: 80 + rng() * (VIEW.width - 160), y: -30 - rng() * 160 });
  }
  return positions;
}

/** Advance one enemy by `dt`; may set `wantShot` when a gunner fires. */
export function updateEnemy(enemy, dt, player, rng) {
  enemy.t += dt;
  if (enemy.flash > 0) enemy.flash -= dt;
  switch (enemy.type) {
    case 'drone':
      enemy.y += enemy.speed * dt;
      enemy.x = enemy.baseX + Math.sin(enemy.t * 2.2) * 46;
      break;
    case 'weaver':
      enemy.y += enemy.speed * 0.8 * dt;
      enemy.x = enemy.baseX + Math.sin(enemy.t * 4.5) * 130;
      break;
    case 'gunner':
      enemy.y += enemy.speed * dt;
      if (enemy.y > 150) enemy.y = 150 + Math.sin(enemy.t * 1.4) * 40;
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && enemy.y > 0 && enemy.y < player.y) {
        enemy.fireTimer = 2.2 + rng() * 1.2;
        return { wantShot: true };
      }
      break;
    case 'bomber':
      if (!enemy.diving && enemy.y > 120 && Math.abs(enemy.x - player.x) < 140) {
        enemy.diving = true;
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        enemy.diveVx = (dx / len) * enemy.speed * 2.4;
        enemy.diveVy = (dy / len) * enemy.speed * 2.4;
      }
      if (enemy.diving) { enemy.x += enemy.diveVx * dt; enemy.y += enemy.diveVy * dt; }
      else enemy.y += enemy.speed * dt;
      break;
    case 'elite':
      enemy.y += enemy.speed * dt;
      if (enemy.y > 130) enemy.y = 130 + Math.sin(enemy.t * 0.9) * 30;
      enemy.x = enemy.baseX + Math.sin(enemy.t * 1.1) * 90;
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && enemy.y > 0) {
        enemy.fireTimer = 1.6 + rng() * 0.8;
        return { wantShot: true, spread: true };
      }
      break;
    default: break;
  }
  return null;
}

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.reset(1);
  }

  reset(wave) {
    this.wave = wave;
    this.toSpawn = WAVES.baseCount + (wave - 1) * WAVES.perWave;
    this.spawnTimer = 0.4;
    this.formations = ['row', 'vee', 'column', 'scatter'];
  }

  /** Spawn due enemies into `list`; returns how many spawned this step. */
  step(dt, list) {
    if (this.toSpawn <= 0) return 0;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return 0;
    this.spawnTimer = WAVES.spawnInterval;
    const kind = this.formations[Math.floor(this.rng() * this.formations.length)];
    const batch = Math.min(this.toSpawn, 1 + Math.floor(this.rng() * 3));
    const positions = formationPositions(kind, batch, this.rng);
    for (const pos of positions) {
      const type = pickWeighted(this.rng, waveTable(this.wave));
      list.push(makeEnemy(type, pos.x, pos.y, this.wave, this.rng));
      this.toSpawn -= 1;
    }
    return positions.length;
  }

  get done() { return this.toSpawn <= 0; }
}

export { randInt };
