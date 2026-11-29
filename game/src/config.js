// Every tuning number of CANOPY in one place: the one tree floating in the sky, its blocks, the
// mossling that walks it, the tree's health, and the goals. Tiles are the unit of length, seconds
// the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/** The world is a single ancient tree, tall and narrow, hanging in a void of sky. */
export const WORLD = { width: 104, height: 168 };

export const AIR = 0;
export const BARK_YOUNG = 1;
export const BARK_OLD = 2;
export const BARK_MOSS = 3;
export const BARK_FROST = 4;
export const SOIL_LEAF = 5;
export const SOIL_ROOT = 6;
export const SOIL_RICH = 7;
export const DEW = 8;
export const SAP = 9;
export const LEAF_POOL = 10;
export const ROOT_LAKE = 11;
export const DRY_TWIG = 12;
export const ROOT_STONE = 13;
export const IRON_ORE = 14;
export const COPPER_ORE = 15;
export const SAP_CRYSTAL = 16;
export const SAPLING = 17;
export const FIRE = 18;
export const BLOOM = 19;

/**
 * Each block kind: its name, flat colour, and what it does. `solid` stops the mossling, `water` is
 * swimmable, `plant` grows in stages, `flammable` carries fire, `glow` lights the dark, `ore` is a
 * metal you can build with, `dig` is what it turns into when mined (itself by default).
 */
export const BLOCKS = [
  { name: 'Air', color: null, solid: false },
  { name: 'Young Bark', color: '#8b5d36', solid: true, dig: BARK_YOUNG },
  { name: 'Ancient Bark', color: '#57402b', solid: true, dig: BARK_OLD },
  { name: 'Mossy Bark', color: '#4c6b3d', solid: true, dig: BARK_MOSS },
  { name: 'Frost Bark', color: '#96adc0', solid: true, dig: BARK_FROST },
  { name: 'Leaf Soil', color: '#4e8c3f', solid: true, dig: SOIL_LEAF },
  { name: 'Root Soil', color: '#6b4c32', solid: true, dig: SOIL_ROOT },
  { name: 'Rich Soil', color: '#3a7a4b', solid: true, dig: SOIL_RICH },
  { name: 'Dew', color: '#9adce9', solid: false, water: true },
  { name: 'Liquid Sap', color: '#e6ac42', solid: false, water: true },
  { name: 'Leaf Pond', color: '#4c9f77', solid: false, water: true },
  { name: 'Root Lake', color: '#3d6f8f', solid: false, water: true },
  { name: 'Dry Twig', color: '#9a7440', solid: true, flammable: true, dig: DRY_TWIG },
  { name: 'Root Stone', color: '#6e655a', solid: true, dig: ROOT_STONE },
  { name: 'Iron Ore', color: '#8d7d70', solid: true, ore: true, dig: IRON_ORE },
  { name: 'Copper Ore', color: '#b4704c', solid: true, ore: true, dig: COPPER_ORE },
  { name: 'Sap Crystal', color: '#ffd35c', solid: true, glow: true, dig: SAP_CRYSTAL },
  { name: 'Sapling', color: '#79c04a', solid: false, plant: true, dig: SAPLING },
  { name: 'Fire', color: '#ff9a3c', solid: false },
  { name: 'Bloom', color: '#f2a6c8', solid: false, plant: true, dig: BLOOM },
];

/** How many sap crystals the canopy holds, and the tree health that counts as healed. */
export const CRYSTALS = 6;
export const HEALTH_START = 68;
export const HEALTH_WIN = 85;

/** The blocks the mossling can place, in hotbar order (keys 1 to 7). */
export const HOTBAR = [BARK_YOUNG, SOIL_LEAF, ROOT_STONE, SAPLING, DRY_TWIG, IRON_ORE, COPPER_ORE];
export const START_CARRIED = { [BARK_YOUNG]: 12, [SOIL_LEAF]: 14, [ROOT_STONE]: 6, [SAPLING]: 3, [DRY_TWIG]: 2, [IRON_ORE]: 0, [COPPER_ORE]: 0 };

export const PLAYER = {
  width: 0.66,
  height: 1.42,
  speed: 6.6,
  jump: 11.6,
  gravity: 32,
  maxFall: 26,
  swimGravity: 6.5,
  swimUp: 5.2,
  reach: 6.2,
  hitReach: 5.4,
};

/** Where the run begins: tree health, the storm's first strike, and the best-time key. */
export const BEST_KEY = 'canopy-best';
export const STORM_FIRST = 130;
export const STORM_EVERY = 145;
export const SKY = {
  sun: { x: 88, y: 8 },
  stops: [
    { y: 0, color: '#3f88b4' },
    { y: 42, color: '#7cc2d2' },
    { y: 92, color: '#b4dfd5' },
    { y: 128, color: '#f2d6a4' },
    { y: 168, color: '#2a1f3d' },
  ],
};
