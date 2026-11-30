// Blacktide — the world: three charted islands (a fort, a port, a
// treasure cay), drifting treasure, enemy sails on the horizon and the
// flagship. The world also holds the objective: sink the Crimson Wake
// and hoist 300 gold, and the port where gold buys repairs, crew,
// cannons and hold space — cargo and guns traded against speed.
import { ECONOMY, ENEMY, WORLD } from './config.js';
import { makeRandom } from './random.js';
import { drawFort, fireBroadside, makeFort, stepBalls, stepFort } from './combat.js';
import { makeEnemyShip, makePlayerShip, playerBallCount, playerReloadTime, stepEnemy, stepPlayer } from './ships.js';
import { createWind, updateWind } from './wind.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    rng,
    time: 0,
    screen: SCREEN_TITLE,
    wind: createWind(rng),
    player: makePlayerShip(700, 1650),
    enemies: [],
    balls: [],
    particles: [],
    floaters: [], // floating text: +25 gold, -9 hull, ...
    chests: [],
    coins: [],
    islands: [],
    forts: [],
    port: null,
    flagshipSpawned: false,
    flagshipSunk: false,
    spawnTimer: 6,
    message: '',
    messageTimer: 0,
    docked: false,
    shopFlash: 0,
    best: 0,
    camX: 700 - 640,
    camY: 1650 - 400,
  };
  // Islands: Skull Rock (fort, north-west), Turtle Isle (port, south),
  // Coral Cay (fort + treasure, east).
  world.islands = [
    { name: 'Skull Rock', x: 620, y: 520, r: 150, kind: 'fort', palms: 4 },
    { name: 'Turtle Isle', x: 760, y: 1900, r: 170, kind: 'port', palms: 9 },
    { name: 'Coral Cay', x: 2650, y: 800, r: 140, kind: 'fort', palms: 6 },
    { name: 'Gull Rock', x: 2400, y: 1950, r: 90, kind: 'rock', palms: 2 },
  ];
  world.forts = [makeFort(620, 520), makeFort(2650, 800)];
  world.port = { x: 760, y: 1900, r: 170 };
  // Treasure drifts where the chart says X marks the spot.
  for (let i = 0; i < 7; i += 1) {
    world.chests.push({
      x: rng.range(300, WORLD.width - 300),
      y: rng.range(300, WORLD.height - 300),
      bob: rng.range(0, Math.PI * 2),
      taken: false,
    });
  }
  for (let i = 0; i < 26; i += 1) {
    world.coins.push({
      x: rng.range(200, WORLD.width - 200),
      y: rng.range(200, WORLD.height - 200),
      bob: rng.range(0, Math.PI * 2),
      taken: false,
    });
  }
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
}

export function holdCapacity(player) {
  return ECONOMY.holdBase + player.holdUpgrades * ECONOMY.holdStep;
}

/** A particle burst: spray, smoke, sparks or gold glints. */
export function burst(world, x, y, count, color, speed = 90, life = 0.7) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng.range(0, Math.PI * 2);
    const s = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: world.rng.range(life * 0.5, life),
      maxLife: life,
      color,
      size: world.rng.range(2, 5),
    });
  }
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.4 });
}

export function say(world, text) {
  world.message = text;
  world.messageTimer = 4;
}

function spawnSloop(world) {
  const player = world.player;
  const angle = world.rng.range(0, Math.PI * 2);
  const x = Math.max(60, Math.min(WORLD.width - 60, player.x + Math.cos(angle) * ENEMY.spawnDistance));
  const y = Math.max(60, Math.min(WORLD.height - 60, player.y + Math.sin(angle) * ENEMY.spawnDistance));
  world.enemies.push(makeEnemyShip('sloop', x, y, angle + Math.PI));
  say(world, 'A sail on the horizon — raiders!');
}

function spawnFlagship(world) {
  const player = world.player;
  const angle = world.rng.range(0, Math.PI * 2);
  const x = Math.max(80, Math.min(WORLD.width - 80, player.x + Math.cos(angle) * 950));
  const y = Math.max(80, Math.min(WORLD.height - 80, player.y + Math.sin(angle) * 950));
  world.enemies.push(makeEnemyShip('flagship', x, y, angle + Math.PI));
  world.flagshipSpawned = true;
  say(world, 'The Crimson Wake bears down on you — sink her!');
}

function nearestIsland(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const island of world.islands) {
    const d = Math.hypot(x - island.x, y - island.y) - island.r;
    if (d < bestD) {
      bestD = d;
      best = island;
    }
  }
  return { island: best, dist: bestD };
}

