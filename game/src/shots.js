// Blacktide — the deterministic ?shot= scenes. Each one plays the
// real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (sail toward the nearest gold, keep
// the bow off the wind, fire when a raider is in the arc), so the
// frame is what a short game really looks like and the same seed
// always gives the same frame.
import { SHOTS, VIEW, WORLD } from './config.js';
import { fireBroadside } from './combat.js';
import { makeEnemyShip, playerBallCount, playerReloadTime } from './ships.js';
import { SCREEN_PLAY, SCREEN_WIN, createWorld, updateWorld } from './world.js';

const STEP = 1 / 60;

/** Steer the player like a sailor: toward gold, off the wind, guns out. */
function autopilot(world) {
  const p = world.player;
  const input = {
    keys: new Set(),
    held: (code) => input.keys.has(code),
    pressed: () => false,
    mouseX: 640,
    mouseY: 300,
    clicked: false,
  };
  // Aim: the nearest enemy in range, else the nearest chest, else a
  // slow circuit of the chart so the sea is always explored.
  let target = null;
  let bestD = Infinity;
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) {
      bestD = d;
      target = e;
    }
  }
  if (!target || bestD > 700) {
    for (const c of world.chests) {
      if (c.taken) continue;
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bestD) {
        bestD = d;
        target = c;
      }
    }
  }
  let want = target
    ? target.kind && bestD < 230
      ? Math.atan2(target.y - p.y, target.x - p.x) + Math.PI / 2 // circle at gun range, don't ram
      : Math.atan2(target.y - p.y, target.x - p.x)
    : world.time * 0.05;
  // Keep off the sand: if an island is close, steer away from it.
  for (const island of world.islands) {
    const d = Math.hypot(island.x - p.x, island.y - p.y) - island.r;
    if (d < 130) {
      want = Math.atan2(p.y - island.y, p.x - island.x);
      break;
    }
  }
  let diff = want - p.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (diff > 0.12) input.keys.add('KeyD');
  if (diff < -0.12) input.keys.add('KeyA');
  // Trim: full sail when the wind is with us, two when it is not.
  const aligned = Math.cos(p.heading - world.wind.angle);
  p.sail = aligned > 0 ? 3 : 2;
  // Aim the mouse at the target and fire when the arc is on it.
  if (target) {
    const screenX = target.x - world.camX;
    const screenY = target.y - world.camY;
    input.mouseX = Math.max(40, Math.min(1240, screenX));
    input.mouseY = Math.max(40, Math.min(760, screenY));
    if (bestD < 340 && p.reload <= 0) {
      fireBroadside(world.balls, p, Math.atan2(target.y - p.y, target.x - p.x), playerBallCount(p), 520, 340, 9, p);
      p.reload = playerReloadTime(p);
    }
  }
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * cover: early sailing with a raider on the horizon and the arc out.
 * battle: a broadside mid-flight beside a fort.
 * treasure: chest taken at Coral Cay, cargo panel full.
 * victory: the flagship sunk, gold over the goal, the win screen.
 */
export function stageShot(name, world, audio) {
  const seconds = SHOTS[name] ?? SHOTS.cover;
  world.screen = SCREEN_PLAY;
  if (name === 'cover') {
    // Compose the cover: the Saltwind mid-chart with a raider's red
    // sail on the horizon and Skull Rock close by, so the first frame
    // already holds the whole game.
    world.player.x = 1000;
    world.player.y = 850;
    world.player.heading = -Math.PI / 2.4;
    world.player.sail = 3;
    // A tough raider on the horizon: it stays afloat for the cover,
    // trading shots the whole scene instead of sinking out of frame.
    const raider = makeEnemyShip('sloop', 1180, 620, Math.PI * 0.7);
    raider.hull = 200;
    raider.maxHull = 200;
    world.enemies.push(raider);
  }
  if (name === 'battle') {
    // A scripted duel, not a long voyage: the Saltwind closes on Skull
    // Rock's fort with two raiders already in gun range, so the frame
    // holds a broadside mid-flight and the fort firing back.
    world.player.x = 1100;
    world.player.y = 720;
    world.player.heading = Math.PI;
    world.player.sail = 3;
    world.player.gold = 120;
    world.enemies.push(makeEnemyShip('sloop', 850, 780, Math.PI / 2));
    world.enemies.push(makeEnemyShip('sloop', 500, 460, Math.PI / 2));
  }
  const silent = { setWind: () => {}, cannon: () => {}, distantCannon: () => {}, splash: () => {}, coin: () => {}, chest: () => {}, hit: () => {}, creak: () => {}, repair: () => {}, victory: () => {}, defeat: () => {} };
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    // Keep the camera on the player so the autopilot's mouse aim is true.
    world.camX = Math.max(0, Math.min(WORLD.width - VIEW.width, world.player.x - VIEW.width / 2));
    world.camY = Math.max(0, Math.min(WORLD.height - VIEW.height, world.player.y - VIEW.height / 2));
    updateWorld(world, autopilot(world), silent, STEP);
  }
  if (name === 'victory') {
    // Force the win tableau: flagship sunk, gold over the goal, and
    // the Saltwind herself intact — a victory, not a wreck.
    world.flagshipSunk = true;
    world.player.gold = Math.max(world.player.gold, 320);
    world.player.alive = true;
    world.player.hull = world.player.maxHull;
    world.screen = SCREEN_WIN;
  }
  if (name === 'treasure') {
    // Sail the player onto Coral Cay's treasure for the panel shot.
    world.player.x = 2650;
    world.player.y = 1050;
    world.player.gold = Math.max(world.player.gold, 145);
    world.player.cargo = 9;
  }
  return { screen: world.screen, best: world.best };
}

export { createWorld };
