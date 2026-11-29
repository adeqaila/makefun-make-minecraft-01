// The creatures of the canopy. Birds, squirrels and butterflies are passive life, and a healthy tree
// calls more of them; the tree snake is neutral until you dig or strike near it; giant leaf pests eat
// the canopy when the tree is weak. They walk, hop, flutter and crawl over the same block grid.
import {
  AIR, BLOOM, SOIL_LEAF, SOIL_RICH, WORLD,
} from './config.js';

const PASSIVE = ['bird', 'squirrel', 'butterfly'];

export function createCreatures(world, eco, random) {
  const list = [];
  const events = [];
  let clock = 0;
  const structure = world.state.structures;
  const cx = structure.centerX;

  const groundAt = (x, y) => world.solid(Math.floor(x), Math.floor(y + 0.2));

  function reachableTop(x) {
    const top = world.topAt(Math.max(1, Math.min(WORLD.width - 2, Math.floor(x))));
    return top < 30 ? top : Math.max(24, top);
  }

  function spawnOne(kind) {
    if (kind === 'bird') {
      const x = cx + (random() - 0.5) * 80;
      return {
        kind, x, y: reachableTop(x) - 3 - random() * 4, vx: 0, vy: 0,
        dir: random() < 0.5 ? -1 : 1, t: random() * 10, homeX: x, homeY: 0, hp: 1,
        state: 'fly', fear: 0,
      };
    }
    if (kind === 'butterfly') {
      const x = cx + (random() - 0.5) * 76;
      return {
        kind, x, y: reachableTop(x) - 1 - random() * 3, vx: 0, vy: 0,
        dir: 1, t: random() * 10, homeX: x, homeY: 0, hp: 1, state: 'flutter', fear: 0,
      };
    }
    if (kind === 'squirrel') {
      const x = cx + (random() - 0.5) * 60;
      const top = world.topAt(Math.floor(x));
      return {
        kind, x, y: top, vx: 0, vy: 0, dir: random() < 0.5 ? -1 : 1, t: random() * 3,
        homeX: x, hp: 1, state: 'sit', fear: 0, hop: 0,
      };
    }
    if (kind === 'snake') {
      const spots = [cx - 24, cx + 17, 97, cx + 11];
      const x = spots[Math.floor(random() * spots.length)];
      return {
        kind, x, y: world.topAt(Math.max(1, Math.floor(x))), vx: 0, vy: 0,
        dir: 1, t: random() * 8, hp: 3, state: 'coil', fear: 0, cool: 0,
      };
    }
    // Pest: hunt for a leafy perch near the crown.
    let x = cx + (random() - 0.5) * 66;
    let top = world.topAt(Math.floor(x));
    for (let tries = 0; tries < 14; tries += 1) {
      const id = world.get(Math.floor(x), top - 1);
      if (id === SOIL_LEAF || id === SOIL_RICH) break;
      x = cx + (random() - 0.5) * 66;
      top = world.topAt(Math.floor(x));
    }
    return {
      kind: 'pest', x, y: top, vx: 0, vy: 0, dir: random() < 0.5 ? -1 : 1,
      t: random() * 6, hp: 3, state: 'crawl', fear: 0, munch: 0, cool: 0,
    };
  }

  function count(kind) {
    return list.filter((c) => c.kind === kind && c.alive !== false).length;
  }

  function addSnakes() {
    for (let i = 0; i < 3; i += 1) list.push(spawnOne('snake'));
  }
  addSnakes();
  for (let i = 0; i < 8; i += 1) list.push(spawnOne(PASSIVE[i % 3]));
  list.push(spawnOne('pest'));

  function cull(kind, target) {
    for (let i = list.length - 1; i >= 0 && count(kind) > target; i -= 1) {
      if (list[i].kind === kind) list[i].removed = true;
    }
  }

  /** Wake a snake if the player works close to it. Called by the run after a dig or a place. */
  function provokeNear(x, y, radius = 3.5) {
    for (const c of list) {
      if (c.kind === 'snake' && c.state === 'coil' && Math.hypot(c.x - x, c.y - y) < radius) {
        c.state = 'hostile';
        c.t = 0;
        events.push({ kind: 'snake', text: 'The tree snake uncoils!' });
      }
    }
  }

  /**
   * Try to strike a creature at a tile. Returns true when something was struck, so the run spends
   * the click on it rather than on the block under it.
   */
  function strike(cellX, cellY, player) {
    let best = null;
    let bestD = 1.7;
    for (const c of list) {
      if (c.removed) continue;
      const d = Math.hypot(c.x - (cellX + 0.5), c.y - (cellY + 0.8));
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (!best || !player.nearCreature(best)) return false;
    if (best.kind === 'pest') {
      best.hp -= 1;
      best.fear = 1.2;
      events.push({ kind: 'hit', text: 'The pest reels back' });
      if (best.hp <= 0) {
        best.removed = true;
        events.push({ kind: 'pestKilled', text: 'One less leaf-eater', x: best.x, y: best.y });
      }
    } else if (best.kind === 'snake') {
      if (best.state === 'coil') {
        best.state = 'hostile';
        best.t = 0;
        events.push({ kind: 'snake', text: 'The tree snake strikes back!' });
      } else {
        best.hp -= 1;
        best.fear = 2.5;
        events.push({ kind: 'hit', text: 'The snake slips away' });
        if (best.hp <= 0) {
          best.removed = true;
          events.push({ kind: 'snakeGone', text: 'The snake leaves the branch in peace' });
        }
      }
    } else {
      best.fear = 4;
      best.flyAway = true;
      events.push({ kind: 'passive', text: best.kind === 'bird' ? 'The bird bursts away' : 'It flutters off' });
    }
    return true;
  }

  function hitPlayer(c, player, eventsOut) {
    if (c.cool > 0) return;
    c.cool = 2.4;
    const dir = player.body.x + 0.33 > c.x ? 1 : -1;
    player.knock(-dir, c.kind === 'pest' ? 4.5 : 6);
    eventsOut.push({ kind: 'bite', text: c.kind === 'pest' ? 'A pest butts you off balance!' : 'The snake whips you back!' });
  }

  /**
   * Advance every creature. Returns events the run should react to (eaten leaves, bites, deaths) and
   * lets the ecosystem's spawn budget pull the population toward what the tree can hold.
   */
  function update(dt, player) {
    clock += dt;
    const out = [];
    const budget = eco.spawnBudget();

    for (const c of list) {
      c.t += dt;
      if (c.cool > 0) c.cool -= dt;
      if (c.fear > 0) c.fear = Math.max(0, c.fear - dt);

      if (c.kind === 'bird') {
        const flightY = (c.homeY || (c.homeY = c.y));
        if (c.flyAway) {
          c.y -= dt * 7;
          c.x += c.dir * dt * 6;
        } else {
          c.x += Math.sin(c.t * 0.7) * dt * 1.4;
          c.y = flightY + Math.sin(c.t * 1.3) * 0.55;
          if (c.x < cx - 46) { c.x = cx - 46; c.dir = 1; }
          if (c.x > cx + 46) { c.x = cx + 46; c.dir = -1; }
        }
        if (c.y < 4 || c.x < 1 || c.x > WORLD.width - 1) c.removed = true;
      } else if (c.kind === 'butterfly') {
        c.x += Math.sin(c.t * 1.6) * dt * 1.1;
        c.y = (c.homeY || (c.homeY = c.y)) + Math.sin(c.t * 2.3) * 0.45;
        if (c.fear > 0) { c.x += c.dir * dt * 2; c.y -= dt * 1.4; }
        if (c.x < 2 || c.x > WORLD.width - 2 || c.y < 2) c.removed = true;
      } else if (c.kind === 'squirrel') {
        if (!groundAt(c.x, c.y)) {
          c.vy = (c.vy || 0) + 18 * dt;
          c.y += c.vy * dt;
          if (c.y > WORLD.height + 2) c.removed = true;
        } else {
          c.vy = 0;
          c.state = c.fear > 0 ? 'flee' : c.t % 5 < 3 ? 'sit' : 'hop';
          if (c.fear > 0 || c.state === 'hop') {
            const nx = c.x + c.dir * (c.fear > 0 ? 5 : 2.2) * dt;
            if (world.solid(Math.floor(nx), Math.floor(c.y - 0.5)) || !groundAt(nx, c.y)) c.dir *= -1;
            else c.x = nx;
          }
        }
      } else if (c.kind === 'snake') {
        if (c.state === 'hostile') {
          const dx = player.body.x + 0.33 - c.x;
          const dy = player.body.y + 0.5 - c.y;
          const dist = Math.hypot(dx, dy) || 1;
          c.x += (dx / dist) * dt * 3.4;
          c.y += (dy / dist) * dt * 2.6;
          if (dist < 1.1) hitPlayer(c, player, out);
          if (c.t > 11) c.state = 'coil';
        } else if (!groundAt(c.x, c.y)) {
          c.y = Math.min(WORLD.height, c.y + dt * 6);
        }
      } else if (c.kind === 'pest') {
        c.munch = Math.max(0, c.munch - dt);
        if (c.munch === 0) {
          const nx = c.x + c.dir * 0.9 * dt * (c.fear > 0 ? -0.4 : 1);
          if (world.solid(Math.floor(nx), Math.floor(c.y - 0.3)) || !groundAt(nx, c.y)) {
            c.dir *= -1;
          } else {
            c.x = nx;
          }
          // Every few seconds it chews the leaves under it away.
          if (c.t > 5.5 && c.fear === 0) {
            c.t = 0;
            c.munch = 1.6;
            const bx = Math.floor(c.x);
            const by = Math.floor(c.y + 0.1);
            const id = world.get(bx, by);
            if (id === SOIL_LEAF || id === SOIL_RICH || id === BLOOM) {
              world.rawSet(bx, by, AIR);
              out.push({ kind: 'eaten', x: bx, y: by, text: 'A giant pest eats the canopy' });
            }
          }
        }
        if (!groundAt(c.x, c.y)) {
          c.vy = (c.vy || 0) + 16 * dt;
          c.y += c.vy * dt;
          if (c.y > WORLD.height + 2) c.removed = true;
        } else c.vy = 0;
        if (c.t > 0.6 && Math.hypot(c.x - player.body.x, c.y - player.body.y) < 1) hitPlayer(c, player, out);
      }
    }

    // Keep the world populated to the tree's budget as it changes.
    for (const kind of PASSIVE) cull(kind, budget[kind]);
    cull('pest', budget.pests);
    if (clock > 1.6) {
      clock = 0;
      for (const kind of ['bird', 'squirrel', 'butterfly']) {
        if (count(kind) < budget[kind] && random() < 0.8) list.push(spawnOne(kind));
      }
      if (count('pest') < budget.pests && random() < 0.7) list.push(spawnOne('pest'));
    }

    for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].removed) list.splice(i, 1);
    events.push(...out);
    return out;
  }

  function takeEvents() {
    const out = events.slice();
    events.length = 0;
    return out;
  }

  return { list, update, strike, provokeNear, takeEvents, spawnOne };
}
