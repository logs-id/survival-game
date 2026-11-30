// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play, paused,
// game over and victory.
//
// ?seed=N fixes the meadow's layout. ?shot=day|night|craft|dawn (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP, RECIPES } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld } from './world.js';
import { advanceClock, updateWeather } from './daynight.js';
import { updatePlayer, tryGather, attack } from './player.js';
import { updateWolves } from './enemy.js';
import { craft, eatFood, say } from './craft.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_GATHER, ACTION_EAT, ACTION_CRAFT_MENU, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const state = createWorld(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(state);
    state.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
    accumulator = 0;
    announce('Playing. Gather by day, survive the night.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${state.score}. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_WON;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    announce(`Rescued! Score ${state.score}. Best ${best}.`);
  }

  /** Turn a screen-space click into a world action: HUD buttons first, then the meadow. */
  function handleClick(click) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_WON) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Crafting buttons, when the menu is open.
    for (const rect of renderer.craftButtonRects(state)) {
      if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
        craft(state, rect.id);
        return;
      }
    }
    const openRect = renderer.craftOpenRect(state);
    if (openRect && click.x >= openRect.x && click.x <= openRect.x + openRect.w && click.y >= openRect.y && click.y <= openRect.y + openRect.h) {
      state.craftOpen = true;
      return;
    }
    // Otherwise: strike toward the click, in world space.
    const cam = renderer.camera(state);
    const scale = Math.min(canvas.width / 1280, canvas.height / 720);
    const worldX = cam.x + click.x / scale;
    const worldY = cam.y + click.y / scale;
    const angle = Math.atan2(worldY - state.player.y, worldX - state.player.x);
    attack(state, angle);
  }

  function handleActions() {
    // Craft keys and restart are read before takeActions clears the pressed set.
    const craftKeys = input.takeCraftKeys();
    const restart = input.takeRestart();
    const actions = input.takeActions();
    if (restart && (screen === SCREEN_OVER || screen === SCREEN_WON)) startGame();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_GATHER) tryGather(state);
    if (actions & ACTION_EAT) eatFood(state);
    if (actions & ACTION_CRAFT_MENU) state.craftOpen = !state.craftOpen;
    for (const key of craftKeys) {
      const recipe = RECIPES.find((r) => r.key === key);
      if (recipe) craft(state, recipe.id);
    }
    for (const click of input.takeClicks()) handleClick(click);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The meadow lives behind the title: clouds drift, the sun moves.
      advanceClock(state, STEP);
      updateWeather(state, STEP, rng);
      return;
    }
    const dawned = advanceClock(state, STEP);
    if (dawned) say(state, `Day ${state.day} — you survived the night (+100)`);
    updateWeather(state, STEP, rng);
    updatePlayer(state, input.direction(), STEP);
    updateWolves(state, STEP, rng);
    if (state.screen === 'over') endGame();
    else if (state.screen === 'won') winGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