export function updateWorld(world, input, audio, dt) {
  const player = world.player;
  if (world.screen !== SCREEN_PLAY) return;
  world.time += dt;
  updateWind(world.wind, dt, world.rng);
  audio.setWind(world.wind.speed / 40);

  stepPlayer(player, input, world.wind, dt);

  // Docking: slow beside Turtle Isle's jetty and the port opens.
  const portD = Math.hypot(player.x - world.port.x, player.y - world.port.y);
  world.docked = portD < world.port.r + 60 && player.speed < 40;
  if (world.docked && input.pressed('KeyE')) openShop(world, audio);

  // Cannon fire: click or Space, toward the mouse, when reloaded.
  const aim = aimAngle(world, input);
  if ((input.clicked || input.held('Space')) && player.reload <= 0 && player.alive) {
    fireBroadside(world.balls, player, aim, playerBallCount(player), 520, 340, 9, player);
    player.reload = playerReloadTime(player);
    audio.cannon();
    burst(world, player.x + Math.cos(aim) * 30, player.y + Math.sin(aim) * 30, 8, '#ffffff', 60, 0.4);
  }

  // Enemy sails: sloops keep coming; the flagship once two are sunk.
  world.spawnTimer -= dt;
  const liveSloops = world.enemies.filter((e) => e.alive && e.kind === 'sloop').length;
  if (world.spawnTimer <= 0 && liveSloops < ENEMY.maxSloops) {
    spawnSloop(world);
    world.spawnTimer = world.rng.range(9, 15);
  }
  if (!world.flagshipSpawned && player.kills >= 2) spawnFlagship(world);

  for (const enemy of world.enemies) {
    if (!enemy.alive) continue;
    stepEnemy(enemy, player, world.wind, dt, world.time);
    const d = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (d < ENEMY.fireRange && enemy.reload <= 0 && player.alive) {
      const a = Math.atan2(player.y - enemy.y, player.x - enemy.x) + world.rng.range(-0.12, 0.12);
      const dmg = enemy.kind === 'flagship' ? ENEMY.flagshipDamage : ENEMY.sloopDamage;
      fireBroadside(world.balls, enemy, a, enemy.kind === 'flagship' ? 3 : 2, 460, 360, dmg, enemy);
      enemy.reload = enemy.kind === 'flagship' ? ENEMY.flagshipReload : ENEMY.sloopReload;
      audio.distantCannon();
    }
  }
  world.enemies = world.enemies.filter((e) => e.alive || e.sinkTime > 0);

  // Forts shoot at whoever sails too close.
  for (const fort of world.forts) {
    stepFort(fort, [player, ...world.enemies.filter((e) => e.alive)], world.balls, dt);
  }

  // Balls fly; hits splash, sink ships, break forts.
  const targets = [player, ...world.enemies, ...world.forts];
  const events = stepBalls(world.balls, dt, targets);
  for (const event of events) {
    if (event.type === 'splash') {
      burst(world, event.x, event.y, 6, '#cfeef5', 70, 0.6);
      audio.splash();
    } else {
      burst(world, event.x, event.y, 10, '#ffcf5c', 120, 0.5);
      addFloater(world, event.x, event.y - 14, `-${event.damage}`, '#ffb347');
      if (event.target === player) {
        audio.hit();
        if (player.hull <= 0) {
          player.alive = false;
          world.screen = SCREEN_LOSE;
          audio.defeat();
        }
      } else if (event.target.kind === 'sloop' || event.target.kind === 'flagship') {
        audio.hit();
        if (!event.target.alive) sinkShip(world, event.target, audio);
      } else if (event.target.kind === 'fort' && !event.target.alive) {
        burst(world, event.target.x, event.target.y, 26, '#8a7a5c', 150, 1.0);
        addFloater(world, event.target.x, event.target.y - 30, 'Fort silenced! +40 gold', '#f5c542');
        player.gold += 40;
        audio.chest();
      }
    }
  }

  // Islands are solid ground: push ships back out of the sand.
  for (const ship of [player, ...world.enemies]) {
    if (!ship.alive) continue;
    const { island, dist } = nearestIsland(world, ship.x, ship.y);
    if (dist < ship.length * 0.4) {
      const a = Math.atan2(ship.y - island.y, ship.x - island.x);
      ship.x = island.x + Math.cos(a) * (island.r + ship.length * 0.4);
      ship.y = island.y + Math.sin(a) * (island.r + ship.length * 0.4);
      ship.speed *= 0.4;
      if (ship === player) {
        // Grounding hurts, but only once a second — beaching is a
        // mistake, not an execution.
        if (player.groundTimer <= 0) {
          player.groundTimer = 1;
          player.hull = Math.max(1, player.hull - 2);
          addFloater(world, ship.x, ship.y - 30, 'Ran aground! -2', '#ff8a7a');
        }
      }
    }
  }

  // Treasure: chests and coins bob on the swell; sail over to take them.
  for (const chest of world.chests) {
    if (chest.taken) continue;
    if (Math.hypot(player.x - chest.x, player.y - chest.y) < 46) {
      chest.taken = true;
      player.gold += ECONOMY.chestGold;
      player.cargo = Math.min(holdCapacity(player), player.cargo + ECONOMY.chestCargo);
      burst(world, chest.x, chest.y, 16, '#f5c542', 110, 0.8);
      addFloater(world, chest.x, chest.y - 20, `+${ECONOMY.chestGold} gold`, '#f5c542');
      audio.chest();
    }
  }
  for (const coin of world.coins) {
    if (coin.taken) continue;
    if (Math.hypot(player.x - coin.x, player.y - coin.y) < 40) {
      coin.taken = true;
      player.gold += ECONOMY.coinGold;
      player.cargo = Math.min(holdCapacity(player), player.cargo + ECONOMY.coinCargo);
      addFloater(world, coin.x, coin.y - 16, `+${ECONOMY.coinGold}`, '#f5c542');
      audio.coin();
    }
  }

  // Particles and floating text fade.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 22 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  world.messageTimer = Math.max(0, world.messageTimer - dt);
  world.shopFlash = Math.max(0, world.shopFlash - dt);

  // Win: the flagship at the bottom and a hold full of gold.
  if (world.flagshipSunk && player.gold >= ECONOMY.goldGoal && world.screen === SCREEN_PLAY) {
    world.screen = SCREEN_WIN;
    world.best = Math.max(world.best, player.gold);
    audio.victory();
  }
}

