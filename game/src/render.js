// All drawing: the starfield, the ships, the bullets, the particles and the
// HUD — score at the top, lives in a corner, the wave number, and the
// title / pause / game-over screens. One function per screen keeps the
// frame readable at a glance when the screenshots are shrunk.
import { VIEW, PLAYER, COLOURS } from './config.js';
import { SCREEN_TITLE, SCREEN_OVER } from './world.js';
import { powerupColour, powerupLabel } from './powerups.js';

function glow(ctx, colour, blur) {
  ctx.shadowColor = colour;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) { ctx.shadowBlur = 0; }

/** The player's interceptor: a swept dart with a glowing engine flame. */
export function drawPlayer(ctx, player, time) {
  if (!player.alive) return;
  if (player.invulnTimer > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  const { x, y } = player;
  ctx.save();
  ctx.translate(x, y);
  // Engine flame, flickering.
  const flame = 14 + Math.sin(time * 31) * 5;
  ctx.beginPath();
  ctx.moveTo(-5, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(5, 12);
  ctx.closePath();
  glow(ctx, '#ff9f1c', 14);
  ctx.fillStyle = '#ffb347';
  ctx.fill();
  noGlow(ctx);
  // Hull.
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 7);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  glow(ctx, '#00e5ff', 16);
  ctx.fillStyle = '#0b2a3a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#00e5ff';
  ctx.stroke();
  noGlow(ctx);
  // Cockpit.
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#bff6ff';
  ctx.fill();
  if (player.shielded) {
    ctx.beginPath();
    ctx.arc(0, 0, 26 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(124, 255, 107, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Each enemy type is a distinct shape and colour, so the threat reads instantly. */
export function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : e.colour;
  ctx.strokeStyle = e.colour;
  ctx.lineWidth = 2;
  glow(ctx, e.colour, 14);
  switch (e.type) {
    case 'drone':
      ctx.beginPath();
      ctx.moveTo(0, 16); ctx.lineTo(15, -10); ctx.lineTo(0, -4); ctx.lineTo(-15, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'weaver':
      ctx.rotate(Math.sin(e.t * 4.5) * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -15); ctx.lineTo(14, 0); ctx.lineTo(0, 15); ctx.lineTo(-14, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'gunner':
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * 18;
        const py = Math.sin(a) * 18;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#05060f'; ctx.fill();
      break;
    case 'bomber':
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI / 4) * i;
        const r = i % 2 === 0 ? 24 : 13;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'elite': {
      ctx.rotate(e.t * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? 34 : 16;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    default: break;
  }
  noGlow(ctx);
  // Hit points for the tough ones, as a thin bar.
  if (e.maxHp > 2 && e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-18, -e.radius - 10, 36, 4);
    ctx.fillStyle = e.colour;
    ctx.fillRect(-18, -e.radius - 10, 36 * (e.hp / e.maxHp), 4);
  }
  ctx.restore();
}

function drawBullets(ctx, bullets) {
  for (const b of bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.friendly) {
      glow(ctx, '#00e5ff', 10);
      ctx.fillStyle = '#aef7ff';
      ctx.fillRect(-2, -9, 4, 18);
    } else {
      glow(ctx, '#ff2d78', 12);
      ctx.fillStyle = '#ff5c8a';
      ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  noGlow(ctx);
}

function drawPowerups(ctx, powerups, time) {
  for (const p of powerups) {
    const bob = Math.sin(p.t * 4) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    const colour = powerupColour(p.kind);
    glow(ctx, colour, 14);
    ctx.fillStyle = 'rgba(5, 6, 15, 0.9)';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = colour;
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerupLabel(p.kind), 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of popups.list) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawStars(ctx, stars, time) {
  for (const s of stars.stars) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(s.tw) + s.layer * 0.15;
    ctx.fillStyle = COLOURS.star;
    ctx.fillRect(s.x, s.y, s.size, s.size * 2.2);
  }
  ctx.globalAlpha = 1;
}

/** The HUD: score big at the top centre, lives top-left, wave top-right. */
function drawHud(ctx, world) {
  ctx.save();
  // Top strip.
  ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, VIEW.hudHeight); ctx.lineTo(VIEW.width, VIEW.hudHeight); ctx.stroke();
  ctx.textBaseline = 'middle';
  // Lives, top-left, as little ships.
  ctx.fillStyle = COLOURS.hud;
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SHIPS', 24, 22);
  for (let i = 0; i < Math.max(0, world.lives); i += 1) {
    const x = 96 + i * 26;
    ctx.save();
    ctx.translate(x, 22);
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(7, 7); ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fillStyle = '#00e5ff';
    ctx.fill();
    ctx.restore();
  }
  if (world.player.shielded) {
    ctx.fillStyle = '#7cff6b';
    ctx.fillText('SHIELD', 24, 46);
  }
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.fillText('SCORE', VIEW.width / 2, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 42);
  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.fillText('WAVE', VIEW.width - 24, 16);
  ctx.fillStyle = '#ffe600';
  ctx.font = 'bold 28px "Courier New", monospace';
  ctx.fillText(String(world.wave).padStart(2, '0'), VIEW.width - 24, 40);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(`BEST ${String(Math.max(world.best, world.score)).padStart(6, '0')}`, VIEW.width - 24, 56);
  // Combo meter, under the score while it lives.
  if (world.combo >= 2) {
    const w = 160;
    const frac = world.comboTimer / 2.5;
    ctx.fillStyle = 'rgba(255, 230, 0, 0.25)';
    ctx.fillRect(VIEW.width / 2 - w / 2, 60, w, 5);
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(VIEW.width / 2 - w / 2, 60, w * frac, 5);
    ctx.fillStyle = '#ffe600';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${world.combo}  +${Math.round((world.comboMultiplier() - 1) * 100)}%`, VIEW.width / 2, 78);
  }
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px "Courier New", monospace';
  glow(ctx, '#00e5ff', 26);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(world.banner, VIEW.width / 2, VIEW.height / 2 - 60);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 92px "Courier New", monospace';
  glow(ctx, '#00e5ff', 34);
  ctx.fillStyle = '#eaf7ff';
  ctx.fillText('NEON VOID', VIEW.width / 2, 250);
  ctx.globalAlpha = 1;
  noGlow(ctx);
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillStyle = '#ff9f1c';
  ctx.fillText('— LAST INTERCEPTOR OF THE DRIFT —', VIEW.width / 2, 310);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = '16px "Courier New", monospace';
  ctx.fillText('Blast the swarm. Chain kills for combo. Graze bullets for bonus.', VIEW.width / 2, 380);
  ctx.fillText('Grab capsules: SPREAD · RAPID · SHIELD · 1UP', VIEW.width / 2, 410);
  ctx.fillStyle = '#ffe600';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('ENTER or CLICK to launch  ·  ← → ↑ ↓ / mouse to fly  ·  SPACE / hold click to fire', VIEW.width / 2, 480);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText('P pause   ·   M mute   ·   R instant restart', VIEW.width / 2, 520);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 56px "Courier New", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '18px "Courier New", monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 40);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 6, 15, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 76px "Courier New", monospace';
  glow(ctx, '#ff2d78', 30);
  ctx.fillStyle = '#ff5c8a';
  ctx.fillText('GAME OVER', VIEW.width / 2, 240);
  noGlow(ctx);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Courier New", monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 380);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = '20px "Courier New", monospace';
  ctx.fillText(`WAVE ${world.wave}   ·   ${world.kills} KILLS   ·   ${world.grazes} GRAZES   ·   BEST ${String(Math.max(world.best, world.score)).padStart(6, '0')}`, VIEW.width / 2, 450);
  ctx.fillStyle = '#ffe600';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('ENTER or CLICK to fly again', VIEW.width / 2, 520);
  ctx.restore();
}

/** Draw one whole frame for `world` at `time` seconds. */
export function render(ctx, world, time) {
  ctx.save();
  if (world.shake > 0) {
    const m = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  ctx.fillStyle = COLOURS.bg;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
  // A faint nebula: two big soft radial blobs, drawn cheaply.
  const neb = ctx.createRadialGradient(200, 160, 20, 200, 160, 420);
  neb.addColorStop(0, 'rgba(181, 55, 242, 0.14)');
  neb.addColorStop(1, 'rgba(181, 55, 242, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const neb2 = ctx.createRadialGradient(1080, 560, 20, 1080, 560, 460);
  neb2.addColorStop(0, 'rgba(0, 229, 255, 0.10)');
  neb2.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStars(ctx, world.stars, time);
  for (const e of world.enemies) drawEnemy(ctx, e);
  drawPowerups(ctx, world.powerups, time);
  drawBullets(ctx, world.bullets);
  if (world.screen !== SCREEN_OVER) drawPlayer(ctx, world.player, time);
  drawParticles(ctx, world.particles);
  if (world.screen !== SCREEN_TITLE) drawPopups(ctx, world.popups); // popups would print over the title text
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world, time);
  else if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  else if (world.paused) drawPaused(ctx);
  ctx.restore();
}
