// Bullets, explosion particles, floating score popups and the parallax
// starfield: everything that flies, sparks or drifts, in one place.
import { VIEW, BULLETS } from './config.js';

/** Move all bullets; drop the ones that left the screen. */
export function updateBullets(bullets, dt) {
  for (const b of bullets) {
    b.x += (b.vx || 0) * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > VIEW.height + 20 || b.x < -20 || b.x > VIEW.width + 20) b.dead = true;
  }
}

/** An aimed enemy shot from (x, y) toward the player. */
export function enemyShot(x, y, player, speedMul = 1) {
  const dx = player.x - x;
  const dy = player.y - y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = BULLETS.enemySpeed * speedMul;
  return { x, y, vx: (dx / len) * speed, vy: (dy / len) * speed, radius: BULLETS.enemyRadius, friendly: false, damage: 1, dead: false };
}

/** A three-way fan from an elite. */
export function enemySpread(x, y, player) {
  const shots = [enemyShot(x, y, player)];
  const left = enemyShot(x, y, player);
  const right = enemyShot(x, y, player);
  const angle = 0.35;
  const rotate = (s, a) => {
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const vx = s.vx * c - s.vy * sn;
    const vy = s.vx * sn + s.vy * c;
    s.vx = vx; s.vy = vy;
    return s;
  };
  return [rotate(left, -angle), shots[0], rotate(right, angle)];
}

export class Particles {
  constructor() { this.list = []; }

  /** A burst of glowing sparks at (x, y) in `colour`. */
  burst(x, y, colour, count, speed = 260) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, colour, size: 2 + Math.random() * 3 });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
}

export class Popups {
  constructor() { this.list = []; }

  add(x, y, text, colour = '#eaf2ff') {
    this.list.push({ x, y, text, colour, life: 1.1 });
  }

  update(dt) {
    for (const p of this.list) { p.y -= 42 * dt; p.life -= dt; }
    this.list = this.list.filter((p) => p.life > 0);
  }
}

export class Starfield {
  constructor(rng) {
    this.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      for (let i = 0; i < 42; i += 1) {
        this.stars.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, layer, size: 0.6 + layer * 0.7, tw: rng() * Math.PI * 2 });
      }
    }
  }

  update(dt, speedMul = 1) {
    for (const s of this.stars) {
      s.y += (18 + s.layer * 34) * speedMul * dt;
      s.tw += dt * 3;
      if (s.y > VIEW.height) { s.y = -4; s.x = Math.random() * VIEW.width; }
    }
  }
}
