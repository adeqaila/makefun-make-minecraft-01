// The rules of a run: the ancient tree, its ecosystem, the creatures and the mossling in one world.
// Digging and placing cost or give the tree health, six sap crystals are the treasure, storms set the
// dry limbs alight, and a run ends when the tree's health reaches zero, the mossling falls into the
// sky, or both goals are met. The camera follows, and the particle specks are the world's small talk.
import {
  AIR, BLOCKS, CRYSTALS, DRY_TWIG, FIRE, HEALTH_WIN, HOTBAR, SAPLING, SAP_CRYSTAL, SOIL_LEAF,
  SOIL_RICH, START_CARRIED, STEP, STORM_EVERY, STORM_FIRST, TILE, VIEW, BARK_YOUNG, BARK_MOSS,
  BARK_OLD, BARK_FROST, ROOT_STONE, IRON_ORE, COPPER_ORE, DEW, SAP,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createEcosystem, digCost } from './ecosystem.js';
import { createCreatures } from './creatures.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

/** How much each placed block gives back to the tree. */
const PLACE_HEAL = {
  [SOIL_LEAF]: 1.2, [SOIL_RICH]: 1.5, [SAPLING]: 0.4,
  [BARK_YOUNG]: 0.7, [BARK_MOSS]: 0.7, [BARK_OLD]: 0.6, [BARK_FROST]: 0.6,
  [ROOT_STONE]: 0.3, [IRON_ORE]: 0.3, [COPPER_ORE]: 0.3, [DRY_TWIG]: 0.1,
};

