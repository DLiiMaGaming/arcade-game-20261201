// game.js — the state machine: title, playing, paused, game over.
// Owns scoring, waves, collisions, GRAZE and BURST. Rendering lives in
// render.js; this file only decides what happens.

import { ARENA, PLAYER, MOTE, MINE, COMET, WAVES, COMBO, FX } from './config.js';
import { makeRng, range } from './random.js';
import {
  makePlayer,
  spawnMote,
  spawnMine,
  spawnComet,
  spawnParticle,
  makeFloatingText,
  moveDrifter,
} from './entities.js';

export const STATES = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };

export function createGame() {
  return {
    state: STATES.TITLE,
    rng: makeRng((Date.now() % 2147483647) || 1),
    player: makePlayer(),
    motes: [],
    mines: [],
    comets: [],
    particles: [],
    texts: [],
    stars: [],
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    scoopedThisWave: 0,
    burst: 0, // 0-100 charge
    time: 0,
    waveTime: 0,
    cometTimer: WAVES.cometEverySec,
    deathCause: '',
    deathDetail: '',
    banner: '',
    bannerUntil: 0,
    shake: 0,
    hitStop: 0, // seconds of frozen frame after a BURST clear
    nearestThreat: null, // {x, y, r} of the closest mine/comet inside the danger ring
    startedAt: 0,
  };
}

export function moteQuota(game) {
  return WAVES.moteQuotaBase + game.wave * WAVES.moteQuotaPerWave;
}

export function moteCap(game) {
  return Math.min(WAVES.moteCapBase + game.wave * WAVES.moteCapPerWave, WAVES.moteCapMax);
}

export function mineCap(game) {
  return Math.min(WAVES.mineCapBase + game.wave * WAVES.mineCapPerWave, WAVES.mineCapMax);
}

