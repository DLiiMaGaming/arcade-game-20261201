// entities.js — the things that drift, shine and explode in the nebula.
// Pure data + movement; the game loop owns collisions and scoring.

import { ARENA, MOTE, MINE, COMET, WAVES } from './config.js';
import { range, angle } from './random.js';

export function makePlayer() {
  return {
    kind: 'player',
    x: ARENA.width / 2,
    y: ARENA.height - 120,
    vx: 0,
    vy: 0,
    radius: 14,
    angle: -Math.PI / 2, // nose points up
    invulnerableUntil: 0,
    trail: [], // recent positions, drawn as a fading wake
  };
}

export function spawnMote(rng, wave, mines) {
  const m = {
    kind: 'mote',
    x: range(rng, 40, ARENA.width - 40),
    y: range(rng, 70, ARENA.height - 90),
    vx: 0,
    vy: 0,
    radius: MOTE.radius,
    pulse: range(rng, 0, Math.PI * 2),
    hot: false,
    born: 0,
  };
  const speed = range(rng, MOTE.driftMin, MOTE.driftMax) + wave * WAVES.driftPerWave * 0.4;
  const a = angle(rng);
  m.vx = Math.cos(a) * speed;
  m.vy = Math.sin(a) * speed * 0.6;
  m.hot = mines.some((mine) => Math.hypot(mine.x - m.x, mine.y - m.y) < MOTE.hotDistance);
  return m;
}

export function spawnMine(rng, wave, px, py) {
  // Never spawn on top of the player: at least 180 px away.
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 12; tries++) {
    x = range(rng, 40, ARENA.width - 40);
    y = range(rng, 70, ARENA.height - 70);
    if (Math.hypot(x - px, y - py) > 180) break;
  }
  const speed = range(rng, MINE.driftMin, MINE.driftMax) + wave * WAVES.driftPerWave;
  const a = angle(rng);
  return {
    kind: 'mine',
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    radius: MINE.radius,
    spin: range(rng, MINE.spinMin, MINE.spinMax) * (rng() < 0.5 ? -1 : 1),
    rot: range(rng, 0, Math.PI * 2),
    grazed: false, // one GRAZE bonus per mine, then it must be re-armed by distance
    born: 0,
  };
}

export function spawnComet(rng, wave) {
  // A comet sweeps straight across the arena from one edge to the other.
  const fromLeft = rng() < 0.5;
  const y = range(rng, 90, ARENA.height - 120);
  return {
    kind: 'comet',
    x: fromLeft ? -40 : ARENA.width + 40,
    y,
    vx: (fromLeft ? 1 : -1) * (COMET.speed + wave * 12),
    vy: range(rng, -40, 40),
    radius: COMET.radius,
    grazed: false,
    trail: [],
  };
}

export function spawnParticle(rng, x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = angle(rng);
    const s = range(rng, speed * 0.3, speed);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: range(rng, 2, 5),
    });
  }
  return parts;
}

export function makeFloatingText(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

// Bounce a drifter off the arena walls, keeping it inside the playfield.
export function bounceInArena(e) {
  if (e.x < e.radius) {
    e.x = e.radius;
    e.vx = Math.abs(e.vx);
  } else if (e.x > ARENA.width - e.radius) {
    e.x = ARENA.width - e.radius;
    e.vx = -Math.abs(e.vx);
  }
  if (e.y < 56 + e.radius) {
    e.y = 56 + e.radius;
    e.vy = Math.abs(e.vy);
  } else if (e.y > ARENA.height - e.radius) {
    e.y = ARENA.height - e.radius;
    e.vy = -Math.abs(e.vy);
  }
}

export function moveDrifter(e, dt) {
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  bounceInArena(e);
}