export function createGame(random, audio = null) {
  const world = createWorld(random);
  const player = createPlayer(world);
  let eco = createEcosystem(world);
  let creatures = createCreatures(world, eco, random);

  const camera = { x: 0, y: 0 };
  const particles = [];
  const run = {
    mode: MODE_TITLE,
    time: 0,
    crystals: 0,
    slot: 0,
    carried: { ...START_CARRIED },
    mined: 0,
    placed: 0,
    pestsKilled: 0,
    planted: 0,
    message: '',
    messageT: 0,
    stormAt: STORM_FIRST,
    lost: '',
    digClock: 0,
    flash: 0,
    crate: 0,
  };

  function say(text, seconds = 2.6) {
    run.message = text;
    run.messageT = seconds;
  }

  function spawnParticle(p) {
    if (particles.length > 260) particles.shift();
    particles.push({ max: p.life, ...p });
  }

  function dust(x, y, color, count = 6) {
    for (let i = 0; i < count; i += 1) {
      spawnParticle({
        x: x + 0.5 + (Math.random() - 0.5) * 0.8,
        y: y + 0.5 + (Math.random() - 0.5) * 0.8,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -Math.random() * 2,
        life: 0.5 + Math.random() * 0.5,
        color,
        size: 0.06 + Math.random() * 0.1,
        grav: 8,
      });
    }
  }

  function sparkle(x, y, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      spawnParticle({
        x: x + 0.5,
        y: y + 0.5,
        vx: Math.cos(a) * (1.5 + Math.random() * 2),
        vy: Math.sin(a) * (1.5 + Math.random() * 2),
        life: 0.6 + Math.random() * 0.6,
        color: '#ffd35c',
        size: 0.07 + Math.random() * 0.09,
        grav: 2,
      });
    }
  }

  function reset() {
    world.generate();
    eco = createEcosystem(world);
    creatures = createCreatures(world, eco, random);
    player.spawn(world.state.structures.spawnX);
    Object.assign(run, {
      time: 0,
      crystals: 0,
      slot: 0,
      carried: { ...START_CARRIED },
      mined: 0,
      placed: 0,
      pestsKilled: 0,
      planted: 0,
      message: '',
      messageT: 0,
      stormAt: STORM_FIRST,
      lost: '',
      digClock: 0,
      flash: 0,
    });
    particles.length = 0;
    camera.x = 0;
    camera.y = 0;
    follow(1);
  }

  /** Ease the camera toward the mossling, kept inside the tree's world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.33) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.7) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function addCarried(id) {
    if (id in run.carried) run.carried[id] += 1;
  }

  function collectCrystal(cx, cy) {
    const gem = world.state.gems.find((g) => !g.taken && g.x === cx && g.y === cy);
    if (gem) gem.taken = true;
    run.crystals += 1;
    sparkle(cx, cy, 18);
    audio?.play('crystal');
    if (run.crystals >= CRYSTALS) {
      say(eco.health >= HEALTH_WIN ? 'The last crystal! The canopy wakes' : 'All six crystals! Now heal the tree', 3.4);
    } else {
      say(`Sap crystal ${run.crystals} of ${CRYSTALS}`, 2.4);
    }
  }

  /** Dig the aimed tile, or strike a creature standing on it. Returns what happened, for the scenes. */
  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return 'far';
    if (creatures.strike(cx, cy, player)) {
      audio?.play('hit');
      run.flash = 0.15;
      readCreatureEvents(creatures.takeEvents());
      return 'strike';
    }
    const id = world.get(cx, cy);
    if (id === SAP_CRYSTAL) {
      world.dig(cx, cy);
      collectCrystal(cx, cy);
      run.mined += 1;
      creatures.provokeNear(cx, cy);
      return 'crystal';
    }
    if (id === SAP || id === DEW) return 'water';
    const before = eco.health;
    const gained = world.dig(cx, cy);
    if (gained === AIR) {
      if (id === FIRE) {
        dust(cx, cy, '#ffb347', 10);
        say('You smother the flame', 1.8);
      }
      return 'none';
    }
    run.mined += 1;
    addCarried(gained);
    eco.damage(digCost(gained));
    if (before - eco.health > 0.5) run.flash = Math.max(run.flash, 0.1);
    dust(cx, cy, BLOCKS[id].color ?? '#c9b38c');
    if (id === DRY_TWIG) say('Dry twig — it will carry fire', 1.8);
    creatures.provokeNear(cx, cy);
    audio?.play('dig');
    return 'dug';
  }

  function supported(cx, cy) {
    return world.solid(cx - 1, cy) || world.solid(cx + 1, cy) || world.solid(cx, cy - 1) || world.solid(cx, cy + 1);
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0) {
      say('None left — dig some first', 1.6);
      return false;
    }
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!supported(cx, cy) || world.get(cx, cy) !== AIR) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    eco.heal(PLACE_HEAL[id] ?? 0.4);
    if (id === SAPLING) {
      run.planted += 1;
      audio?.play('plant');
      say('A sapling takes root', 1.8);
    } else {
      audio?.play('place');
    }
    dust(cx, cy, BLOCKS[id].color ?? '#a5c46a', 4);
    creatures.provokeNear(cx, cy);
    return true;
  }

  function readCreatureEvents(events) {
    for (const e of events) {
      if (e.kind === 'eaten') {
        eco.damage(3, 'Leaves are being eaten');
        dust(e.x, e.y, '#6e9b4a', 10);
        audio?.play('hurt');
      } else if (e.kind === 'pestKilled') {
        run.pestsKilled += 1;
        eco.heal(5, 'The canopy thanks you');
        sparkle(e.x, e.y, 10);
      } else if (e.kind === 'bite') {
        run.flash = 0.4;
        audio?.play('hurt');
        say(e.text, 2);
      } else if (e.kind === 'snake' || e.kind === 'snakeGone') {
        say(e.text, 2);
      } else if (e.kind === 'passive') {
        say(e.text, 1.4);
      }
    }
  }

  function storm() {
    const twigs = [];
    for (let y = 0; y < world.height; y += 1) {
      for (let x = 0; x < world.width; x += 1) {
        if (world.get(x, y) === DRY_TWIG) twigs.push([x, y]);
      }
    }
    if (twigs.length === 0) return;
    let lit = 0;
    for (let i = 0; i < twigs.length && lit < 3; i += 1) {
      const [x, y] = twigs[Math.floor(Math.random() * twigs.length)];
      if (world.ignite(x, y)) lit += 1;
    }
    if (lit > 0) {
      audio?.play('fire');
      eco.shake = 0.7;
      say('Lightning strikes the dry limb!', 3.4);
    }
  }

  function checkEnd() {
    if (run.mode !== MODE_PLAY) return;
    if (eco.health <= 0) {
      run.mode = MODE_LOST;
      run.lost = 'The old tree falls silent';
      audio?.play('lose');
      return;
    }
    const b = player.body;
    if (b.y > world.height + 1.5 || b.x < -2 || b.x > world.width + 2) {
      run.mode = MODE_LOST;
      run.lost = 'The sky took you';
      audio?.play('lose');
      return;
    }
    if (run.crystals >= CRYSTALS && eco.health >= HEALTH_WIN) {
      run.mode = MODE_WON;
      audio?.play('win');
    }
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.messageT = Math.max(0, run.messageT - dt);
    run.flash = Math.max(0, run.flash - dt * 2);
    run.digClock = Math.max(0, run.digClock - dt);

    eco.update(dt, player);
    const { matured } = world.update(dt, random);
    for (const plant of matured) {
      eco.plantMatured();
      sparkle(plant.x, plant.y, 12);
      audio?.play('grow');
    }
    player.update(dt, controls.move, controls.jump);
    readCreatureEvents(creatures.update(dt, player));

    if (run.time > run.stormAt) {
      run.stormAt = run.time + STORM_EVERY;
      storm();
    }
    if (controls.slot >= 0) run.slot = Math.max(0, Math.min(HOTBAR.length - 1, controls.slot));

    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.digHeld && run.digClock <= 0) {
      digAt(cell.x, cell.y);
      run.digClock = 0.14;
    }
    if (controls.placePressed) placeAt(cell.x, cell.y);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.vy += (p.grav ?? 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    follow(0.11);
    checkEnd();
  }

  reset();
  return {
    world,
    player,
    camera,
    particles,
    run,
    get eco() { return eco; },
    get creatures() { return creatures; },
    reset,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    say,
    checkEnd,
    collectCrystal,
    storm,
    addCarried,
    sparkle,
    dust,
    blockName: (id) => BLOCKS[id].name,
    tick: (n) => {
      for (let i = 0; i < n; i += 1) step(STEP, { move: 0, jump: false, slot: -1, digHeld: false, placePressed: false, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 } });
    },
  };
}
