// Blacktide — ships: the player's sloop, enemy sloops and the
// flagship. Each ship is a hull with a heading, a sail trim and a
// speed; the sailing model is the wind times the trim times the load.
// Ships are drawn as silhouettes you can tell apart at a glance:
// cream sails for the Saltwind, red for raiders, black for the
// flagship, with a flag that streams downwind.
import { ECONOMY, ENEMY, SHIP, WORLD } from './config.js';
import { windFactor } from './wind.js';

export const KIND_PLAYER = 'player';
export const KIND_SLOOP = 'sloop';
export const KIND_FLAGSHIP = 'flagship';

export function makePlayerShip(x, y) {
  return {
    kind: KIND_PLAYER,
    name: 'Saltwind',
    x,
    y,
    heading: -Math.PI / 2,
    speed: 0,
    sail: 2, // sail trim 0..3, W raises, S lowers
    hull: SHIP.maxHull,
    maxHull: SHIP.maxHull,
    length: SHIP.length,
    beam: SHIP.beam,
    gold: 0,
    cargo: 0,
    crew: 2,
    cannons: 0, // extra cannon pairs bought at port
    holdUpgrades: 0,
    reload: 0,
    kills: 0,
    wake: 0,
    hitFlash: 0,
    groundTimer: 0,
    alive: true,
  };
}

export function makeEnemyShip(kind, x, y, heading) {
  const flagship = kind === KIND_FLAGSHIP;
  return {
    kind,
    name: flagship ? 'Crimson Wake' : 'Raider',
    x,
    y,
    heading,
    speed: 0,
    sail: 3,
    hull: flagship ? ENEMY.flagshipHull : ENEMY.sloopHull,
    maxHull: flagship ? ENEMY.flagshipHull : ENEMY.sloopHull,
    length: flagship ? ENEMY.flagshipLength : ENEMY.sloopLength,
    beam: flagship ? 34 : 20,
    reload: 1 + Math.random(),
    turnBias: Math.random() * 0.6 - 0.3,
    hitFlash: 0,
    alive: true,
  };
}

/** The player's top speed right now: wind, trim, cargo and guns. */
export function playerTopSpeed(player, wind) {
  const load = 1 - player.cargo * SHIP.cargoSlow - player.cannons * SHIP.gunSlow;
  const trim = player.sail / (SHIP.sailSteps - 1);
  return SHIP.baseSpeed * trim * windFactor(player.heading, wind) * Math.max(0.45, load);
}

export function playerReloadTime(player) {
  return Math.max(SHIP.reloadMin, SHIP.reloadBase - player.crew * SHIP.reloadCrew);
}

export function playerBallCount(player) {
  return SHIP.ballsBase + player.cannons;
}

/** Steer and sail the player ship one step. */
export function stepPlayer(player, input, wind, dt) {
  if (!player.alive) return;
  if (input.pressed('KeyW') || input.pressed('ArrowUp')) player.sail = Math.min(3, player.sail + 1);
  if (input.pressed('KeyS') || input.pressed('ArrowDown')) player.sail = Math.max(0, player.sail - 1);
  let turn = 0;
  if (input.held('KeyA') || input.held('ArrowLeft')) turn -= 1;
  if (input.held('KeyD') || input.held('ArrowRight')) turn += 1;
  // The helm answers at once, but a fast ship turns a touch slower.
  const turnRate = SHIP.turnRate * (0.55 + 0.45 * (1 - player.speed / SHIP.baseSpeed));
  player.heading += turn * turnRate * dt;
  const target = playerTopSpeed(player, wind);
  const accel = player.speed < target ? 90 : 160;
  player.speed += Math.sign(target - player.speed) * Math.min(Math.abs(target - player.speed), accel * dt);
  player.x += Math.cos(player.heading) * player.speed * dt;
  player.y += Math.sin(player.heading) * player.speed * dt;
  player.x = Math.max(30, Math.min(WORLD.width - 30, player.x));
  player.y = Math.max(30, Math.min(WORLD.height - 30, player.y));
  player.reload = Math.max(0, player.reload - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt * 3);
  player.groundTimer = Math.max(0, player.groundTimer - dt);
  player.wake += dt * (0.4 + player.speed / 60);
}

