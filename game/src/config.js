// config.js — every tuning number for NOVA NET in one place.
// Nothing here knows about the canvas or the DOM: pure values.

export const ARENA = { width: 960, height: 600 };

export const PLAYER = {
  radius: 14,
  accel: 2600, // px/s^2 while a direction key is held
  maxSpeed: 360, // px/s
  drag: 3.2, // velocity damping per second when no key is held
  mouseSteer: 1500, // accel toward the pointer when the mouse is active
  burstRadius: 130, // px cleared by a BURST
  burstCost: 100, // charge (0-100) a BURST spends
  grazeCharge: 34, // charge gained per GRAZE
  startLives: 3,
};

export const MOTE = {
  radius: 10,
  baseScore: 10,
  hotMultiplier: 3, // a mote glowing near a mine pays triple: risk pays
  hotDistance: 90, // px from a mine that makes a mote HOT
  driftMin: 18,
  driftMax: 46,
};

export const MINE = {
  radius: 16,
  grazeDistance: 30, // passing within radius + this counts as a GRAZE
  grazeScore: 25,
  driftMin: 24,
  driftMax: 60,
  spinMin: 0.6,
  spinMax: 1.8,
};

export const COMET = {
  radius: 20,
  speed: 420, // px/s across the arena
  grazeScore: 40,
};

export const WAVES = {
  moteQuotaBase: 12, // motes to scoop before the wave advances
  moteQuotaPerWave: 2,
  moteCapBase: 6,
  moteCapPerWave: 1,
  moteCapMax: 14,
  mineCapBase: 2,
  mineCapPerWave: 1,
  mineCapMax: 12,
  driftPerWave: 6, // extra drift speed per wave
  waveBonusPerWave: 100, // +100 x wave number on wave clear
  cometFromWave: 3,
  cometEverySec: 12,
};

export const COMBO = {
  max: 8, // combo multiplier caps at x8
  moteScorePerCombo: 10, // each combo step adds this to a mote's value
};

// Juice for the BURST: a short freeze + a shake so the clear lands hard.
export const FX = {
  burstShakeBase: 8, // px of shake on every BURST
  burstShakePerClear: 2, // extra shake per threat cleared
  burstShakeMax: 20,
  hitStopBaseSec: 0.05, // freeze length when the BURST clears something
  hitStopPerClearSec: 0.012,
  hitStopMaxSec: 0.12,
  dangerRingRadius: 260, // px: nearest threat inside this gets the warning ring
};

export const COLORS = {
  background: '#050914',
  star: '#8fa8d8',
  gold: '#ffc93c',
  goldHot: '#ff7a3c',
  mine: '#ff3b5c',
  mineCore: '#7a0e22',
  player: '#37e6ff',
  playerNet: '#9ff3ff',
  comet: '#ff5ce1',
  hudText: '#f4f7ff',
  hudDim: '#8fa8d8',
  burstBar: '#37e6ff',
  danger: '#ff3b5c',
};
