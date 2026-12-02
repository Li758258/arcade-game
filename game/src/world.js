// NEON VOID — the game world: one state machine (title / playing / paused /
// game over) holding the player, the enemies, the bullets and the score.
// A step is pure simulation: it takes the input for that step and advances
// everything by `dt`, so the screenshot scenes can play it forward blind.
import { VIEW, PLAYER, BULLETS, SCORING, WAVES } from './config.js';
import { makeRng } from './random.js';
import { Player } from './player.js';
import { WaveDirector, updateEnemy } from './enemies.js';
import { updateBullets, enemyShot, enemySpread, Particles, Popups, Starfield } from './projectiles.js';
import { makePowerup, rollDrop, updatePowerups } from './powerups.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1 << 0;
export const EVENT_WAVE_CLEAR = 1 << 1;

export class World {
  constructor(seed) {
    this.seed = seed === undefined ? (Date.now() % 2147483647) : seed;
    this.rng = makeRng(this.seed);
    this.sounds = null; // set by main.js; world runs silent without it
    this.best = 0;
    this.reset();
  }

  reset() {
    // Re-seed so a reset world replays exactly the same game: the screenshot
    // scenes re-simulate to their busiest moment and must land on the same frame.
    this.rng = makeRng(this.seed);
    const keepBest = this.best || 0;
    this.screen = SCREEN_TITLE;
    this.paused = false;
    this.player = new Player();
    this.enemies = [];
    this.bullets = [];
    this.powerups = [];
    this.particles = new Particles();
    this.popups = new Popups();
    this.stars = new Starfield(this.rng);
    this.director = new WaveDirector(this.rng);
    this.score = 0;
    this.best = keepBest;
    this.lives = PLAYER.startLives;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.grazes = 0;
    this.time = 0;
    this.waveBreak = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
  }

  get waveActive() { return this.director.done && this.enemies.length === 0; }

  startGame() {
    this.reset();
    this.screen = SCREEN_PLAY;
    this.banner = 'WAVE 1';
    this.bannerTimer = 2.0;
    this.director.reset(1);
    this.wave = 1;
  }

  /** Multiplier from the current combo: +10% a level, capped at double. */
  comboMultiplier() {
    return 1 + Math.min(this.combo, SCORING.comboCap) * SCORING.comboStep;
  }

  addScore(base, x, y, label) {
    const gained = Math.round(base * this.comboMultiplier());
    this.score += gained;
    if (x !== undefined) this.popups.add(x, y, `+${gained}${label ? ' ' + label : ''}`, '#ffe600');
    return gained;
  }

  /** One simulation step. `input` is the Input state; `firing` may be forced. Returns an event mask. */
  step(dt, input, firing) {
    this.time += dt;
    this.stars.update(dt, this.screen === SCREEN_PLAY ? 1.6 : 1);
    this.particles.update(dt);
    this.popups.update(dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.screen !== SCREEN_PLAY || this.paused) return EVENT_NONE;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    const player = this.player;
    player.tickTimers(dt);
    player.move(dt, input);
    const wantFire = firing === undefined ? input.firing : firing;
    if (wantFire && player.tryFire(dt, this.bullets) && this.sounds) this.sounds.shoot();

    // Spawn the wave; when it is spent and the field is clear, the wave is won.
    this.director.step(dt, this.enemies);
    if (this.director.done && this.enemies.length === 0) {
      if (this.waveBreak <= 0) {
        const bonus = SCORING.waveClearBonus * this.wave;
        this.score += bonus;
        this.popups.add(VIEW.width / 2, VIEW.height / 2 - 40, `WAVE ${this.wave} CLEAR  +${bonus}`, '#7cff6b');
        if (this.sounds) this.sounds.waveClear();
        this.waveBreak = WAVES.breakSeconds;
        return EVENT_WAVE_CLEAR;
      }
      this.waveBreak -= dt;
      if (this.waveBreak <= 0) {
        this.wave += 1;
        this.director.reset(this.wave);
        this.banner = `WAVE ${this.wave}`;
        this.bannerTimer = 2.0;
      }
    }

    this.updateEnemies(dt);
    updateBullets(this.bullets, dt);
    updatePowerups(this.powerups, dt);
    this.collide();
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.powerups = this.powerups.filter((p) => !p.dead);

    if (this.lives <= 0) {
      this.screen = SCREEN_OVER;
      this.best = Math.max(this.best, this.score);
      if (this.sounds) this.sounds.gameOver();
      return EVENT_OVER;
    }
    return EVENT_NONE;
  }

