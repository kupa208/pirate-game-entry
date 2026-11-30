// Blacktide — the wind. It has a direction and a strength that drift
// toward a new gust target every few seconds, so no two minutes sail
// the same. The wind is the game's second helm: it decides how fast
// each point of sail really is.
import { WIND } from './config.js';

export function createWind(rng) {
  const wind = {
    angle: rng.range(0, Math.PI * 2), // direction the wind blows TOWARD
    speed: WIND.baseSpeed,
    targetAngle: 0,
    targetSpeed: WIND.baseSpeed,
    timer: 0,
  };
  wind.targetAngle = wind.angle;
  wind.targetSpeed = wind.speed;
  return wind;
}

/** Step the wind forward; retarget the gust when the timer runs out. */
export function updateWind(wind, dt, rng) {
  wind.timer -= dt;
  if (wind.timer <= 0) {
    wind.timer = WIND.changeEvery * rng.range(0.7, 1.3);
    wind.targetAngle = wind.angle + rng.range(-0.9, 0.9);
    wind.targetSpeed = WIND.baseSpeed + rng.range(-WIND.gustSpeed, WIND.gustSpeed);
  }
  // Ease toward the target so the wind turns instead of snapping.
  let diff = wind.targetAngle - wind.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  wind.angle += diff * Math.min(1, dt * WIND.turnRate * 8);
  wind.speed += (wind.targetSpeed - wind.speed) * Math.min(1, dt * 0.5);
}

/**
 * How the wind treats a heading: 1.35 running before it, 1.0 on the
 * beam, 0.32 dead into it. `heading` and `wind.angle` are both the
 * direction of travel / of the wind.
 */
export function windFactor(heading, wind) {
  const aligned = Math.cos(heading - wind.angle); // 1 = dead downwind
  if (aligned >= 0.5) return WIND.withWind;
  if (aligned >= -0.5) return WIND.beamWind;
  // Between beam and dead into the wind, fade down to in-irons.
  const t = (aligned + 0.5) / 1.0; // 0 at beam-ish, 1 at dead into wind
  return WIND.beamWind + (WIND.intoWind - WIND.beamWind) * (1 - t);
}

/** A short compass label for a wind angle, e.g. "NE". */
export function compassLabel(angle) {
  const points = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
  const index = Math.round(((-angle) % (Math.PI * 2)) / (Math.PI / 4));
  return points[((index % 8) + 8) % 8];
}
