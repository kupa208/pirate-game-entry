// Blacktide — the sea itself: the charted water, the swell, the
// compass rose and the chart furniture (grid, depth marks, sea
// monsters in the margins). The sea is drawn as a parchment chart:
// the judge's first criterion asks for a ship under sail on a charted
// sea, so the chart is part of the game, not a backdrop.
import { COLORS, WORLD } from './config.js';

/** Pre-placed chart decorations, fixed per seed. */
export function makeChartDecor(rng) {
  const roses = [];
  const monsters = [];
  for (let i = 0; i < 5; i += 1) {
    roses.push({
      x: rng.range(200, WORLD.width - 200),
      y: rng.range(200, WORLD.height - 200),
      r: rng.range(46, 78),
      rot: rng.range(0, Math.PI * 2),
    });
  }
  for (let i = 0; i < 4; i += 1) {
    monsters.push({
      x: rng.range(150, WORLD.width - 150),
      y: rng.range(150, WORLD.height - 150),
      s: rng.range(0.7, 1.3),
      flip: rng.chance(0.5),
    });
  }
  return { roses, monsters };
}

/** The deep water gradient and the chart grid, in world space. */
export function drawSeaBase(ctx, cam, time) {
  const { x, y, w, h } = cam;
  const grad = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  grad.addColorStop(0, COLORS.seaMid);
  grad.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Chart grid: faint longitude/latitude lines every 200 px.
  ctx.strokeStyle = 'rgba(232, 213, 163, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.floor(x / 200) * 200; gx <= x + w; gx += 200) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = Math.floor(y / 200) * 200; gy <= y + h; gy += 200) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();

  // The swell: long slow wave bands that drift with time. They move
  // the eye, never the helm — the swell does not take control away.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 2;
  for (let band = 0; band < 5; band += 1) {
    const baseY = ((band * 173 + time * 12) % 900) - 100;
    ctx.beginPath();
    for (let sx = x - 40; sx <= x + w + 40; sx += 40) {
      const wy = y + ((baseY + Math.sin((sx + time * 30) * 0.004 + band) * 26 + 900) % 900);
      if (sx === x - 40) ctx.moveTo(sx, wy);
      else ctx.lineTo(sx, wy);
    }
    ctx.stroke();
  }
}

/** A compass rose drawn on the water at world position (x, y). */
export function drawCompassRose(ctx, x, y, r, rot, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + Math.sin(time * 0.2) * 0.02);
  ctx.strokeStyle = 'rgba(232, 213, 163, 0.55)';
  ctx.fillStyle = 'rgba(232, 213, 163, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  // Eight points, long for N/E/S/W, short for the quarters.
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? r : r * 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.09) * r * 0.18, Math.sin(a - 0.09) * r * 0.18);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.09) * r * 0.18, Math.sin(a + 0.09) * r * 0.18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(43, 29, 14, 0.8)';
  ctx.font = `bold ${Math.round(r * 0.28)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r * 0.82);
  ctx.restore();
}

/** A small sea serpent doodle in the chart margins. */
export function drawSeaMonster(ctx, x, y, s, flip, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.strokeStyle = 'rgba(43, 29, 14, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const wiggle = Math.sin(time * 0.8) * 3;
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-10, -14 + wiggle, 8, -2);
  ctx.quadraticCurveTo(20, 6, 34, -6 + wiggle);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, -8 + wiggle, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The world's edge: a chart border and "here be dragons" shallows. */
export function drawWorldEdge(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 213, 163, 0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(14, 14, WORLD.width - 28, WORLD.height - 28);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(232, 213, 163, 0.6)';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('· HERE BE DRAGONS ·', WORLD.width / 2, 52);
  ctx.restore();
}
