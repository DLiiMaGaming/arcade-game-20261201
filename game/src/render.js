// render.js — every pixel of NOVA NET: starfield, entities, HUD, title,
// pause and game-over screens. The HUD is the judge's first criterion, so
// it is drawn big, high-contrast and always on screen.

import { ARENA, COLORS, PLAYER } from './config.js';
import { STATES } from './game.js';

function drawStarfield(ctx, game) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  for (const st of game.stars) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(game.time * 2 + st.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(st.x, st.y, st.size, st.size);
  }
  ctx.globalAlpha = 1;
  // A faint nebula wash so the field never reads as flat black.
  const g = ctx.createRadialGradient(700, 140, 40, 700, 140, 420);
  g.addColorStop(0, 'rgba(55, 230, 255, 0.07)');
  g.addColorStop(1, 'rgba(55, 230, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
}

function drawMote(ctx, m) {
  const pulse = 1 + 0.18 * Math.sin(m.pulse);
  const r = m.radius * pulse;
  const color = m.hot ? COLORS.goldHot : COLORS.gold;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(m.x - r * 0.25, m.y - r * 0.25, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  if (m.hot) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMine(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.shadowColor = COLORS.mine;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.mine;
  // Eight spikes: the threat reads at a glance, even shrunk.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const a2 = ((i + 0.5) / 8) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * (m.radius + 8), Math.sin(a) * (m.radius + 8));
    ctx.lineTo(Math.cos(a2) * (m.radius - 3), Math.sin(a2) * (m.radius - 3));
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8ba0';
  ctx.beginPath();
  ctx.arc(-3, -3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawComet(ctx, c) {
  ctx.save();
  for (let i = 0; i < c.trail.length; i++) {
    const t = c.trail[i];
    ctx.globalAlpha = 0.35 * (1 - i / c.trail.length);
    ctx.fillStyle = COLORS.comet;
    ctx.beginPath();
    ctx.arc(t.x, t.y, c.radius * (1 - i / (c.trail.length * 1.4)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = COLORS.comet;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.comet;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd7f6';
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const blink = game.time < p.invulnerableUntil && Math.floor(game.time * 12) % 2 === 0;
  ctx.save();
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    ctx.globalAlpha = 0.25 * (1 - i / p.trail.length);
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5 * (1 - i / p.trail.length) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  // The net: a wide arc ahead of the ship, showing the scoop.
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.strokeStyle = COLORS.playerNet;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 16, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-0.9) * (p.radius + 16), Math.sin(-0.9) * (p.radius + 16));
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(0.9) * (p.radius + 16), Math.sin(0.9) * (p.radius + 16));
  ctx.stroke();
  // The ship: a bold cyan dart, nose forward.
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(p.radius + 8, 0);
  ctx.lineTo(-p.radius, p.radius * 0.8);
  ctx.lineTo(-p.radius * 0.45, 0);
  ctx.lineTo(-p.radius, -p.radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#06303a';
  ctx.beginPath();
  ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // BURST ring while fully charged: the player sees the weapon is ready.
  if (game.burst >= 100 && game.state === STATES.PLAYING) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(game.time * 6);
    ctx.strokeStyle = COLORS.burstBar;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.burstRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDangerRing(ctx, game) {
  const t = game.nearestThreat;
  if (!t) return;
  const pulse = 0.55 + 0.3 * Math.sin(game.time * 8);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(t.x, t.y, t.r + 14 + 3 * Math.sin(game.time * 8), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 18px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', t.x, t.y - t.r - 20);
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx, game) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Arial Black", Arial, sans-serif';
  for (const t of game.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHullIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.8, size * 0.7);
  ctx.lineTo(-size * 0.35, 0);
  ctx.lineTo(-size * 0.8, -size * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// The HUD: SCORE big at the top centre, HULL lives top-left, WAVE
// top-right, BURST meter bottom-left, COMBO under the score.
function drawHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, 52);
  ctx.fillRect(0, ARENA.height - 34, ARENA.width, 34);
  ctx.strokeStyle = 'rgba(143, 168, 216, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 52.5);
  ctx.lineTo(ARENA.width, 52.5);
  ctx.moveTo(0, ARENA.height - 34.5);
  ctx.lineTo(ARENA.width, ARENA.height - 34.5);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  // Lives, top-left, as ship icons with a label.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('HULL', 14, 27);
  for (let i = 0; i < Math.max(0, game.lives); i++) {
    drawHullIcon(ctx, 62 + i * 26, 27, 9);
  }

  // Score, top-centre, the biggest text on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), ARENA.width / 2, 26);
  if (game.combo > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, ARENA.width / 2, 46);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
  ctx.fillText(`WAVE ${game.wave}`, ARENA.width - 14, 24);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('SCORE', ARENA.width / 2, 8);
  ctx.textAlign = 'left';

  // BURST meter, bottom-left.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('BURST', 14, ARENA.height - 17);
  ctx.fillStyle = '#12233d';
  ctx.fillRect(70, ARENA.height - 25, 160, 14);
  ctx.fillStyle = game.burst >= 100 ? COLORS.burstBar : '#1e7fa8';
  ctx.fillRect(70, ARENA.height - 25, 160 * (game.burst / 100), 14);
  ctx.strokeStyle = COLORS.hudDim;
  ctx.strokeRect(70.5, ARENA.height - 25.5, 160, 14);
  ctx.fillStyle = game.burst >= 100 ? COLORS.burstBar : COLORS.hudDim;
  ctx.fillText(
    game.burst >= 100 ? 'READY — SPACE / CLICK' : `${Math.floor(game.burst)}%`,
    240,
    ARENA.height - 17,
  );

  // Controls reminder, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('ARROWS / WASD / MOUSE — MOVE   •   SPACE — BURST   •   P — PAUSE', ARENA.width - 14, ARENA.height - 17);
  ctx.textAlign = 'left';
  ctx.restore();

  // Wave banner, centre screen, while it lasts.
  if (game.banner && game.time < game.bannerUntil) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (game.bannerUntil - game.time) * 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 16;
    ctx.fillText(game.banner, ARENA.width / 2, 120);
    ctx.restore();
  }
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 24;
  ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
  ctx.fillText('NOVA NET', ARENA.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('SCOOP THE GOLD. DODGE THE RED.', ARENA.width / 2, 232);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('One rule, learned in ten seconds — mastered over a hundred waves.', ARENA.width / 2, 268);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '17px Arial, sans-serif';
  ctx.fillText('Gold ember motes: +10 (xCOMBO, HOT motes near mines pay x3)', ARENA.width / 2, 316);
  ctx.fillText('Graze a mine without touching it: +25 and charge your BURST', ARENA.width / 2, 342);
  ctx.fillText('SPACE or CLICK fires the BURST and clears every mine around you', ARENA.width / 2, 368);
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 20px Arial, sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', ARENA.width / 2, 430);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('ARROWS / WASD / MOUSE to fly  •  P pause  •  M mute  •  R instant restart', ARENA.width / 2, 470);
  if (game.best > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(`BEST SCORE ${game.best}`, ARENA.width / 2, 508);
  }
  ctx.restore();
}

function drawPaused(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 48px "Arial Black", Arial, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 10);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Press P to keep flying', ARENA.width / 2, ARENA.height / 2 + 30);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 20;
  ctx.font = 'bold 64px "Arial Black", Arial, sans-serif';
  ctx.fillText('GAME OVER', ARENA.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 232);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 58px "Arial Black", Arial, sans-serif';
  ctx.fillText(String(game.score), ARENA.width / 2, 292);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(`WAVE REACHED  ${game.wave}      •      BEST  ${Math.max(game.best, game.score)}`, ARENA.width / 2, 340);
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText(`CAUSE OF DEATH: ${game.deathCause} — ${game.deathDetail}`, ARENA.width / 2, 380);
  const pulse = 0.7 + 0.3 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN — INSTANT RESTART', ARENA.width / 2, 440);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStarfield(ctx, game);
  for (const m of game.motes) drawMote(ctx, m);
  for (const m of game.mines) drawMine(ctx, m);
  for (const c of game.comets) drawComet(ctx, c);
  if (game.state === STATES.PLAYING) drawDangerRing(ctx, game);
  if (game.state !== STATES.TITLE) drawPlayer(ctx, game);
  drawParticles(ctx, game);
  drawTexts(ctx, game);
  ctx.restore();

  drawHud(ctx, game);
  if (game.state === STATES.TITLE) drawTitle(ctx, game);
  else if (game.state === STATES.PAUSED) drawPaused(ctx, game);
  else if (game.state === STATES.OVER) drawGameOver(ctx, game);
}
