// The survivor: walking, hunger and health, gathering, and striking at wolves.
// One fixed step of movement and needs per call; the loop in main.js calls it
// 60 times a second.

import { PLAYER, WORLD, STEP, SCORE } from './config.js';
import { clamp } from './random.js';
import { nearestNode, startGather, finishGather, nearCampfire } from './craft.js';
import { isNight } from './daynight.js';

/** Move the survivor with `input` (a -1..1 x/y pair) and run the body's needs. */
export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (state.over || state.won) return;

  const len = Math.hypot(input.x, input.y);
  if (len > 0.01) {
    const nx = input.x / Math.max(1, len);
    const ny = input.y / Math.max(1, len);
    p.x = clamp(p.x + nx * PLAYER.speed * dt, 24, WORLD.width - 24);
    p.y = clamp(p.y + ny * PLAYER.speed * dt, 24, WORLD.height - 24);
    p.facing = Math.atan2(ny, nx);
    p.moving = true;
  } else {
    p.moving = false;
  }

  // Hunger always drains; an empty belly eats at health.
  p.hunger = clamp(p.hunger - PLAYER.hungerDrain * dt, 0, PLAYER.maxHunger);
  if (p.hunger <= 0) {
    p.health -= PLAYER.starveDamage * dt;
  } else if (nearCampfire(state, 200)) {
    p.health = clamp(p.health + PLAYER.firesideHeal * dt, 0, PLAYER.maxHealth);
  }

  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.swing > 0) p.swing -= dt;

  // Gathering: hold still near a node and the bar fills; walk away and it stops.
  if (p.gather) {
    const node = p.gather.node;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (node.amount <= 0 || d > PLAYER.gatherRange + 20 || p.moving) {
      p.gather = null;
    } else {
      p.gather.progress += dt / PLAYER.gatherTime;
      if (p.gather.progress >= 1) finishGather(state);
    }
  }

  // Pick up meat a slain wolf dropped.
  for (const drop of state.drops) {
    if (!drop.taken && Math.hypot(drop.x - p.x, drop.y - p.y) < 34) {
      drop.taken = true;
      state.inv.meat += 1;
      state.score += 5;
    }
  }
  state.drops = state.drops.filter((d) => !d.taken);

  if (p.health <= 0) {
    p.health = 0;
    state.over = true;
    state.screen = 'over';
  }
}

/** Begin gathering the nearest node, if one is in reach. */
export function tryGather(state) {
  const node = nearestNode(state);
  if (node) startGather(state, node);
  return node !== null;
}

/**
 * Swing the spear (or a bare hand) toward `angle`. Wolves in reach and inside
 * the arc take the hit; walls and trees do not block a swing.
 */
export function attack(state, angle) {
  const p = state.player;
  if (p.swing > 0 || state.over || state.won) return;
  p.swing = 0.28;
  p.swingAngle = angle;
  p.facing = angle;
  const damage = p.hasSpear ? PLAYER.spearDamage : PLAYER.unarmedDamage;
  let hitAny = false;
  for (const wolf of state.wolves) {
    if (wolf.health <= 0) continue;
    const dx = wolf.x - p.x;
    const dy = wolf.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > PLAYER.attackRange + wolf.radius) continue;
    const toWolf = Math.atan2(dy, dx);
    let diff = Math.abs(toWolf - angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.attackArc) continue;
    wolf.health -= damage;
    wolf.flash = 0.25;
    const push = 260;
    wolf.x += Math.cos(toWolf) * push * STEP * 6;
    wolf.y += Math.sin(toWolf) * push * STEP * 6;
    hitAny = true;
    if (wolf.health <= 0) {
      wolf.dead = true;
      state.score += SCORE.wolf;
      state.stats.wolvesSlain += 1;
      state.drops.push({ x: wolf.x, y: wolf.y, kind: 'meat', taken: false });
    }
  }
  state.wolves = state.wolves.filter((w) => !w.dead);
  return hitAny;
}
