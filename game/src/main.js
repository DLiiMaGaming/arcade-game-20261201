// main.js — boot NOVA NET: canvas, loop, input, audio, screenshot staging.
// The loop is fixed-step (120 Hz accumulator) so movement and collisions
// behave the same on any display.

import { ARENA } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame, updateGame, buildStarfield, STATES } from './game.js';
import { renderGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const input = createInput(canvas);
const audio = createAudio();
const game = createGame();
buildStarfield(game);

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  applyShot(game, params);
} else {
  game.state = STATES.TITLE;
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.style.width = `${Math.floor(ARENA.width * scale)}px`;
  canvas.style.height = `${Math.floor(ARENA.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Clicking anywhere on the title or game-over screen starts / restarts.
canvas.addEventListener('mousedown', () => {
  audio.unlock();
  if (game.state === STATES.TITLE) input.state.startPressed = true;
  else if (game.state === STATES.OVER) input.state.restartPressed = true;
});

let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // tab was hidden: never spiral
  acc += dt;
  while (acc >= STEP) {
    updateGame(game, input, audio, STEP);
    acc -= STEP;
  }
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

// Exposed for automated playtesting (and nothing else): the live game state.
window.__novaNet = game;
// Signal to screenshot drivers that the first frame is painted.
window.__novaNetReady = false;
requestAnimationFrame(() => {
  window.__novaNetReady = true;
});
requestAnimationFrame(frame);
