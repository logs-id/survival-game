// Every tuning number and colour for Emberfall Hollow, in one place.
// The world is a fixed logical meadow; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const WORLD = { width: 2400, height: 1600 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn to dawn) lasts this long in real seconds. */
export const DAY_SECONDS = 150;

/** Fraction of the day when dusk falls and wolves come out. */
export const DUSK_AT = 0.55;
/** Fraction of the day when night is at its darkest. */
export const NIGHT_AT = 0.72;
/** Fraction of the day when dawn breaks and wolves retreat. */
export const DAWN_AT = 0.95;

/** Nights the survivor must live through before the signal fire can be lit. */
export const NIGHTS_TO_WIN = 3;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger points lost per second. */
  hungerDrain: 0.42,
  /** Health lost per second while starving. */
  starveDamage: 3,
  /** Health regained per second while resting by a lit campfire. */
  firesideHeal: 2.5,
  /** Seconds a gather action takes once started. */
  gatherTime: 0.7,
  /** How close a resource node must be to gather it. */
  gatherRange: 84,
  /** Reach of a spear swing, in pixels. */
  attackRange: 108,
  attackArc: 1.15,
  spearDamage: 34,
  unarmedDamage: 8,
  /** Seconds of invulnerability after a wolf bite. */
  hurtCooldown: 0.9,
};

export const WOLF = {
  radius: 15,
  health: 50,
  /** Walk speed while circling at a distance. */
  stalkSpeed: 110,
  /** Charge speed once it commits to the hunt. */
  huntSpeed: 205,
  /** Night makes wolves bolder and faster. */
  nightSpeed: 245,
  biteDamage: 12,
  biteCooldown: 1.2,
  /** Distance at which a wolf stops stalking and charges. */
  chargeRange: 300,
  /** Distance it keeps from a lit campfire while it still fears the light. */
  fireFearRange: 165,
  score: 50,
};

export const WALL = { health: 60, radius: 26 };

export const LIGHT = {
  /** Radius of warm light a lit campfire throws. */
  campfire: 260,
  /** Radius of light a carried torch throws. */
  torch: 200,
  /** Faint light the survivor always carries, so night is never pitch black. */
  ember: 90,
};

/** What each craft costs, and what key builds it. */
export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, hint: 'light + warmth' },
  { key: '2', id: 'torch', name: 'Torch', cost: { wood: 2, fibre: 1 }, hint: 'carry light' },
  { key: '3', id: 'wall', name: 'Spike Wall', cost: { wood: 4 }, hint: 'blocks wolves' },
  { key: '4', id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, hint: 'click to strike' },
  { key: '5', id: 'signal', name: 'Signal Fire', cost: { wood: 20, stone: 5 }, hint: 'win after 3 nights' },
];

export const FOOD = {
  berry: 30,
  meat: 45,
};

export const SCORE = {
  gather: 10,
  night: 100,
  wolf: 50,
  win: 500,
};

export const PALETTE = {
  grassDay: '#5d8a46',
  grassDusk: '#4a6b3c',
  grassNight: '#2c3a2e',
  grassDawn: '#6b7a4a',
  dirt: '#8a6b4a',
  pond: '#4f8fa8',
  pondNight: '#2c4a5e',
  treeTrunk: '#5d4126',
  treeLeaf: '#2f6b2a',
  treeLeafDark: '#1e4a22',
  rock: '#8d8d94',
  rockDark: '#5f5f66',
  berry: '#c94f6d',
  herb: '#7fb069',
  playerCloak: '#c96f2e',
  playerHood: '#8a4a1e',
  playerSkin: '#e8b98a',
  wolf: '#6b6f7a',
  wolfDark: '#4a4d57',
  wolfEye: '#ffd23f',
  fireCore: '#ffb347',
  fireOuter: '#ff6b35',
  panel: 'rgba(20, 24, 18, 0.82)',
  panelEdge: '#3d4a35',
  text: '#f2ead8',
  muted: '#b8b09a',
  danger: '#e5534b',
  good: '#7fb069',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-hollow.best';
