// Blacktide — rendering: the camera, the layers (sea, chart, islands,
// treasure, ships, balls, particles, HUD) and the title / pause /
// victory / defeat screens. The camera follows the Saltwind and never
// leaves the chart.
import { COLORS, VIEW, WORLD } from './config.js';
import { drawCannonArc, drawFort } from './combat.js';
import { drawCompassRose, drawSeaBase, drawSeaMonster, drawWorldEdge } from './sea.js';
import { drawShip } from './ships.js';
import { aimAngle } from './world.js';
import { drawCrewPanel, drawMessage, drawMinimap, drawPortBanner, drawReloadRing, drawWindCompass } from './hud.js';

export function createCamera() {
  return { x: 0, y: 0, w: VIEW.width, h: VIEW.height };
}

export function updateCamera(cam, world) {
  const p = world.player;
  cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  world.camX = cam.x;
  world.camY = cam.y;
}

function drawIsland(ctx, island, time) {
  ctx.save();
  ctx.translate(island.x, island.y);
  // Sand ring, then grass, then palms.
  ctx.fillStyle = '#d9c184';
  ctx.beginPath();
  ctx.arc(0, 0, island.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4d7a3a';
  ctx.beginPath();
  ctx.arc(0, 0, island.r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 29, 14, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, island.r, 0, Math.PI * 2);
  ctx.stroke();
  // Palms sway in the wind.
  const sway = Math.sin(time * 1.1) * 0.06;
  for (let i = 0; i < island.palms; i += 1) {
    const a = (i / island.palms) * Math.PI * 2 + 0.7;
    const px = Math.cos(a) * island.r * 0.55;
    const py = Math.sin(a) * island.r * 0.55;
    ctx.strokeStyle = '#5a3d1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 4, py - 16);
    ctx.stroke();
    ctx.strokeStyle = '#2f6b2f';
    ctx.lineWidth = 2;
    for (let f = 0; f < 4; f += 1) {
      const fa = -Math.PI / 2 + (f - 1.5) * 0.5 + sway;
      ctx.beginPath();
      ctx.moveTo(px + 4, py - 16);
      ctx.lineTo(px + 4 + Math.cos(fa) * 12, py - 16 + Math.sin(fa) * 12);
      ctx.stroke();
    }
  }
  // The island's name, written on the chart below the shore so the
  // fort or the palms never cover it.
  ctx.fillStyle = 'rgba(43, 29, 14, 0.85)';
  ctx.font = 'italic bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(island.name, 0, island.r + 26);
  if (island.kind === 'port') {
    ctx.font = '13px Georgia, serif';
    ctx.fillText('— safe harbour —', 0, island.r + 46);
  }
  ctx.restore();
}

function drawChest(ctx, chest, time) {
  const bob = Math.sin(time * 1.6 + chest.bob) * 3;
  ctx.save();
  ctx.translate(chest.x, chest.y + bob);
  ctx.fillStyle = '#6b3f1d';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-13, -9, 26, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5c542';
  ctx.fillRect(-2, -9, 4, 18);
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#2b1d0e';
  ctx.fill();
  // A glint so the eye finds it.
  ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.sin(time * 3 + chest.bob) * 0.3})`;
  ctx.beginPath();
  ctx.arc(-6, -5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, coin, time) {
  const bob = Math.sin(time * 2 + coin.bob) * 2;
  ctx.save();
  ctx.translate(coin.x, coin.y + bob);
  ctx.fillStyle = '#f5c542';
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8a6a2f';
  ctx.font = 'bold 9px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', 0, 0);
  ctx.restore();
}

/** Draw the whole world for one frame. */
export function render(ctx, world, cam, input, decor, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawSeaBase(ctx, cam, time);
  for (const rose of decor.roses) drawCompassRose(ctx, rose.x, rose.y, rose.r, rose.rot, time);
  for (const monster of decor.monsters) drawSeaMonster(ctx, monster.x, monster.y, monster.s, monster.flip, time);
  drawWorldEdge(ctx);
  for (const island of world.islands) drawIsland(ctx, island, time);
  for (const fort of world.forts) drawFort(ctx, fort, time);
  for (const chest of world.chests) if (!chest.taken) drawChest(ctx, chest, time);
  for (const coin of world.coins) if (!coin.taken) drawCoin(ctx, coin, time);
  // The cannon arc on the water, always under the player's aim.
  if (world.screen === 'play' && world.player.alive) {
    drawCannonArc(ctx, world.player, aimAngle(world, input), 340, world.player.reload <= 0);
  }
  for (const enemy of world.enemies) if (enemy.alive) drawShip(ctx, enemy, world.wind, time);
  if (world.player.alive) drawShip(ctx, world.player, world.wind, time);
  // Cannonballs in flight.
  for (const ball of world.balls) {
    ctx.fillStyle = '#1a120a';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, ball.y - ball.vy * 0.03);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  // Particles and floating text.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawReloadRing(ctx, world);
  ctx.restore();

  // Screen-space HUD.
  drawCrewPanel(ctx, world);
  drawWindCompass(ctx, world);
  drawMinimap(ctx, world);
  drawPortBanner(ctx, world);
  drawMessage(ctx, world);
}

/** A full-screen parchment overlay with a title and lines of text. */
export function drawOverlay(ctx, title, lines, hint) {
  const boxH = 150 + lines.length * 30 + 70;
  const boxY = 130;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 25, 35, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(232, 213, 163, 0.96)';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 330, boxY, 660, boxH, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(title, VIEW.width / 2, boxY + 80);
  ctx.font = '17px Georgia, serif';
  let y = boxY + 128;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 30;
  }
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#7a1f16';
  ctx.fillText(hint, VIEW.width / 2, y + 34);
  ctx.restore();
}