export function buildStarfield(game) {
  const rng = makeRng(1337);
  game.stars = [];
  for (let i = 0; i < 110; i++) {
    game.stars.push({
      x: range(rng, 0, ARENA.width),
      y: range(rng, 0, ARENA.height),
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
}

function showBanner(game, text, seconds) {
  game.banner = text;
  game.bannerUntil = game.time + seconds;
}

export function startRun(game, audio) {
  game.state = STATES.PLAYING;
  game.player = makePlayer();
  game.motes = [];
  game.mines = [];
  game.comets = [];
  game.particles = [];
  game.texts = [];
  game.score = 0;
  game.lives = PLAYER.startLives;
  game.wave = 1;
  game.combo = 0;
  game.scoopedThisWave = 0;
  game.burst = 0;
  game.waveTime = 0;
  game.cometTimer = WAVES.cometEverySec;
  game.deathCause = '';
  game.deathDetail = '';
  game.hitStop = 0;
  game.nearestThreat = null;
  game.startedAt = game.time;
  showBanner(game, 'WAVE 1 — SCOOP THE GOLD, DODGE THE RED', 2.4);
  if (audio) audio.waveUp();
}

function advanceWave(game, audio) {
  game.wave += 1;
  game.scoopedThisWave = 0;
  const bonus = WAVES.waveBonusPerWave * game.wave;
  game.score += bonus;
  game.texts.push(
    makeFloatingText(ARENA.width / 2, ARENA.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffc93c'),
  );
  let line = `WAVE ${game.wave}`;
  if (game.wave === WAVES.cometFromWave) line += ' — COMETS INBOUND';
  else if (game.wave === 2) line += ' — MINE CHAINS';
  else if (game.wave >= 4) line += ' — FASTER DRIFT';
  showBanner(game, line, 2.2);
  if (audio) audio.waveUp();
}

function hurtPlayer(game, cause, detail, audio) {
  if (game.time < game.player.invulnerableUntil) return;
  game.lives -= 1;
  game.combo = 0;
  game.shake = 14;
  game.particles.push(
    ...spawnParticle(game.rng, game.player.x, game.player.y, '#ff3b5c', 26, 260),
  );
  game.particles.push(
    ...spawnParticle(game.rng, game.player.x, game.player.y, '#37e6ff', 14, 180),
  );
  if (audio) audio.death();
  if (game.lives <= 0) {
    game.state = STATES.OVER;
    game.deathCause = cause;
    game.deathDetail = detail;
    game.best = Math.max(game.best, game.score);
  } else {
    game.player.invulnerableUntil = game.time + 2;
    game.player.x = ARENA.width / 2;
    game.player.y = ARENA.height - 120;
    game.player.vx = 0;
    game.player.vy = 0;
    showBanner(game, `${cause} — HULL ${game.lives} LEFT`, 1.6);
  }
}

function fireBurst(game, audio) {
  if (game.burst < PLAYER.burstCost || game.state !== STATES.PLAYING) return;
  game.burst -= PLAYER.burstCost;
  const p = game.player;
  let cleared = 0;
  let gained = 0;
  game.mines = game.mines.filter((m) => {
    if (Math.hypot(m.x - p.x, m.y - p.y) <= PLAYER.burstRadius + m.radius) {
      cleared += 1;
      gained += 50;
      game.particles.push(...spawnParticle(game.rng, m.x, m.y, '#ff3b5c', 10, 200));
      return false;
    }
    return true;
  });
  game.comets = game.comets.filter((c) => {
    if (Math.hypot(c.x - p.x, c.y - p.y) <= PLAYER.burstRadius + c.radius) {
      cleared += 1;
      gained += 80;
      game.particles.push(...spawnParticle(game.rng, c.x, c.y, '#ff5ce1', 12, 220));
      return false;
    }
    return true;
  });
  game.score += gained;
  game.particles.push(...spawnParticle(game.rng, p.x, p.y, '#37e6ff', 30, 320));
  // Juice: the clear lands with a shake and a short frozen frame, scaled
  // by how many threats it removed — a BURST that clears five mines
  // feels five times heavier than one that clears nothing.
  game.shake = Math.min(
    FX.burstShakeMax,
    Math.max(game.shake, FX.burstShakeBase + cleared * FX.burstShakePerClear),
  );
  if (cleared > 0) {
    game.hitStop = Math.min(
      FX.hitStopMaxSec,
      FX.hitStopBaseSec + cleared * FX.hitStopPerClearSec,
    );
  }
  game.texts.push(
    makeFloatingText(p.x, p.y - 30, cleared > 0 ? `BURST! +${gained}` : 'BURST! (CLEAR)', '#37e6ff'),
  );
  if (audio) audio.burst();
}

function scoopMote(game, mote, audio) {
  game.combo = Math.min(game.combo + 1, COMBO.max);
  const base = MOTE.baseScore + (game.combo - 1) * COMBO.moteScorePerCombo;
  const value = mote.hot ? base * MOTE.hotMultiplier : base;
  game.score += value;
  game.scoopedThisWave += 1;
  game.particles.push(...spawnParticle(game.rng, mote.x, mote.y, '#ffc93c', 8, 140));
  game.texts.push(
    makeFloatingText(
      mote.x,
      mote.y - 14,
      mote.hot ? `HOT +${value}` : `+${value}`,
      mote.hot ? '#ff7a3c' : '#ffc93c',
    ),
  );
  if (audio) audio.pickup(game.combo);
  if (game.scoopedThisWave >= moteQuota(game)) advanceWave(game, audio);
}

function graze(game, x, y, points, audio) {
  game.score += points;
  game.burst = Math.min(100, game.burst + PLAYER.grazeCharge);
  game.particles.push(...spawnParticle(game.rng, x, y, '#37e6ff', 6, 120));
  game.texts.push(makeFloatingText(x, y - 16, `GRAZE +${points}`, '#37e6ff'));
  if (audio) audio.graze();
}

function updatePlaying(game, input, audio, dt) {
  const p = game.player;
  const s = input.state;

  // Steering: keys accelerate at once; the pointer steers while it is active.
  let ax = 0;
  let ay = 0;
  if (s.left) ax -= PLAYER.accel;
  if (s.right) ax += PLAYER.accel;
  if (s.up) ay -= PLAYER.accel;
  if (s.down) ay += PLAYER.accel;
  if (ax === 0 && ay === 0 && s.mouseActive) {
    const dx = s.mouseX - p.x;
    const dy = s.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      ax = (dx / d) * PLAYER.mouseSteer;
      ay = (dy / d) * PLAYER.mouseSteer;
    }
  }
  p.vx += ax * dt;
  p.vy += ay * dt;
  const damp = Math.exp(-PLAYER.drag * dt);
  if (ax === 0) p.vx *= damp;
  if (ay === 0) p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(p.radius, Math.min(ARENA.width - p.radius, p.x));
  p.y = Math.max(56 + p.radius, Math.min(ARENA.height - p.radius, p.y));
  if (speed > 20) p.angle = Math.atan2(p.vy, p.vx);
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.pop();

  if (s.burstPressed) fireBurst(game, audio);

  // Keep the field stocked: motes and mines drift in up to their caps.
  while (game.motes.length < moteCap(game)) {
    game.motes.push(spawnMote(game.rng, game.wave, game.mines));
  }
  while (game.mines.length < mineCap(game)) {
    const m = spawnMine(game.rng, game.wave, p.x, p.y);
    m.born = game.time;
    game.mines.push(m);
  }
  if (game.wave >= WAVES.cometFromWave) {
    game.cometTimer -= dt;
    if (game.cometTimer <= 0) {
      game.comets.push(spawnComet(game.rng, game.wave));
      game.cometTimer = WAVES.cometEverySec;
    }
  }

  // Motes drift and pulse; HOT motes re-check their nearest mine.
  for (const m of game.motes) {
    moveDrifter(m, dt);
    m.pulse += dt * 4;
    m.hot = game.mines.some(
      (mine) => Math.hypot(mine.x - m.x, mine.y - m.y) < MOTE.hotDistance,
    );
  }
  for (const m of game.mines) {
    moveDrifter(m, dt);
    m.rot += m.spin * dt;
  }
  for (const c of game.comets) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.trail.unshift({ x: c.x, y: c.y });
    if (c.trail.length > 10) c.trail.pop();
  }
  game.comets = game.comets.filter(
    (c) => c.x > -80 && c.x < ARENA.width + 80 && c.y > -80 && c.y < ARENA.height + 80,
  );

  // Nearest threat: the closest mine or comet inside the danger radius.
  // The renderer rings it, so the player always reads what can kill them
  // next instead of discovering it by dying to it.
  let nearest = null;
  let nearestD = FX.dangerRingRadius;
  for (const m of game.mines) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = { x: m.x, y: m.y, r: m.radius };
    }
  }
  for (const c of game.comets) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = { x: c.x, y: c.y, r: c.radius };
    }
  }
  game.nearestThreat = nearest;

  // Scoop motes.
  game.motes = game.motes.filter((m) => {
    if (Math.hypot(m.x - p.x, m.y - p.y) < m.radius + p.radius + 4) {
      scoopMote(game, m, audio);
      return false;
    }
    return true;
  });

  // Mines: a touch costs a hull plate; a close pass pays GRAZE.
  const vulnerable = game.time >= p.invulnerableUntil;
  for (const m of game.mines) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (vulnerable && d < m.radius + p.radius - 2) {
      hurtPlayer(game, 'VOID MINE', `WAVE ${game.wave}`, audio);
      game.mines = game.mines.filter((x) => x !== m);
      if (game.state !== STATES.PLAYING) return;
      break;
    }
    if (!m.grazed && d < m.radius + p.radius + MINE.grazeDistance && d >= m.radius + p.radius) {
      m.grazed = true;
      graze(game, p.x, p.y - 20, MINE.grazeScore, audio);
    } else if (m.grazed && d > m.radius + p.radius + MINE.grazeDistance + 60) {
      m.grazed = false; // far away again: the next close pass pays again
    }
  }

  // Comets: same rules, bigger stakes.
  for (const c of game.comets) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (vulnerable && d < c.radius + p.radius - 2) {
      hurtPlayer(game, 'COMET SWEEP', `WAVE ${game.wave}`, audio);
      game.comets = game.comets.filter((x) => x !== c);
      if (game.state !== STATES.PLAYING) return;
      break;
    }
    if (!c.grazed && d < c.radius + p.radius + MINE.grazeDistance && d >= c.radius + p.radius) {
      c.grazed = true;
      graze(game, p.x, p.y - 20, COMET.grazeScore, audio);
    } else if (c.grazed && d > c.radius + p.radius + MINE.grazeDistance + 80) {
      c.grazed = false;
    }
  }

  game.waveTime += dt;
}

