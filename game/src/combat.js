// Blacktide — cannon fire: balls in flight, splashes, the firing arc
// drawn on the water, and the island forts that shoot back. A
// broadside is a fan of balls toward the aim point; each ball flies
// straight, falls short past its range, and splashes or hits.
import { FORT, SHIP } from './config.js';

export function makeBalls() {
  return [];
}

/** Fire a broadside from `from` toward `angle`: a fan of balls. */
export function fireBroadside(balls, from, angle, count, speed, range, damage, owner) {
  const spread = 0.16;
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    const a = angle + t * spread;
    const side = i % 2 === 0 ? 1 : -1;
    balls.push({
      x: from.x + Math.cos(angle) * from.length * 0.4 + Math.cos(angle + Math.PI / 2) * side * 6,
      y: from.y + Math.sin(angle) * from.length * 0.4 + Math.sin(angle + Math.PI / 2) * side * 6,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      travelled: 0,
      range,
      damage,
      owner,
      age: 0,
    });
  }
}

/** Step every ball; returns the splash/hit events for this frame. */
export function stepBalls(balls, dt, targets) {
  const events = [];
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const ball = balls[i];
    ball.age += dt;
    const step = Math.hypot(ball.vx, ball.vy) * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.travelled += step;
    let dead = ball.travelled >= ball.range;
    if (!dead) {
      for (const target of targets) {
        if (!target.alive || target === ball.owner) continue;
        const r = target.radius ?? target.length * 0.55;
        if (Math.hypot(ball.x - target.x, ball.y - target.y) < r) {
          target.hull -= ball.damage;
          target.hitFlash = 1;
          if (target.hull <= 0) target.alive = false;
          events.push({ type: 'hit', x: ball.x, y: ball.y, target, damage: ball.damage });
          dead = true;
          break;
        }
      }
    }
    if (dead) {
      if (ball.travelled >= ball.range) events.push({ type: 'splash', x: ball.x, y: ball.y });
      balls.splice(i, 1);
    }
  }
  return events;
}

/** The firing arc: a wedge on the water from the ship toward the aim. */
export function drawCannonArc(ctx, ship, aimAngle, range, ready) {
  const spread = 0.16;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(aimAngle);
  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
  grad.addColorStop(0, ready ? 'rgba(245, 197, 66, 0.42)' : 'rgba(245, 197, 66, 0.16)');
  grad.addColorStop(1, 'rgba(245, 197, 66, 0.04)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, range, -spread - 0.05, spread + 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ready ? 'rgba(245, 197, 66, 0.75)' : 'rgba(245, 197, 66, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, range, -spread - 0.05, spread + 0.05);
  ctx.stroke();
  ctx.setLineDash([]);
  // Range ticks along the arc's edge.
  ctx.beginPath();
  for (let r = 80; r < range; r += 80) {
    ctx.moveTo(r, -6);
    ctx.lineTo(r, 6);
  }
  ctx.stroke();
  ctx.restore();
}

/** An island fort: a stone ring that fires at ships in range. */
export function makeFort(x, y) {
  return {
    kind: 'fort',
    x,
    y,
    hull: FORT.hull,
    maxHull: FORT.hull,
    radius: 34,
    reload: 1.5,
    hitFlash: 0,
    alive: true,
  };
}

/** A fort fires at the nearest live ship inside its range. */
export function stepFort(fort, ships, balls, dt) {
  if (!fort.alive) return;
  fort.reload = Math.max(0, fort.reload - dt);
  fort.hitFlash = Math.max(0, fort.hitFlash - dt * 3);
  if (fort.reload > 0) return;
  let best = null;
  let bestDist = FORT.range;
  for (const ship of ships) {
    if (!ship.alive) continue;
    const d = Math.hypot(ship.x - fort.x, ship.y - fort.y);
    if (d < bestDist) {
      bestDist = d;
      best = ship;
    }
  }
  if (!best) return;
  const angle = Math.atan2(best.y - fort.y, best.x - fort.x);
  fireBroadside(balls, { x: fort.x, y: fort.y, length: 20 }, angle, 1, 430, FORT.range, FORT.damage, fort);
  fort.reload = FORT.reload;
}

export function drawFort(ctx, fort, time) {
  if (!fort.alive) {
    // A sunk fort is rubble and smoke.
    ctx.save();
    ctx.translate(fort.x, fort.y);
    ctx.fillStyle = 'rgba(60, 50, 40, 0.8)';
    ctx.beginPath();
    ctx.arc(-8, 4, 12, 0, Math.PI * 2);
    ctx.arc(10, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(fort.x, fort.y);
  ctx.fillStyle = fort.hitFlash > 0 ? '#ffffff' : '#8a7a5c';
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6b5b3e';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // The fort's flag and its cannons, tracking nothing — it fires blind.
  ctx.strokeStyle = '#2b1d0e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.fillStyle = '#b3372e';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(14, -30);
  ctx.lineTo(0, -25);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a120a';
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + time * 0.05;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export { SHIP };
