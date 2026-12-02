// NEON VOID — configuration: one place for every number the game tunes by.
// Canvas is 1280x720; the playfield is the whole canvas with a 64px HUD strip on top.
export const VIEW = { width: 1280, height: 720, hudHeight: 64 };

export const PLAYER = {
  radius: 14,
  speed: 460,          // px per second
  fireInterval: 0.16,  // seconds between shots at weapon level 1
  rapidInterval: 0.09,
  bulletSpeed: 720,
  bulletDamage: 1,
  startLives: 3,
  invulnSeconds: 2.0,  // after being hit
  shieldSeconds: 8.0,
  minY: 120,           // ship may roam the lower two thirds
};

// Enemy roster: hp, score, radius, speed and the colour each type glows.
// Drones drift, weavers zigzag, gunners shoot back, bombers dive at the ship,
// elites (wave 3+) are slow, tough and worth a fortune.
export const ENEMIES = {
  drone:  { hp: 1,  score: 100,  radius: 16, speed: 90,  colour: '#ff2d78' },
  weaver: { hp: 2,  score: 150,  radius: 15, speed: 150, colour: '#ff9f1c' },
  gunner: { hp: 3,  score: 250,  radius: 18, speed: 60,  colour: '#b537f2' },
  bomber: { hp: 5,  score: 400,  radius: 24, speed: 120, colour: '#ff4d4d' },
  elite:  { hp: 12, score: 1000, radius: 34, speed: 42,  colour: '#00e5ff' },
};

export const BULLETS = {
  enemySpeed: 240,
  enemyRadius: 5,
  playerRadius: 4,
  grazeRadius: 30,     // a bullet passing this close without hitting pays a graze bonus
  grazeScore: 25,
};

export const SCORING = {
  comboWindow: 2.5,    // seconds: a kill inside this window after the last one raises the combo
  comboStep: 0.1,      // each combo level adds 10% (capped at +100%)
  comboCap: 10,
  waveClearBonus: 500, // times the wave number just cleared
  powerupDropChance: 0.12,
  lifeDropChance: 0.02,
};

export const WAVES = {
  baseCount: 9,        // enemies in wave 1
  perWave: 4,          // extra enemies each later wave
  spawnInterval: 0.45, // seconds between spawns
  speedGrowth: 0.06,   // +6% enemy speed per wave
  breakSeconds: 2.5,   // breather between waves
};

export const POWERUPS = {
  spread: { colour: '#00e5ff', seconds: 12 },
  rapid:  { colour: '#ffe600', seconds: 10 },
  shield: { colour: '#7cff6b', seconds: 8 },
  life:   { colour: '#ff6bd6', seconds: 0 },
};

export const COLOURS = {
  bg: '#05060f',
  star: '#cdd7ff',
  hud: '#eaf2ff',
  dim: '#8b98c9',
  accent: '#00e5ff',
  warn: '#ff2d78',
};