/** An enemy sloop chases the player and keeps its guns in range. */
export function stepEnemy(ship, player, wind, dt, time) {
  if (!ship.alive) return;
  const dx = player.x - ship.x;
  const dy = player.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toPlayer = Math.atan2(dy, dx);
  // Chase from off the player's beam so the fight circles, not rams.
  const want = toPlayer + Math.PI / 2.4 + ship.turnBias * Math.sin(time * 0.4);
  let diff = want - ship.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.heading += Math.max(-1.2 * dt, Math.min(1.2 * dt, diff));
  const base = ship.kind === KIND_FLAGSHIP ? ENEMY.flagshipSpeed : ENEMY.sloopSpeed;
  const target = dist > ENEMY.aggroRange ? base : base * 0.85;
  ship.speed += (target * windFactor(ship.heading, wind) - ship.speed) * Math.min(1, dt * 0.8);
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
  ship.reload = Math.max(0, ship.reload - dt);
  ship.hitFlash = Math.max(0, ship.hitFlash - dt * 3);
}

/** Draw one ship: hull, deck, masts and billowing sails, flag streaming. */
export function drawShip(ctx, ship, wind, time) {
  const len = ship.length;
  const beam = ship.beam;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  // Wake: a fading V behind the stern.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  const wakeLen = 14 + ship.speed * 0.14;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(-len / 2 - wakeLen, -beam * 0.55);
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(-len / 2 - wakeLen, beam * 0.55);
  ctx.stroke();

  const hullColor =
    ship.kind === KIND_PLAYER ? '#6b3f1d' : ship.kind === KIND_FLAGSHIP ? '#241a14' : '#3a2a22';
  const trimColor = ship.kind === KIND_PLAYER ? '#f5c542' : '#b3372e';
  // Hull: a pointed bow, a square stern, a gold trim line.
  ctx.fillStyle = ship.hitFlash > 0 ? '#ffffff' : hullColor;
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.quadraticCurveTo(len * 0.28, beam / 2 + 3, -len * 0.32, beam / 2);
  ctx.lineTo(-len / 2, beam * 0.32);
  ctx.lineTo(-len / 2, -beam * 0.32);
  ctx.lineTo(-len * 0.32, -beam / 2);
  ctx.quadraticCurveTo(len * 0.28, -beam / 2 - 3, len / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Deck planks and the stern castle.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -1; i <= 1; i += 1) {
    ctx.moveTo(-len * 0.3, i * beam * 0.22);
    ctx.lineTo(len * 0.36, i * beam * 0.22);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(-len / 2, -beam * 0.32, len * 0.14, beam * 0.64);
  // Gun ports along the side.
  ctx.fillStyle = '#1a120a';
  const ports = ship.kind === KIND_FLAGSHIP ? 5 : 3;
  for (let i = 0; i < ports; i += 1) {
    const px = -len * 0.28 + (i * len * 0.56) / (ports - 1);
    ctx.beginPath();
    ctx.arc(px, beam / 2 - 1, 2.2, 0, Math.PI * 2);
    ctx.arc(px, -beam / 2 + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Masts and sails: the sail's billow follows the wind's strength.
  const masts = ship.kind === KIND_FLAGSHIP ? [-len * 0.28, 0, len * 0.28] : [-len * 0.18, len * 0.22];
  const sailColor =
    ship.kind === KIND_PLAYER ? '#f2ead8' : ship.kind === KIND_FLAGSHIP ? '#1f1a17' : '#b3372e';
  const billow = 0.8 + Math.sin(time * 2.2 + ship.x * 0.01) * 0.12;
  for (const mx of masts) {
    ctx.strokeStyle = '#2b1d0e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx, 0);
    ctx.lineTo(mx, -beam * 1.15);
    ctx.stroke();
    const sailW = beam * 1.05 * billow;
    ctx.fillStyle = sailColor;
    ctx.beginPath();
    ctx.moveTo(mx - sailW / 2, -beam * 0.12);
    ctx.quadraticCurveTo(mx, -beam * 0.32 - sailW * 0.12, mx + sailW / 2, -beam * 0.12);
    ctx.lineTo(mx + sailW / 2, -beam * 1.05);
    ctx.lineTo(mx - sailW / 2, -beam * 1.05);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 29, 14, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // A skull on the flagship's main sail, a sun on the Saltwind's.
    if (mx === masts[0]) {
      ctx.fillStyle = ship.kind === KIND_FLAGSHIP ? '#e8d5a3' : '#b3372e';
      ctx.beginPath();
      ctx.arc(mx, -beam * 0.62, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flag streaming downwind from the stern mast.
  const flagAngle = wind.angle - ship.heading;
  ctx.save();
  ctx.translate(-len / 2 + 2, -beam * 1.1);
  ctx.rotate(flagAngle + Math.PI / 2);
  ctx.fillStyle = ship.kind === KIND_PLAYER ? '#f5c542' : '#b3372e';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 4);
  ctx.lineTo(0, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export { ECONOMY };
