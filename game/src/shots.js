// The four staged scenes behind ?shot=day|night|craft|dawn. Each one sets the
// world to a moment a real game reaches — midday gathering, a night at the
// campfire, a camp already built, and the dawn of rescue — then the loop paints
// it and raises window.__shotReady for the screenshot driver.

import { DAY_SECONDS } from './config.js';
import { createWorld } from './world.js';
import { SCREEN_PLAY, SCREEN_WON } from './render.js';

/** Put the survivor somewhere open, facing the meadow's centre. */
function placePlayer(state, x, y, facing) {
  state.player.x = x;
  state.player.y = y;
  state.player.facing = facing;
}

/** A tree, a rock and a berry bush close together, for gathering scenes. */
function nearbyNodes(state) {
  const p = state.player;
  const tree = state.nodes.find((n) => n.kind === 'tree' && Math.hypot(n.x - p.x, n.y - p.y) < 500);
  const bush = state.nodes.find((n) => n.kind === 'bush' && Math.hypot(n.x - p.x, n.y - p.y) < 500);
  return { tree, bush };
}

/**
 * Stage the named scene on a fresh world and return the screen to paint over it.
 * `day` — bright midday, the survivor mid-gather at a tree, berries in hand.
 * `night` — deep night, a lit campfire, a torch, and wolves at the firelight's edge.
 * `craft` — the camp already built: campfire, spike wall, spear, menu open.
 * `dawn` — the victory screen: signal fire lit, dawn breaking over the camp.
 */
export function stageShot(name, state) {
  const fresh = createWorld(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.screen = SCREEN_PLAY;
  state.inv = { wood: 8, stone: 6, berry: 5, fibre: 3, meat: 1 };

  if (name === 'night') {
    state.day = 1;
    state.dayTime = DAY_SECONDS * 0.74;
    state.elapsed = DAY_SECONDS * 0.74;
    placePlayer(state, 1200, 800, -Math.PI / 2);
    state.player.hasTorch = true;
    state.player.hasSpear = true;
    state.buildings.push({ kind: 'campfire', x: 1200, y: 700, lit: true, flame: 0 });
    state.wolves.push(
      { x: 980, y: 640, health: 50, mode: 'stalk', biteAt: -99, flash: 0, howl: 1.2, speedJitter: 1 },
      { x: 1420, y: 940, health: 50, mode: 'hunt', biteAt: -99, flash: 0, howl: 4.1, speedJitter: 1 },
    );
    state.message = 'Night falls — stay by the fire';
    state.messageUntil = 99999;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'craft') {
    state.day = 2;
    state.dayTime = DAY_SECONDS * 0.2;
    state.elapsed = DAY_SECONDS * 0.2;
    placePlayer(state, 1200, 800, -Math.PI / 2);
    state.player.hasSpear = true;
    state.buildings.push({ kind: 'campfire', x: 1150, y: 720, lit: true, flame: 0 });
    state.buildings.push({ kind: 'wall', x: 1290, y: 760, health: 60, maxHealth: 60 });
    state.buildings.push({ kind: 'wall', x: 1110, y: 860, health: 45, maxHealth: 60 });
    state.craftOpen = true;
    state.message = 'Camp built — the wolves will think twice';
    state.messageUntil = 99999;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'dawn') {
    state.day = 4;
    state.dayTime = DAY_SECONDS * 0.97;
    state.elapsed = DAY_SECONDS * 0.97;
    state.nightsSurvived = 3;
    state.score = 1240;
    placePlayer(state, 1200, 820, -Math.PI / 2);
    state.player.hasTorch = true;
    state.player.hasSpear = true;
    state.buildings.push({ kind: 'campfire', x: 1140, y: 730, lit: true, flame: 0 });
    state.buildings.push({ kind: 'signal', x: 1260, y: 700, lit: true, flame: 0 });
    state.buildings.push({ kind: 'wall', x: 1100, y: 870, health: 60, maxHealth: 60 });
    state.won = true;
    state.screen = SCREEN_WON;
    return { screen: SCREEN_WON };
  }

  // Default: the day scene.
  state.day = 1;
  state.dayTime = DAY_SECONDS * 0.18;
  state.elapsed = DAY_SECONDS * 0.18;
  placePlayer(state, 1200, 800, -Math.PI / 2);
  const { tree, bush } = nearbyNodes(state);
  if (tree) {
    state.player.x = tree.x + 60;
    state.player.y = tree.y + 40;
    state.player.facing = Math.atan2(tree.y - state.player.y, tree.x - state.player.x);
    state.player.gather = { node: tree, progress: 0.55 };
  }
  if (bush) {
    bush.x = state.player.x + 150;
    bush.y = state.player.y - 60;
  }
  state.message = 'Gather wood — the campfire needs it before dark';
  state.messageUntil = 99999;
  return { screen: SCREEN_PLAY };
}