  updateEnemies(dt) {
    for (const enemy of this.enemies) {
      const action = updateEnemy(enemy, dt, this.player, this.rng);
      if (action && action.wantShot) {
        if (action.spread) this.bullets.push(...enemySpread(enemy.x, enemy.y + enemy.radius, this.player));
        else this.bullets.push(enemyShot(enemy.x, enemy.y + enemy.radius, this.player));
        if (this.sounds) this.sounds.enemyShoot();
      }
      if (enemy.y > VIEW.height + 60) enemy.dead = true; // slipped past: no penalty, no points
    }
  }

  collide() {
    const player = this.player;
    // Player bullets vs enemies.
    for (const b of this.bullets) {
      if (!b.friendly || b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const r = b.radius + e.radius;
        if (dx * dx + dy * dy < r * r) {
          b.dead = true;
          e.hp -= b.damage;
          e.flash = 0.08;
          this.particles.burst(b.x, b.y, e.colour, 4, 140);
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
    }
    // Enemies and their bullets vs the player.
    if (!player.invulnerable) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const r = e.radius + PLAYER.radius - 2;
        if (dx * dx + dy * dy < r * r) { e.dead = true; this.killEnemy(e, true); this.hurtPlayer(); break; }
      }
    }
    if (!player.invulnerable) {
      for (const b of this.bullets) {
        if (b.friendly || b.dead) continue;
        const dx = b.x - player.x;
        const dy = b.y - player.y;
        const r = b.radius + PLAYER.radius - 2;
        if (dx * dx + dy * dy < r * r) { b.dead = true; this.hurtPlayer(); break; }
      }
    }
    // Graze: an enemy bullet that slips past within the graze ring pays a bonus.
    // (Checked on bullets that are near but not colliding: cheap and readable.)
    for (const b of this.bullets) {
      if (b.friendly || b.dead || b.grazed) continue;
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const d2 = dx * dx + dy * dy;
      const gr = BULLETS.grazeRadius + PLAYER.radius;
      if (d2 < gr * gr && b.y > player.y - 4) {
        b.grazed = true;
        this.grazes += 1;
        this.addScore(BULLETS.grazeScore, player.x, player.y - 30, 'GRAZE');
        this.particles.burst(b.x, b.y, '#00e5ff', 3, 90);
        if (this.sounds) this.sounds.graze();
      }
    }
    // Power-up pickups.
    for (const p of this.powerups) {
      if (p.dead) continue;
      const dx = p.x - player.x;
      const dy = p.y - player.y;
      const r = p.radius + PLAYER.radius;
      if (dx * dx + dy * dy < r * r) {
        p.dead = true;
        if (p.kind === 'life') {
          this.lives += 1;
          this.popups.add(player.x, player.y - 30, '+1 LIFE', '#ff6bd6');
        } else {
          player.applyPowerup(p.kind);
          this.popups.add(player.x, player.y - 30, p.kind.toUpperCase() + '!', '#7cff6b');
        }
        if (this.sounds) this.sounds.powerup();
      }
    }
  }

  killEnemy(enemy, rammed) {
    if (enemy.dead && !rammed) return;
    enemy.dead = true;
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = SCORING.comboWindow;
    this.addScore(enemy.score, enemy.x, enemy.y);
    this.particles.burst(enemy.x, enemy.y, enemy.colour, enemy.type === 'elite' ? 42 : 18, enemy.type === 'elite' ? 340 : 260);
    if (this.sounds) this.sounds.explode(enemy.type === 'elite' || enemy.type === 'bomber');
    const drop = rollDrop(this.rng);
    if (drop) this.powerups.push(makePowerup(enemy.x, enemy.y, drop));
  }

  hurtPlayer() {
    const player = this.player;
    if (player.shielded) {
      player.shieldTimer = 0;
      this.popups.add(player.x, player.y - 30, 'SHIELD DOWN', '#7cff6b');
      this.particles.burst(player.x, player.y, '#7cff6b', 16, 240);
      if (this.sounds) this.sounds.hit();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    player.invulnTimer = PLAYER.invulnSeconds;
    player.weapon = 1;
    player.weaponTimer = 0;
    this.shake = 0.35;
    this.particles.burst(player.x, player.y, '#ff2d78', 36, 320);
    if (this.sounds) this.sounds.hit();
    if (this.lives > 0) {
      this.popups.add(player.x, player.y - 40, 'SHIP LOST', '#ff2d78');
    }
  }
}
