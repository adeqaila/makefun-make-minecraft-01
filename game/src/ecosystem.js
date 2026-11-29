// The tree's living state: one health number that every act feeds or drains, a slow natural mending,
// fire that eats the number while it burns, the Giant Bridge's repair reward, and the root
// foundations the canopy grows for a gardener who keeps it well. Also the spawn budget the creatures
// read: a healthy tree brims with life.
import {
  BARK_MOSS, BLOCKS, FIRE, HEALTH_START, PLAYER, SAPLING,
} from './config.js';

/** What mining each block costs the tree; richer, living blocks hurt it more. */
export function digCost(id) {
  if (id === SAPLING) return 0;
  const block = BLOCKS[id];
  if (!block) return 0;
  if (block.water || block.plant) return 0;
  if (block.name.includes('Frost')) return 0.8;
  if (block.name.includes('Mossy')) return 0.9;
  if (block.name.includes('Young Bark')) return 1.2;
  if (block.name.includes('Ancient Bark')) return 1.5;
  if (block.name.includes('Leaf Soil')) return 1.6;
  if (block.name.includes('Rich Soil')) return 1.1;
  if (block.name.includes('Root')) return 1.0;
  if (block.name.includes('Twig')) return 0.2;
  return 0.5;
}

export function createEcosystem(world) {
  const eco = {
    health: HEALTH_START,
    quiet: 0,
    scaffoldClock: 0,
    bridgeRepaired: false,
    notes: [],
    shake: 0,
  };

  function note(text) {
    if (eco.notes.some((n) => n.text === text)) eco.notes[0].fresh = 0;
    eco.notes.push({ text, fresh: 0 });
    if (eco.notes.length > 3) eco.notes.shift();
  }

  function damage(amount, text) {
    if (amount <= 0) return;
    eco.health = Math.max(0, eco.health - amount);
    eco.quiet = 0;
    if (text) note(text);
  }

  function heal(amount, text) {
    if (amount <= 0) return;
    eco.health = Math.min(100, eco.health + amount);
    if (text) note(text);
  }

  function status() {
    if (eco.health >= 88) return 'Awakening';
    if (eco.health >= 70) return 'Healthy';
    if (eco.health >= 45) return 'Wounded';
    if (eco.health >= 20) return 'Withering';
    return 'Dying';
  }

  /** How alive the canopy looks: 0 (ash) to 1 (in full leaf). */
  function vitality() {
    return Math.max(0, Math.min(1, eco.health / 100));
  }

  /** The number of each passive creature a tree this healthy can hold. */
  function spawnBudget() {
    const v = vitality();
    return {
      birds: 2 + Math.round(v * 5),
      squirrels: 1 + Math.round(v * 3),
      butterflies: 3 + Math.round(v * 7),
      pests: Math.max(1, Math.round((1 - v) * 4)),
    };
  }

  /** The tree grows a mossy footing into the nearest broken bridge span, if it is well enough. */
  function growFooting(player) {
    const gaps = world.state.structures.bridge.gaps;
    const px = player.body.x + PLAYER.width / 2;
    const py = player.body.y;
    let best = null;
    let bestD = Infinity;
    for (const [gx, gy] of gaps) {
      if (world.get(gx, gy) !== 0) continue;
      const d = Math.abs(gx - px) + Math.abs(gy - py) * 0.5;
      if (d < bestD && d < 14) {
        bestD = d;
        best = [gx, gy];
      }
    }
    if (!best) return;
    world.place(best[0], best[1], BARK_MOSS);
    heal(0.5);
    note('The canopy grows a footing for you');
  }

  /**
   * Advance the tree's state by dt. It mends when left quiet, burns while fire lives, rewards a
   * repaired bridge once, and grows foundations for a healthy canopy. `player` may be null in a
   * screenshot scene where nothing is growing.
   */
  function update(dt, player) {
    eco.quiet += dt;
    eco.shake = Math.max(0, eco.shake - dt * 3);
    for (const n of eco.notes) n.fresh += dt;

    const fire = world.count(FIRE);
    if (fire > 0) {
      eco.health = Math.max(0, eco.health - Math.min(2.2, fire * 0.3) * dt);
      eco.quiet = 0;
      eco.shake = Math.min(1, eco.shake + dt * 0.4);
    } else if (eco.quiet > 18 && eco.health < 76) {
      eco.health = Math.min(76, eco.health + 0.16 * dt);
    }

    if (!eco.bridgeRepaired) {
      const gaps = world.state.structures.bridge.gaps;
      if (gaps.every(([x, y]) => BLOCKS[world.get(x, y)].solid)) {
        eco.bridgeRepaired = true;
        eco.bridgeClock = 0;
        heal(18, 'The Giant Bridge holds again!');
      }
    }

    if (player) {
      eco.scaffoldClock += dt;
      if (eco.scaffoldClock > 4) {
        eco.scaffoldClock = 0;
        if (eco.health >= 76) growFooting(player);
      }
    }
  }

  /** A sapling became a bloom: the garden pays the tree back. */
  function plantMatured() {
    heal(4, 'A bloom opens, and the tree breathes easier');
  }

  function reset() {
    eco.health = HEALTH_START;
    eco.quiet = 0;
    eco.scaffoldClock = 0;
    eco.bridgeRepaired = false;
    eco.notes.length = 0;
    eco.shake = 0;
  }

  return {
    get health() { return eco.health; },
    set health(value) { eco.health = Math.max(0, Math.min(100, value)); },
    notes: eco.notes,
    get shake() { return eco.shake; },
    damage, heal, status, vitality, spawnBudget, update, plantMatured, reset,
    get repaired() { return eco.bridgeRepaired; },
    note,
  };
}

/** Helpers used by the renderer to tint foliage with health: green at 100, straw at 0. */
export const LIFE_GREEN = '#57a34a';
export const LIFE_STRAW = '#a97c3f';
