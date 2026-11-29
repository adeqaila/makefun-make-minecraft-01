// The block grid of the tree: reading and writing cells, digging and placing, saplings that grow in
// stages, and fire that feeds on dry twigs and burns itself out. The world knows nothing about the
// player or the run; it only says what happened (a plant matured, a fire died).
import {
  AIR, BLOCKS, BLOOM, DEW, DRY_TWIG, FIRE, LEAF_POOL, ROOT_LAKE, SAP, SAPLING, WORLD,
} from './config.js';
import { buildAncientTree } from './tree.js';

const keyOf = (x, y) => y * WORLD.width + x;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    fire: new Map(),
    plants: new Map(),
    fireClock: 0,
    structures: null,
    gems: [],
  };

  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[keyOf(x, y)] : AIR);
  const rawSet = (x, y, id) => {
    if (inside(x, y)) cells[keyOf(x, y)] = id;
  };

  function generate() {
    cells.fill(AIR);
    state.fire.clear();
    state.plants.clear();
    state.structures = buildAncientTree(worldApi);
    state.gems = state.structures.crystals.map(([x, y, name]) => ({ x, y, name, taken: false }));
  }

  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const isWater = (x, y) => Boolean(BLOCKS[get(x, y)].water);

  /** Dig a cell; returns the block gained, or AIR when it cannot be dug. Water and fire give nothing. */
  function dig(x, y) {
    if (!inside(x, y)) return AIR;
    const id = get(x, y);
    if (id === AIR) return AIR;
    if (id === FIRE) {
      state.fire.delete(keyOf(x, y));
      rawSet(x, y, AIR);
      return AIR;
    }
    if (BLOCKS[id].water) return AIR;
    rawSet(x, y, AIR);
    state.plants.delete(keyOf(x, y));
    state.fire.delete(keyOf(x, y));
    return BLOCKS[id].dig ?? id;
  }

  /** Place a block in an empty cell. Saplings register themselves to grow. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    rawSet(x, y, id);
    if (id === SAPLING) state.plants.set(keyOf(x, y), { t: 0, stage: 0 });
    return true;
  }

  /** Start a fire in a dry twig cell (a lightning strike). */
  function ignite(x, y) {
    if (!inside(x, y) || get(x, y) !== DRY_TWIG) return false;
    rawSet(x, y, FIRE);
    state.fire.set(keyOf(x, y), 5 + Math.random() * 5);
    return true;
  }

  /**
   * Advance plants and fire by dt. Returns the cells where a plant matured this step so the run can
   * reward the gardener.
   */
  function update(dt, random) {
    const matured = [];
    for (const [key, plant] of state.plants) {
      plant.t += dt;
      if (plant.t < 7) continue;
      plant.t = 0;
      if (plant.stage < 2) {
        plant.stage += 1;
      } else {
        const x = key % w;
        const y = Math.floor(key / w);
        if (get(x, y) === SAPLING) {
          rawSet(x, y, BLOOM);
          matured.push({ x, y });
        }
        state.plants.delete(key);
      }
    }

    state.fireClock += dt;
    if (state.fireClock < 0.5) return { matured };
    state.fireClock -= 0.5;
    for (const [key, life] of [...state.fire]) {
      const x = key % w;
      const y = Math.floor(key / w);
      if (get(x, y) !== FIRE) {
        state.fire.delete(key);
        continue;
      }
      const next = life - 0.5;
      if (next <= 0) {
        rawSet(x, y, AIR);
        state.fire.delete(key);
        continue;
      }
      state.fire.set(key, next);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (random() < 0.34 && get(x + dx, y + dy) === DRY_TWIG) {
          rawSet(x + dx, y + dy, FIRE);
          state.fire.set(keyOf(x + dx, y + dy), 4 + random() * 5);
        }
      }
    }
    return { matured };
  }

  /** The stage a sapling has grown to (for drawing), 0 when it is not a sapling. */
  function plantStage(x, y) {
    const plant = state.plants.get(keyOf(x, y));
    return plant ? plant.stage : 0;
  }

  function count(id) {
    let n = 0;
    for (let i = 0; i < cells.length; i += 1) if (cells[i] === id) n += 1;
    return n;
  }

  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  const worldApi = {
    random,
    state,
    width: w,
    height: h,
    get,
    rawSet,
    rawGet: get,
    solid,
    isWater,
    dig,
    place,
    ignite,
    update,
    plantStage,
    count,
    topAt,
    generate,
    isFire: (x, y) => get(x, y) === FIRE,
    isPlantable: (x, y) => get(x, y) === AIR && BLOCKS[get(x, y + 1)].solid,
    waterKinds: [DEW, SAP, LEAF_POOL, ROOT_LAKE],
  };

  generate();
  return worldApi;
}
