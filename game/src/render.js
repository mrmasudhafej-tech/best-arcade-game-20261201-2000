// Emberfall drawing: everything on one canvas, in big flat shapes that stay
// readable when a screenshot is shrunk. The HUD never leaves the screen:
// wave top-left, score top-centre, lives top-right, on every screen.
import { BASKET, FIELD, PALETTE } from './config.js';
import { KIND_CINDER, KIND_SHIELD, KIND_SHARD, KIND_SUNSHARD } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function drawStar(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
}

function drawShardShape(ctx, item, color, core) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin * 0.4);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -item.size);
  ctx.lineTo(item.size * 0.7, 0);
  ctx.lineTo(0, item.size);
  ctx.lineTo(-item.size * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(0, -item.size * 0.5);
  ctx.lineTo(item.size * 0.35, 0);
  ctx.lineTo(0, item.size * 0.5);
  ctx.lineTo(-item.size * 0.35, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCinderShape(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin);
  ctx.fillStyle = PALETTE.cinder;
  ctx.beginPath();
  const spikes = 8;
  for (let index = 0; index <= spikes * 2; index += 1) {
    const angle = (index / (spikes * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? item.size : item.size * 0.62;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cinderCore;
  ctx.beginPath();
  ctx.arc(0, 0, item.size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShieldShape(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.strokeStyle = PALETTE.basket;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, item.size, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.basket;
  ctx.beginPath();
  ctx.moveTo(0, -item.size * 0.6);
  ctx.lineTo(item.size * 0.5, item.size * 0.4);
  ctx.lineTo(-item.size * 0.5, item.size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBasket(ctx, world) {
  const x = world.basketX;
  const y = BASKET.y;
  ctx.save();
  if (world.shield) {
    ctx.strokeStyle = 'rgba(127, 231, 196, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + BASKET.width / 2, y + BASKET.height / 2, BASKET.width * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.basket;
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + BASKET.width - 8, y);
  ctx.lineTo(x + BASKET.width - 18, y + BASKET.height);
  ctx.lineTo(x + 18, y + BASKET.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.basketRim;
  ctx.fillRect(x, y - 4, BASKET.width, 8);
  // The lantern glow above the rim: the basket's mouth, where shards land.
  ctx.fillStyle = 'rgba(255, 247, 204, 0.85)';
  ctx.fillRect(x + 12, y - 9, BASKET.width - 24, 5);
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${world.wave}`, 20, 30);
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${world.score}`, FIELD.width / 2, 30);
  ctx.textAlign = 'right';
  // Lives as lantern flames in the top-right corner.
  let flameX = FIELD.width - 24;
  for (let index = 0; index < 3; index += 1) {
    const lit = index < world.lives;
    ctx.fillStyle = lit ? '#ff9d2e' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(flameX, 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit ? '#fff7cc' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(flameX, 30, 5, 0, Math.PI * 2);
    ctx.fill();
    flameX -= 32;
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', FIELD.width - 128, 30);
  ctx.textAlign = 'left';
  ctx.fillText(`BEST ${world.best}`, 20, 48);
  if (world.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${(1 + Math.min(world.combo, 8) * 0.5).toFixed(1)}  (${world.combo})`, FIELD.width / 2, 50);
  }
  if (world.shield) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fe7c4';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('SHIELD READY', FIELD.width / 2, 50);
  }
  ctx.restore();
}

function drawPanel(ctx, lines) {
  const panelWidth = 640;
  const panelHeight = 64 + lines.length * 44;
  const x = (FIELD.width - panelWidth) / 2;
  const y = (FIELD.height - panelHeight) / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, panelWidth, panelHeight);
  ctx.strokeStyle = PALETTE.basket;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, panelWidth, panelHeight);
  return { x, y, width: panelWidth, height: panelHeight };
}

function drawTitle(ctx, world) {
  const panel = drawPanel(ctx, ['', '', '', '']);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBERFALL', FIELD.width / 2, panel.y + 62);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Catch the star-shards. Dodge the cinders.', FIELD.width / 2, panel.y + 116);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Move: mouse or arrow keys / A D   •   Chains raise your score', FIELD.width / 2, panel.y + 152);
  ctx.fillText('Sunshards are fast, worth 50  •  Grazing a cinder pays 15', FIELD.width / 2, panel.y + 180);
  ctx.fillStyle = '#7fe7c4';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press SPACE or CLICK to play', FIELD.width / 2, panel.y + 224);
}

function drawGameOver(ctx, world) {
  const panel = drawPanel(ctx, ['', '', '', '']);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, panel.y + 58);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, FIELD.width / 2, panel.y + 116);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`Best ${world.best}  •  Wave ${world.wave}  •  Best combo ${world.bestCombo}  •  ${world.catches} caught`, FIELD.width / 2, panel.y + 152);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(world.deathReason, FIELD.width / 2, panel.y + 182);
  ctx.fillStyle = '#7fe7c4';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to play again', FIELD.width / 2, panel.y + 224);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 12, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to carry on', FIELD.width / 2, FIELD.height / 2 + 34);
}

/** Draw one frame of `world` on `ctx`, for `screen`, with `timeSeconds` for twinkle. */
export function renderGame(ctx, world, screen, timeSeconds, paused) {
  ctx.save();
  if (world.shake > 0) {
    const amount = 7 * (world.shake / 0.28);
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(-10, -10, FIELD.width + 20, FIELD.height + 20);
  for (const star of world.stars) {
    const glow = 0.45 + 0.35 * Math.sin(timeSeconds * 2 + star.twinkle);
    ctx.globalAlpha = glow;
    drawStar(ctx, star.x, star.y, star.size, PALETTE.star);
  }
  ctx.globalAlpha = 1;
  // The far hills and the ground the shards must not reach.
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY - 26);
  for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, FIELD.groundY - 26 - 18 * Math.sin(x / 160));
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 90, 60, ${(world.flash / 0.22) * 0.22})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  for (const item of world.items) {
    if (!item.active) continue;
    if (item.kind === KIND_SHARD) drawShardShape(ctx, item, PALETTE.shard, PALETTE.shardCore);
    else if (item.kind === KIND_SUNSHARD) drawShardShape(ctx, item, PALETTE.sunshard, '#fff7cc');
    else if (item.kind === KIND_CINDER) drawCinderShape(ctx, item);
    else if (item.kind === KIND_SHIELD) drawShieldShape(ctx, item);
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    drawStar(ctx, particle.x, particle.y, particle.size, particle.color);
  }
  ctx.globalAlpha = 1;
  drawBasket(ctx, world);
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world);
  else if (paused) drawPaused(ctx);
  ctx.restore();
}
