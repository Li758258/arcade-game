// The player's interceptor: movement, firing patterns and the timers for
// its shield, weapon power-ups and post-hit invulnerability.
import { PLAYER, VIEW, POWERUPS } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = VIEW.width / 2;
    this.y = VIEW.height - 90;
    this.fireTimer = 0;
    this.weapon = 1;        // 1 = single shot, 2 = twin, 3 = triple spread
    this.weaponTimer = 0;   // seconds left on the spread power-up
    this.rapidTimer = 0;    // seconds left on rapid fire
    this.shieldTimer = 0;
    this.invulnTimer = 0;
    this.alive = true;
  }

  /** Move by keys or chase the pointer; returns nothing, mutates position. */
  move(dt, input) {
    const px = input.steerX();
    const py = input.steerY();
    if (px === null && input.pointerActive) {
      // Pointer steering: glide toward the pointer, clamped to the play area.
      const dx = input.pointerX - this.x;
      const dy = input.pointerY - this.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.min(dist, PLAYER.speed * 1.15 * dt);
      if (dist > 2) { this.x += (dx / dist) * step; this.y += (dy / dist) * step; }
    } else {
      this.x += (px || 0) * PLAYER.speed * dt;
      this.y += (py || 0) * PLAYER.speed * dt;
    }
    this.x = Math.max(20, Math.min(VIEW.width - 20, this.x));
    this.y = Math.max(PLAYER.minY, Math.min(VIEW.height - 24, this.y));
  }

  /** Tick the power-up timers down; weapon falls back to level 1 when spread ends. */
  tickTimers(dt) {
    if (this.weaponTimer > 0) { this.weaponTimer -= dt; if (this.weaponTimer <= 0) this.weapon = 1; }
    if (this.rapidTimer > 0) this.rapidTimer -= dt;
    if (this.shieldTimer > 0) this.shieldTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
  }

  fireInterval() {
    return this.rapidTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
  }

  /** Spawn the shot(s) for this volley into `bullets`; returns true if fired. */
  tryFire(dt, bullets) {
    this.fireTimer -= dt;
    if (this.fireTimer > 0) return false;
    this.fireTimer = this.fireInterval();
    const speed = PLAYER.bulletSpeed;
    const mk = (dx, dy, vx) => bullets.push({
      x: this.x + dx, y: this.y - 18, vx: vx || 0, vy: -speed,
      radius: 4, friendly: true, damage: PLAYER.bulletDamage, dead: false,
    });
    if (this.weapon >= 3) { mk(-12, 0, -160); mk(0, 0, 0); mk(12, 0, 160); }
    else if (this.weapon === 2) { mk(-10, 0, 0); mk(10, 0, 0); }
    else mk(0, 0, 0);
    return true;
  }

  applyPowerup(kind) {
    if (kind === 'spread') { this.weapon = 3; this.weaponTimer = POWERUPS.spread.seconds; }
    else if (kind === 'rapid') { this.rapidTimer = POWERUPS.rapid.seconds; }
    else if (kind === 'shield') { this.shieldTimer = POWERUPS.shield.seconds; }
  }

  get shielded() { return this.shieldTimer > 0; }
  get invulnerable() { return this.invulnTimer > 0 || this.shieldTimer > 0; }
}
