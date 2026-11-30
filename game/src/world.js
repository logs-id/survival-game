// The meadow itself: where the trees, rocks, berry bushes and herbs grow, where the
// pond lies, and the drifting clouds and fireflies that give it weather. One call
// grows a whole fresh world from a seed; `reset` grows it again.

import { WORLD } from './config.js';
import { createRandom, range, rangeInt, pick } from './random.js';

const NODE_COUNTS = { tree: 26, rock: 14, bush: 12, herb: 10 };

/** A resource node the survivor can gather from. */
function makeNode(kind, x, y, rng) {
  const base = { kind, x, y, amount: 3, maxAmount: 3, sway: rng() * Math.PI * 2 };
  if (kind === 'tree') return { ...base, amount: 3, yield: { wood: 2 } };
  if (kind === 'rock') return { ...base, amount: 3, yield: { stone: 2 } };
  if (kind === 'bush') return { ...base, amount: 3, yield: { berry: 3 } };
  return { ...base, amount: 2, maxAmount: 2, yield: { fibre: 2 } };
}

function scatter(rng, count, margin) {
  const spots = [];
  for (let i = 0; i < count; i += 1) {
    spots.push({
      x: range(rng, margin, WORLD.width - margin),
      y: range(rng, margin, WORLD.height - margin),
    });
  }
  return spots;
}

/** Grow the whole world state from `seed`. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const state = {
    seed,
    day: 1,
    /** Seconds elapsed inside the current day. */
    dayTime: 8,
    /** Seconds elapsed since the game started. */
    elapsed: 0,
    score: 0,
    nightsSurvived: 0,
    won: false,
    over: false,
    screen: 'title',
    message: '',
    messageUntil: 0,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2 + 120,
      facing: -Math.PI / 2,
      moving: false,
      health: 100,
      hunger: 100,
      swing: 0,
      swingAngle: 0,
      hurtFlash: 0,
      hurtAt: -99,
      hasTorch: false,
      hasSpear: false,
      gather: null,
    },
    inv: { wood: 0, stone: 0, berry: 2, fibre: 0, meat: 0 },
    nodes: [],
    buildings: [],
    wolves: [],
    drops: [],
    pond: { x: WORLD.width * 0.72, y: WORLD.height * 0.3, rx: 190, ry: 120 },
    patches: [],
    flowers: [],
    clouds: [],
    fireflies: [],
    rain: 0,
    rainDrops: [],
    wolvesSpawnedToday: false,
    craftOpen: false,
    stats: { gathered: 0, built: 0, wolvesSlain: 0 },
  };

  for (const [kind, count] of Object.entries(NODE_COUNTS)) {
    for (const spot of scatter(rng, count, 90)) {
      // Keep the clearing around the spawn and the pond clear of nodes.
      const nearSpawn = Math.hypot(spot.x - state.player.x, spot.y - state.player.y) < 190;
      const inPond = Math.hypot((spot.x - state.pond.x) / state.pond.rx, (spot.y - state.pond.y) / state.pond.ry) < 1.15;
      if (nearSpawn || inPond) continue;
      state.nodes.push(makeNode(kind, spot.x, spot.y, rng));
    }
  }

  for (let i = 0; i < 90; i += 1) {
    state.patches.push({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 0, WORLD.height),
      r: range(rng, 18, 70),
      shade: pick(rng, ['#567f41', '#648c4c', '#547a3e', '#6d9455']),
    });
  }
  for (let i = 0; i < 70; i += 1) {
    state.flowers.push({
      x: range(rng, 40, WORLD.width - 40),
      y: range(rng, 40, WORLD.height - 40),
      color: pick(rng, ['#e8a0b4', '#f2d16b', '#c9b8f2', '#f2f2f2']),
    });
  }
  for (let i = 0; i < 7; i += 1) {
    state.clouds.push({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 60, 420),
      speed: range(rng, 6, 16),
      scale: range(rng, 0.7, 1.6),
    });
  }
  for (let i = 0; i < 40; i += 1) {
    state.fireflies.push({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 0, WORLD.height),
      phase: rng() * Math.PI * 2,
      speed: range(rng, 0.4, 1.2),
    });
  }
  return state;
}

/** Grow a fresh world in place, keeping the same seed. */
export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** All resource nodes grow back at dawn. */
export function regrowNodes(state) {
  for (const node of state.nodes) node.amount = node.maxAmount;
}
