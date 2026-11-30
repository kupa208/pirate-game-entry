// Blacktide — the game loop: screens, the clock, input wiring and the
// deterministic ?shot= scenes. The loop owns the canvas; the world
// owns the rules; the renderer owns the picture.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { makeChartDecor } from './sea.js';
import { createCamera, drawOverlay, render, updateCamera } from './render.js';
import { stageShot } from './shots.js';
import { ECONOMY } from './config.js';
import { SCREEN_LOSE, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createWorld, resetWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shotName = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed);
const decor = makeChartDecor(world.rng);
const cam = createCamera();
updateCamera(cam, world);

let last = performance.now();
let shotReady = false;
window.__game = world;
window.__shotReady = false;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  audio.unlock();
  resetWorld(world);
  world.screen = SCREEN_PLAY;
  setStatus('Sailing. Sink two raiders to draw out the Crimson Wake, then hoist 300 gold.');
}

function togglePause() {
  if (world.screen === SCREEN_PLAY) world.screen = SCREEN_PAUSE;
  else if (world.screen === SCREEN_PAUSE) world.screen = SCREEN_PLAY;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (world.screen === SCREEN_TITLE) {
    if (input.clicked || input.pressed('Enter') || input.pressed('Space')) startGame();
  } else if (world.screen === SCREEN_PLAY) {
    if (input.pressed('KeyP') || input.pressed('Escape')) togglePause();
    updateWorld(world, input, audio, dt);
  } else if (world.screen === SCREEN_PAUSE) {
    if (input.pressed('KeyP') || input.pressed('Escape')) togglePause();
    if (input.pressed('KeyR')) startGame();
  } else if (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE) {
    if (input.pressed('KeyR') || input.clicked) startGame();
  }
  input.clicked = false;

  updateCamera(cam, world);
  render(ctx, world, cam, input, decor, world.time);

  if (world.screen === SCREEN_TITLE) {
    drawOverlay(
      ctx,
      'BLACKTIDE',
      [
        'Captain Mara Voss and the sloop Saltwind sail a charted sea.',
        'The wind decides your speed — run before it, never into it.',
        'Aim with the mouse: the gold arc on the water is your broadside.',
        'Click or Space to fire. W/S trim the sails, A/D work the helm.',
        'Sink two raiders to draw out the Crimson Wake,',
        'then bring home 300 gold. Turtle Isle trades repairs,',
        'crew, cannons and hold space for your plunder.',
      ],
      'Click or press Enter to set sail',
    );
  } else if (world.screen === SCREEN_PAUSE) {
    drawOverlay(ctx, 'BECALMED', ['The sea waits for its captain.', 'P or Esc to sail on — R to start over.'], 'Paused');
  } else if (world.screen === SCREEN_WIN) {
    drawOverlay(
      ctx,
      'THE TIDE IS YOURS!',
      [
        `The Crimson Wake lies on the bottom and ${world.player.gold} gold`,
        'is stowed in the hold. Songs will be sung of this voyage.',
        `Raiders sunk: ${world.player.kills}   ·   Best haul: ${Math.max(world.best, world.player.gold)} gold`,
      ],
      'Press R to sail again',
    );
  } else if (world.screen === SCREEN_LOSE) {
    drawOverlay(
      ctx,
      'LOST TO THE DEEP',
      [
        'The Saltwind goes down with all hands. The sea keeps its gold.',
        `Gold hoisted: ${world.player.gold}   ·   Raiders sunk: ${world.player.kills}`,
        `The goal was ${ECONOMY.goldGoal} gold and the Crimson Wake at the bottom.`,
      ],
      'Press R to sail again',
    );
  }

  requestAnimationFrame(frame);
}

if (shotName) {
  // A screenshot scene: play the real game forward, then hold the
  // frame still for the camera.
  stageShot(shotName, world, audio);
  updateCamera(cam, world);
  render(ctx, world, cam, input, decor, world.time);
  if (world.screen === SCREEN_WIN) {
    drawOverlay(
      ctx,
      'THE TIDE IS YOURS!',
      [
        `The Crimson Wake lies on the bottom and ${world.player.gold} gold`,
        'is stowed in the hold. Songs will be sung of this voyage.',
        `Raiders sunk: ${world.player.kills}   ·   Best haul: ${Math.max(world.best, world.player.gold)} gold`,
      ],
      'Press R to sail again',
    );
  }
  window.__shotReady = true;
  shotReady = true;
} else {
  requestAnimationFrame(frame);
}

export { shotReady };