function sinkShip(world, ship, audio) {
  ship.sinkTime = 0;
  burst(world, ship.x, ship.y, 30, '#ffffff', 160, 1.1);
  burst(world, ship.x, ship.y, 18, '#f5c542', 120, 0.9);
  const bounty = ship.kind === 'flagship' ? 120 : 30;
  world.player.gold += bounty;
  world.player.kills += 1;
  addFloater(world, ship.x, ship.y - 30, `Sunk! +${bounty} gold`, '#f5c542');
  audio.chest();
  if (ship.kind === 'flagship') {
    world.flagshipSunk = true;
    say(world, 'The Crimson Wake is sunk! Bring home 300 gold to win.');
  }
}

/** The aim point in world space: the mouse, through the camera. */
export function aimAngle(world, input) {
  const wx = world.camX + input.mouseX;
  const wy = world.camY + input.mouseY;
  return Math.atan2(wy - world.player.y, wx - world.player.x);
}

/** The port shop: gold for repairs, crew, cannons and hold space. */
export function openShop(world, audio) {
  const player = world.player;
  world.shopFlash = 0.4;
  audio.repair();
  // The shop is a cycle: each press of E buys the next thing the
  // captain can afford, cheapest first, and says what it bought.
  if (player.hull < player.maxHull && player.gold >= ECONOMY.repairCost) {
    player.gold -= ECONOMY.repairCost;
    player.hull = Math.min(player.maxHull, player.hull + 25);
    say(world, 'Shipwrights patch the hull (+25).');
  } else if (player.crew < ECONOMY.crewMax && player.gold >= ECONOMY.crewCost) {
    player.gold -= ECONOMY.crewCost;
    player.crew += 1;
    say(world, 'A new hand joins the crew — faster reloads.');
  } else if (player.cannons < ECONOMY.cannonsMax && player.gold >= ECONOMY.cannonCost) {
    player.gold -= ECONOMY.cannonCost;
    player.cannons += 1;
    say(world, 'Another pair of guns — broader broadsides, slower sailing.');
  } else if (player.holdUpgrades < 3 && player.gold >= ECONOMY.holdCost) {
    player.gold -= ECONOMY.holdCost;
    player.holdUpgrades += 1;
    say(world, 'The hold is fitted out — more room for plunder.');
  } else if (player.hull < player.maxHull) {
    say(world, 'Not enough gold for repairs — 10 gold patches 25 hull.');
  } else {
    say(world, 'Turtle Isle: hull sound, crew full, guns aplenty. Sail on!');
  }
}

export function initPlayerHold(player) {
  player.holdUpgrades = 0;
}