function updateFx(game, dt) {
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.exp(-2 * dt);
    pt.vy *= Math.exp(-2 * dt);
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const t of game.texts) {
    t.y -= 34 * dt;
    t.life -= dt;
  }
  game.texts = game.texts.filter((t) => t.life > 0);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 40);
}

export function updateGame(game, input, audio, dt) {
  // Hit-stop: while the freeze lasts, nothing moves and nothing spawns —
  // the frame holds so the BURST clear reads. Input edges are still
  // consumed so a press during the freeze is not replayed twice.
  if (game.hitStop > 0) {
    game.hitStop -= dt;
    input.refresh(performance.now());
    input.consumeEdges();
    return;
  }
  game.time += dt;
  input.refresh(performance.now());
  const s = input.state;

  if (s.mutePressed && audio) audio.toggleMute();
  if (s.pausePressed && game.state === STATES.PLAYING) game.state = STATES.PAUSED;
  else if (s.pausePressed && game.state === STATES.PAUSED) game.state = STATES.PLAYING;

  switch (game.state) {
    case STATES.TITLE:
      if (s.startPressed || s.burstPressed || s.anyKey) {
        if (audio) audio.unlock();
        startRun(game, audio);
      }
      break;
    case STATES.PLAYING:
      updatePlaying(game, input, audio, dt);
      break;
    case STATES.PAUSED:
      break;
    case STATES.OVER:
      if (s.restartPressed || s.startPressed) {
        if (audio) audio.click();
        startRun(game, audio);
      }
      break;
    default:
      break;
  }

  updateFx(game, dt);
  input.consumeEdges();
}
