// The wolves: they come out at dusk, circle at the edge of the firelight, and
// charge when they smell fear. Daylight and dawn send them back to the treeline.

import { WOLF, WALL, PLAYER, WORLD, DUSK_AT, DAWN_AT } from './config.js';
import { clamp, range, angleDelta } from './random.js';
import { dayFraction, isNight } from './daynight.js';
import { nearCampfire } from './craft.js';

/** How many wolves hunt on a given night: more every night the survivor lives. */
export function wolvesForNight(day) {
  return Math.min(1 + day, 5);
}

/** Bring tonight's wolves out of the treeline, at the world's edge. */
export function spawnWolves(state, rng) {
  const count = wolvesForNight(state.day);
  const p = state.player;
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const dist = 700 + rng() * 300;
    state.wolves.push({
      x: clamp(p.x + Math.cos(angle) * dist, 40, WORLD.width - 40),
      y: clamp(p.y + Math.sin(angle) * dist, 40, WORLD.height - 40),
      health: WOLF.health,
      mode: 'stalk',
      biteAt: -99,
      flash: 0,
      howl: rng() * Math.PI * 2,
      speedJitter: 0.9 + rng() * 0.25,
    });
  }
  state.wolvesSpawnedToday = true;
}

/** One wolf's step: stalk, charge, chew a wall, or bite. */
function stepWolf(state, wolf, dt, rng) {
  const p = state.player;
  const dx = p.x - wolf.x;
  const dy = p.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const night = isNight(state);
  const bold = night && state.day >= 2;
  const speed = (night ? WOLF.nightSpeed : WOLF.huntSpeed) * wolf.speedJitter;

  if (wolf.flash > 0) wolf.flash -= dt;

  // A lit campfire holds wolves off — unless it is late and they are bold.
  const fire = nearCampfire(state, WOLF.fireFearRange + 60);
  const fireDist = fire ? Math.hypot(fire.x - wolf.x, fire.y - wolf.y) : Infinity;
  const afraidOfFire = fire && fireDist < WOLF.fireFearRange && !bold;

  // A spike wall in the way gets chewed instead of walked around.
  let wall = null;
  for (const b of state.buildings) {
    if (b.kind !== 'wall') continue;
    if (Math.hypot(b.x - wolf.x, b.y - wolf.y) < WALL.radius + wolf.radius + 6) wall = b;
  }
  if (wall && dist > 90) {
    wall.health -= dt * 14;
    if (wall.health <= 0) state.buildings = state.buildings.filter((b) => b !== wall);
    return;
  }

  let wantX = dx / dist;
  let wantY = dy / dist;
  let moveSpeed = speed;

  if (afraidOfFire) {
    // Circle the firelight, waiting for the survivor to step out of it.
    const fx = (wolf.x - fire.x) / (fireDist || 1);
    const fy = (wolf.y - fire.y) / (fireDist || 1);
    const tangent = wolf.howl > Math.PI ? 1 : -1;
    wantX = fx * 0.4 + -fy * tangent * 0.9;
    wantY = fy * 0.4 + fx * tangent * 0.9;
    moveSpeed = WOLF.stalkSpeed;
    wolf.mode = 'stalk';
  } else if (dist > WOLF.chargeRange && !bold) {
    // Stalk in from a distance, weaving a little so the approach reads.
    const weave = Math.sin(state.elapsed * 1.4 + wolf.howl) * 0.5;
    wantX = dx / dist + -dy / dist * weave * 0.4;
    wantY = dy / dist + dx / dist * weave * 0.4;
    moveSpeed = WOLF.stalkSpeed;
    wolf.mode = 'stalk';
  } else {
    wolf.mode = 'hunt';
  }

  const len = Math.hypot(wantX, wantY) || 1;
  wolf.x = clamp(wolf.x + (wantX / len) * moveSpeed * dt, 30, WORLD.width - 30);
  wolf.y = clamp(wolf.y + (wantY / len) * moveSpeed * dt, 30, WORLD.height - 30);

  // Bite when close enough, no more than once a cooldown.
  if (dist < PLAYER.radius + WOLF.radius + 8 && state.elapsed - wolf.biteAt > WOLF.biteCooldown) {
    wolf.biteAt = state.elapsed;
    if (state.elapsed - p.hurtAt > PLAYER.hurtCooldown) {
      p.health -= WOLF.biteDamage;
      p.hurtAt = state.elapsed;
      p.hurtFlash = 0.35;
      const kb = 140;
      p.x = clamp(p.x + (dx / dist) * kb * 0.2, 24, WORLD.width - 24);
      p.y = clamp(p.y + (dy / dist) * kb * 0.2, 24, WORLD.height - 24);
      if (p.health <= 0) {
        p.health = 0;
        state.over = true;
        state.screen = 'over';
      }
    }
  }
}

/** Advance every wolf, spawn tonight's pack at dusk, and send them home at dawn. */
export function updateWolves(state, dt, rng) {
  const t = dayFraction(state);
  if (!state.wolvesSpawnedToday && t >= DUSK_AT && t < DAWN_AT) spawnWolves(state, rng);
  if (t >= DAWN_AT || t < 0.02) {
    // Dawn: the pack melts back into the trees.
    for (const wolf of state.wolves) {
      const away = Math.atan2(wolf.y - state.player.y, wolf.x - state.player.x);
      wolf.x += Math.cos(away) * 320 * dt;
      wolf.y += Math.sin(away) * 320 * dt;
    }
    state.wolves = state.wolves.filter(
      (w) => w.x > 20 && w.x < WORLD.width - 20 && w.y > 20 && w.y < WORLD.height - 20,
    );
    return;
  }
  for (const wolf of state.wolves) stepWolf(state, wolf, dt, rng);
}
