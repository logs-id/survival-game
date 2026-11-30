// Gathering and crafting: what the survivor carries, what a tree or rock gives up,
// what each recipe costs, and the buildings that stand in the meadow afterwards.

import { PLAYER, RECIPES, FOOD, SCORE, WALL, NIGHTS_TO_WIN } from './config.js';
import { clamp } from './random.js';

export const INVENTORY_ORDER = ['wood', 'stone', 'berry', 'fibre', 'meat'];
export const ITEM_LABELS = { wood: 'Wood', stone: 'Stone', berry: 'Berries', fibre: 'Fibre', meat: 'Meat' };
export const ITEM_COLORS = { wood: '#b07a3e', stone: '#9a9aa2', berry: '#c94f6d', fibre: '#7fb069', meat: '#d97b6c' };

/** The nearest gatherable node within reach, or null. */
export function nearestNode(state) {
  const p = state.player;
  let best = null;
  let bestDist = PLAYER.gatherRange;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/** Start gathering `node`: the progress bar runs in player.js until it completes. */
export function startGather(state, node) {
  state.player.gather = { node, progress: 0 };
}

/** Finish one gather action: the node gives up its yield and wears down. */
export function finishGather(state) {
  const gather = state.player.gather;
  if (!gather) return;
  const node = gather.node;
  state.player.gather = null;
  if (node.amount <= 0) return;
  node.amount -= 1;
  for (const [item, count] of Object.entries(node.yield)) {
    state.inv[item] += count;
  }
  state.score += SCORE.gather;
  state.stats.gathered += 1;
  const label = node.kind === 'tree' ? 'wood' : node.kind === 'rock' ? 'stone' : node.kind === 'bush' ? 'berries' : 'fibre';
  say(state, `+${Object.values(node.yield)[0]} ${label}`);
}

/** Eat the best food on hand: berries first, then meat. */
export function eatFood(state) {
  const p = state.player;
  if (state.inv.berry > 0) {
    state.inv.berry -= 1;
    p.hunger = clamp(p.hunger + FOOD.berry, 0, 100);
    say(state, `Ate berries (+${FOOD.berry} hunger)`);
    return true;
  }
  if (state.inv.meat > 0) {
    state.inv.meat -= 1;
    p.hunger = clamp(p.hunger + FOOD.meat, 0, 100);
    say(state, `Ate cooked meat (+${FOOD.meat} hunger)`);
    return true;
  }
  say(state, 'Nothing to eat — gather berries first');
  return false;
}

/** Can the survivor afford this recipe right now? */
export function canAfford(state, recipe) {
  for (const [item, cost] of Object.entries(recipe.cost)) {
    if ((state.inv[item] ?? 0) < cost) return false;
  }
  if (recipe.id === 'signal' && state.nightsSurvived < NIGHTS_TO_WIN) return false;
  if (recipe.id === 'torch' && state.player.hasTorch) return false;
  if (recipe.id === 'spear' && state.player.hasSpear) return false;
  return true;
}

/** Why a recipe cannot be built, for the message line. */
export function craftBlockReason(state, recipe) {
  if (recipe.id === 'signal' && state.nightsSurvived < NIGHTS_TO_WIN) {
    return `Signal fire needs ${NIGHTS_TO_WIN} nights survived (${state.nightsSurvived}/${NIGHTS_TO_WIN})`;
  }
  if (recipe.id === 'torch' && state.player.hasTorch) return 'Already carrying a torch';
  if (recipe.id === 'spear' && state.player.hasSpear) return 'Already carrying a spear';
  const missing = Object.entries(recipe.cost)
    .filter(([item, cost]) => (state.inv[item] ?? 0) < cost)
    .map(([item, cost]) => `${cost - (state.inv[item] ?? 0)} more ${ITEM_LABELS[item].toLowerCase()}`);
  return `Need ${missing.join(', ')}`;
}

/**
 * Build a recipe. Campfires, walls and the signal fire stand on the ground near
 * the survivor; a torch and a spear are carried instead. Returns true on success.
 */
export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canAfford(state, recipe)) {
    say(state, craftBlockReason(state, recipe));
    return false;
  }
  for (const [item, cost] of Object.entries(recipe.cost)) state.inv[item] -= cost;
  const p = state.player;
  const px = p.x + Math.cos(p.facing) * 64;
  const py = p.y + Math.sin(p.facing) * 64;
  if (recipe.id === 'torch') {
    p.hasTorch = true;
    say(state, 'Torch lit — the dark keeps its distance');
  } else if (recipe.id === 'spear') {
    p.hasSpear = true;
    say(state, 'Spear ready — click toward a wolf to strike');
  } else if (recipe.id === 'campfire') {
    state.buildings.push({ kind: 'campfire', x: px, y: py, lit: true, flame: 0 });
    say(state, 'Campfire built — rest here to heal');
  } else if (recipe.id === 'wall') {
    state.buildings.push({ kind: 'wall', x: px, y: py, health: WALL.health, maxHealth: WALL.health });
    say(state, 'Spike wall raised — wolves must chew through it');
  } else if (recipe.id === 'signal') {
    state.buildings.push({ kind: 'signal', x: px, y: py, lit: true, flame: 0 });
    state.won = true;
    state.score += SCORE.win;
    state.screen = 'won';
    say(state, 'The signal fire burns — rescue is coming!');
  }
  state.stats.built += 1;
  return true;
}

/** Put a short message on the screen for a couple of seconds. */
export function say(state, text) {
  state.message = text;
  state.messageUntil = state.elapsed + 3;
}

/** Is there a lit campfire close enough to warm the survivor? */
export function nearCampfire(state, range) {
  const p = state.player;
  for (const b of state.buildings) {
    if ((b.kind === 'campfire' || b.kind === 'signal') && b.lit && Math.hypot(b.x - p.x, b.y - p.y) < range) return b;
  }
  return null;
}
