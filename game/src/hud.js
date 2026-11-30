// Blacktide — the HUD: the crew and cargo panel, the hull and gold,
// the wind compass, the objective and the chart minimap. Everything
// the captain needs is on screen at once, drawn as parchment panels
// over the sea.
import { COLORS, ECONOMY, VIEW, WORLD } from './config.js';
import { compassLabel } from './wind.js';
import { holdCapacity } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(232, 213, 163, 0.92)';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w * Math.max(0, Math.min(1, frac)), h, 4);
  ctx.fill();
}

/** The left panel: hull, gold, cargo, crew, guns and sail trim. */
export function drawCrewPanel(ctx, world) {
  const p = world.player;
  panel(ctx, 14, 14, 236, 168);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('SALTWIND - crew & cargo', 26, 38);
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Hull', 26, 62);
  bar(ctx, 66, 50, 120, 12, p.hull / p.maxHull, p.hull > 30 ? '#3f7a3a' : '#b3372e', '#d8c49a');
  ctx.fillText(`${Math.ceil(p.hull)} / ${p.maxHull}`, 192, 62);
  ctx.fillText(`Gold  ${p.gold}  (goal ${ECONOMY.goldGoal})`, 26, 88);
  ctx.fillText(`Cargo  ${p.cargo} / ${holdCapacity(p)}`, 26, 110);
  bar(ctx, 66, 118, 120, 10, p.cargo / holdCapacity(p), '#8a6a2f', '#d8c49a');
  ctx.fillText(`Crew  ${p.crew}    Guns  ${3 + p.cannons}`, 26, 142);
  ctx.fillText(`Sails  ${'▲'.repeat(p.sail)}${'△'.repeat(3 - p.sail)}  (W/S trim)`, 26, 164);
}

/** The wind compass and the objective, top right. */
export function drawWindCompass(ctx, world) {
  const wind = world.wind;
  panel(ctx, VIEW.width - 250, 14, 236, 96);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', VIEW.width - 238, 36);
  // Compass face with the wind arrow.
  const cx = VIEW.width - 196;
  const cy = 70;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -17);
  ctx.fillText('S', 0, 17);
  ctx.fillText('E', 17, 0);
  ctx.fillText('W', -17, 0);
  ctx.rotate(wind.angle);
  ctx.fillStyle = '#b3372e';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`${compassLabel(wind.angle)}  ${Math.round(wind.speed)} kn`, VIEW.width - 158, 66);
  ctx.fillText(wind.speed > 32 ? 'Fresh gale' : wind.speed < 20 ? 'Light airs' : 'Steady breeze', VIEW.width - 158, 88);
  // Objective strip, top centre: its own parchment, centred text, so
  // it can never run off either edge of the screen.
  const goal = world.flagshipSunk
    ? `Hoist ${ECONOMY.goldGoal} gold  (${world.player.gold}/${ECONOMY.goldGoal})`
    : world.flagshipSpawned
      ? 'Sink the Crimson Wake!'
      : `Sink 2 raiders to summon the flagship  (${world.player.kills}/2)`;
  ctx.fillStyle = 'rgba(232, 213, 163, 0.92)';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 215, 14, 430, 32, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a1f16';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`*  ${goal}`, VIEW.width / 2, 35);
  ctx.textAlign = 'left';
}

/** The chart minimap, bottom right: islands, port, ships, wind. */
export function drawMinimap(ctx, world) {
  const scale = 0.075;
  const mw = WORLD.width * scale;
  const mh = WORLD.height * scale;
  const mx = VIEW.width - mw - 14;
  const my = VIEW.height - mh - 14;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();
  ctx.fillStyle = '#14607a';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#c9ad72';
  for (const island of world.islands) {
    ctx.beginPath();
    ctx.arc(mx + island.x * scale, my + island.y * scale, island.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5c542';
  for (const chest of world.chests) {
    if (chest.taken) continue;
    ctx.fillRect(mx + chest.x * scale - 1.5, my + chest.y * scale - 1.5, 3, 3);
  }
  ctx.fillStyle = '#b3372e';
  for (const e of world.enemies) {
    if (!e.alive) continue;
    ctx.beginPath();
    ctx.arc(mx + e.x * scale, my + e.y * scale, e.kind === 'flagship' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The player: a gold triangle pointing where she sails.
  const p = world.player;
  ctx.save();
  ctx.translate(mx + p.x * scale, my + p.y * scale);
  ctx.rotate(p.heading);
  ctx.fillStyle = '#f5c542';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Viewport frame.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + world.camX * scale, my + world.camY * scale, VIEW.width * scale, VIEW.height * scale);
}

/** The reload ring under the ship and the "click to fire" hint. */
export function drawReloadRing(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  const total = 1.25;
  const frac = 1 - p.reload / total;
  ctx.save();
  ctx.translate(p.x, p.y + 52);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = frac >= 1 ? '#f5c542' : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The docked port shop banner. */
export function drawPortBanner(ctx, world) {
  if (!world.docked) return;
  ctx.save();
  ctx.fillStyle = 'rgba(43, 29, 14, 0.88)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 260, VIEW.height - 92, 520, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#e8d5a3';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TURTLE ISLE - press E to trade', VIEW.width / 2, VIEW.height - 66);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Repair 10g · Crew 40g · Cannons 60g · Hold 50g', VIEW.width / 2, VIEW.height - 44);
  ctx.restore();
}

/** A message line across the middle of the screen. */
export function drawMessage(ctx, world) {
  if (world.messageTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.messageTimer);
  ctx.fillStyle = 'rgba(43, 29, 14, 0.85)';
  const w = ctx.measureText(world.message).width + 40;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - w / 2 - 20, 120, w + 40, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.message, VIEW.width / 2, 143);
  ctx.restore();
}
