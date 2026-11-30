// Blacktide — tuning constants for the whole game.
// One place holds every number a designer would tweak: the sea, the
// wind, the ships, the cannons, the economy and the win condition.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 3400, height: 2400 };

export const WIND = {
  // Wind turns slowly and gusts; sailing with it is fast, into it slow.
  baseSpeed: 26,
  gustSpeed: 14,
  turnRate: 0.045, // radians per second of drift
  changeEvery: 22, // seconds between new gust targets
  withWind: 1.35, // speed multiplier sailing downwind
  beamWind: 1.0, // across the wind
  intoWind: 0.32, // straight into the wind (in irons)
};

export const SHIP = {
  // The player's sloop, the Saltwind.
  length: 64,
  beam: 22,
  maxHull: 100,
  baseSpeed: 165, // px/s at full sail, beam wind, no cargo
  turnRate: 1.9, // radians per second at full rudder
  sailSteps: 4, // 0 = bare poles .. 3 = full sail
  cargoSlow: 0.012, // speed lost per unit of cargo aboard
  gunSlow: 0.03, // speed lost per extra cannon pair
  reloadBase: 1.25, // seconds between broadsides
  reloadCrew: 0.09, // seconds shaved per crew member
  reloadMin: 0.55,
  ballSpeed: 520,
  ballRange: 340,
  ballDamage: 9,
  ballsBase: 3, // cannonballs per broadside
};

export const ENEMY = {
  sloopLength: 56,
  sloopHull: 34,
  sloopSpeed: 132,
  sloopReload: 2.4,
  sloopDamage: 5,
  flagshipLength: 96,
  flagshipHull: 160,
  flagshipSpeed: 108,
  flagshipReload: 1.9,
  flagshipDamage: 10,
  spawnDistance: 900, // how far off the horizon a new sail appears
  maxSloops: 4,
  aggroRange: 620,
  fireRange: 330,
};

export const FORT = {
  range: 360,
  reload: 3.2,
  damage: 6,
  hull: 60,
};

export const ECONOMY = {
  goldGoal: 300, // gold needed beside the flagship's sinking
  chestGold: 25,
  coinGold: 5,
  chestCargo: 3,
  coinCargo: 1,
  holdBase: 12, // cargo units the hold carries
  holdStep: 8, // per hold upgrade
  repairCost: 10, // per 25 hull
  cannonCost: 60,
  crewCost: 40,
  holdCost: 50,
  crewMax: 8,
  cannonsMax: 6, // extra pairs beyond the base broadside
};

export const SHOTS = {
  // Deterministic ?shot= scenes: name -> seconds of autopilot play.
  cover: 10,
  battle: 12,
  treasure: 22,
  victory: 90,
};

export const COLORS = {
  seaDeep: '#0d3b4f',
  seaMid: '#14607a',
  seaShallow: '#2a8a94',
  parchment: '#e8d5a3',
  parchmentDark: '#c9ad72',
  ink: '#2b1d0e',
  playerSail: '#f2ead8',
  playerHull: '#6b3f1d',
  enemySail: '#b3372e',
  enemyHull: '#3a2a22',
  flagshipSail: '#1f1a17',
  gold: '#f5c542',
};
