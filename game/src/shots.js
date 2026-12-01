// shots.js — deterministic staging for screenshots, driven by the URL:
//   ?shot=title | play | wave | over   (&seed=N, default 7)
// Every staged state is built by the game's own spawn functions with a
// fixed seed, so each screenshot is a real render of the game's code —
// never a mock, never an edited frame.

import { ARENA } from './config.js';
import { makeRng } from './random.js';
import { STATES, moteCap, mineCap, buildStarfield } from './game.js';
import { spawnMote, spawnMine, spawnComet, makeFloatingText } from './entities.js';

function seedField(game, seed, wave, moteCount, mineCount, withComet) {
  game.rng = makeRng(seed);
  game.wave = wave;
  game.motes = [];
  game.mines = [];
  game.comets = [];
  game.particles = [];
  game.texts = [];
  for (let i = 0; i < mineCount; i++) {
    const m = spawnMine(game.rng, wave, game.player.x, game.player.y);
    m.born = game.time;
    game.mines.push(m);
  }
  for (let i = 0; i < moteCount; i++) {
    game.motes.push(spawnMote(game.rng, wave, game.mines));
  }
  if (withComet) {
    const c = spawnComet(game.rng, wave);
    c.x = ARENA.width * 0.62;
    c.y = 210;
    game.comets.push(c);
  }
}

function nudgeNearPlayer(game) {
  // Pull a few motes and one mine close to the ship so the frame reads as
  // a live chase, not an empty field.
  const p = game.player;
  if (game.motes[0]) {
    game.motes[0].x = p.x + 120;
    game.motes[0].y = p.y - 70;
  }
  if (game.motes[1]) {
    game.motes[1].x = p.x - 150;
    game.motes[1].y = p.y + 40;
  }
  if (game.mines[0]) {
    game.mines[0].x = p.x + 190;
    game.mines[0].y = p.y + 90;
    game.mines[0].grazed = false;
  }
}

export function applyShot(game, params) {
  const shot = params.get('shot') || 'play';
  const seed = Number(params.get('seed') || 7);
  buildStarfield(game);
  game.time = 12; // steady starfield twinkle, banners settled

  if (shot === 'title') {
    game.state = STATES.TITLE;
    game.score = 0;
    game.lives = 3;
    game.wave = 1;
    game.combo = 0;
    game.burst = 0;
    seedField(game, seed, 1, 6, 3, false);
    return;
  }

  if (shot === 'wave') {
    game.state = STATES.PLAYING;
    game.score = 24860;
    game.lives = 2;
    game.combo = 6;
    game.burst = 100;
    game.player.x = ARENA.width * 0.42;
    game.player.y = ARENA.height * 0.55;
    seedField(game, seed + 11, 7, moteCap(game), mineCap(game), true);
    nudgeNearPlayer(game);
    game.banner = 'WAVE 7 — FASTER DRIFT';
    game.bannerUntil = game.time + 30; // staged banner stays fully opaque
    game.texts.push(makeFloatingText(game.player.x + 60, game.player.y - 60, 'GRAZE +25', '#37e6ff'));
    game.texts.push(makeFloatingText(game.player.x - 90, game.player.y + 80, 'HOT +90', '#ff7a3c'));
    holdShotTexts(game);
    return;
  }

  if (shot === 'over') {
    game.state = STATES.OVER;
    game.score = 12480;
    game.best = 12480;
    game.lives = 0;
    game.wave = 5;
    game.combo = 0;
    game.burst = 40;
    game.deathCause = 'VOID MINE';
    game.deathDetail = 'WAVE 5';
    game.player.x = ARENA.width * 0.14;
    game.player.y = ARENA.height * 0.82; // wrecked ship sits aside, clear of the score
    seedField(game, seed + 23, 5, 5, 4, false);
    return;
  }

  // Default: 'play' — mid-game, wave 4, combo running, burst charged.
  game.state = STATES.PLAYING;
  game.score = 12480;
  game.lives = 2;
  game.combo = 5;
  game.burst = 100;
  game.player.x = ARENA.width * 0.5;
  game.player.y = ARENA.height * 0.58;
  seedField(game, seed, 4, moteCap(game), mineCap(game), false);
  nudgeNearPlayer(game);
  game.banner = 'WAVE 4 — FASTER DRIFT';
  game.bannerUntil = game.time + 30; // staged banner stays fully opaque
  game.texts.push(makeFloatingText(game.player.x + 120, game.player.y - 84, '+50', '#ffc93c'));
  game.texts.push(makeFloatingText(game.player.x + 60, game.player.y - 60, 'GRAZE +25', '#37e6ff'));
  holdShotTexts(game);
}

// Staged floating texts must survive until the screenshot is taken, so
// freeze their fade for the shot instead of letting them expire in 1.1 s.
function holdShotTexts(game) {
  for (const t of game.texts) {
    t.life = 30;
    t.maxLife = 30;
  }
}
