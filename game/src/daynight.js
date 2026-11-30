// The clock: how far through the day the survivor is, how dark the world is,
// when wolves come out and when they retreat, and the weather that drifts over it.

import { DAY_SECONDS, DUSK_AT, NIGHT_AT, DAWN_AT, WORLD } from './config.js';
import { clamp, smoothstep } from './random.js';
import { regrowNodes } from './world.js';

/** Fraction of the current day that has passed, 0 at dawn and 1 at the next dawn. */
export function dayFraction(state) {
  return state.dayTime / DAY_SECONDS;
}

/** 0 in full daylight, 1 in the dead of night. */
export function darkness(state) {
  const t = dayFraction(state);
  if (t < 0.42) return smoothstep(0.05, 0.0, t) * 0.12;
  if (t < DUSK_AT) return smoothstep(0.42, DUSK_AT, t) * 0.45;
  if (t < NIGHT_AT) return 0.45 + smoothstep(DUSK_AT, NIGHT_AT, t) * 0.45;
  if (t < DAWN_AT) return 0.9;
  return 0.9 - smoothstep(DAWN_AT, 1, t) * 0.78;
}

export function isNight(state) {
  return dayFraction(state) >= DUSK_AT && dayFraction(state) < DAWN_AT;
}

export function isDusk(state) {
  const t = dayFraction(state);
  return t >= 0.42 && t < DUSK_AT;
}

/** The clock as the survivor reads it: "Day 2 — 21:40". */
export function clockLabel(state) {
  const t = dayFraction(state);
  const hours = 6 + t * 24;
  const hh = Math.floor(hours) % 24;
  const mm = Math.floor((hours % 1) * 60);
  return `Day ${state.day} — ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Sun or moon position on the dial, as an angle around the clock face. */
export function dialAngle(state) {
  return dayFraction(state) * Math.PI * 2 - Math.PI / 2;
}

/**
 * Advance the clock by `dt` seconds. Handles dawn (a new day, wolves retreat,
 * nodes regrow, a night survived) and dusk (wolves spawn, handled by enemy.js).
 * Returns true when a new day dawned.
 */
export function advanceClock(state, dt) {
  state.dayTime += dt;
  state.elapsed += dt;
  if (state.dayTime < DAY_SECONDS) return false;
  state.dayTime -= DAY_SECONDS;
  state.day += 1;
  if (state.day > 1) {
    state.nightsSurvived += 1;
    state.score += 100;
    state.stats.nights = state.nightsSurvived;
  }
  state.wolvesSpawnedToday = false;
  regrowNodes(state);
  return true;
}

/** Roll the weather: rain comes and goes, heavier on some days than others. */
export function updateWeather(state, dt, rng) {
  const target = state.day % 3 === 0 ? 0.7 : state.day % 2 === 0 ? 0.25 : 0;
  const drift = (target - state.rain) * dt * 0.05 + (rng() - 0.5) * dt * 0.02;
  state.rain = clamp(state.rain + drift, 0, 0.85);
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt * (1 + state.rain);
    if (cloud.x > WORLD.width + 200) cloud.x = -200;
  }
  for (const fly of state.fireflies) {
    fly.phase += dt * fly.speed;
  }
}
