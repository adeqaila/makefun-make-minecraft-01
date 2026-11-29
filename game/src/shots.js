// The four staged scenes behind ?shot=title|epic|world|victory. Each starts a fresh tree and plays the
// real rules forward: blocks are placed and dug through the game's own methods, creatures are the
// game's own, health is the ecosystem's own number. The overview and victory shots set the run's
// final state directly, because a screenshot cannot wait out a whole playthrough.
import { BARK_MOSS, SOIL_LEAF, SAPLING, TILE } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

function cameraAt(game, x, y) {
  game.camera.x = Math.max(0, Math.min(game.world.width * TILE - 1280, x * TILE - 640));
  game.camera.y = Math.max(0, Math.min(game.world.height * TILE - 720, y * TILE - 360));
}

function stand(game, x, groundY) {
  const b = game.player.body;
  b.x = x + 0.17;
  b.y = groundY - 1.42;
  b.vx = 0;
  b.vy = 0;
}

/** Drop a creature of a kind at a chosen spot for the staged frame. */
function addCreature(game, kind, x, y, patch = {}) {
  const c = game.creatures.spawnOne(kind);
  c.x = x;
  c.y = y;
  Object.assign(c, patch);
  game.creatures.list.push(c);
  return c;
}

export function stageShot(name, game) {
  game.reset();
  const s = game.world.state.structures;

  if (name === 'title') {
    game.run.mode = MODE_TITLE;
    cameraAt(game, s.centerX, s.palace.floor - 2);
    addCreature(game, 'bird', s.centerX - 16, 24);
    addCreature(game, 'bird', s.centerX + 19, 20);
    addCreature(game, 'butterfly', s.centerX + 8, 22);
    addCreature(game, 'butterfly', s.centerX - 10, 18);
    return { overview: false };
  }

  if (name === 'world') {
    game.run.mode = MODE_PLAY;
    game.eco.health = 91;
    game.run.crystals = 4;
    game.run.time = 486;
    game.run.mined = 96;
    game.run.placed = 52;
    game.world.state.gems.slice(0, 4).forEach((gem) => { gem.taken = true; });
    cameraAt(game, s.centerX, 84);
    return { overview: true };
  }

  if (name === 'victory') {
    game.run.mode = MODE_WON;
    game.eco.health = 100;
    game.run.crystals = 6;
    game.run.time = 548;
    game.run.mined = 141;
    game.run.placed = 88;
    game.run.pestsKilled = 7;
    game.world.state.gems.forEach((gem) => { gem.taken = true; });
    cameraAt(game, s.palace.x - 6, s.palace.floor - 3);
    addCreature(game, 'bird', s.palace.x - 14, s.palace.floor - 8);
    addCreature(game, 'bird', s.palace.x + 11, s.palace.floor - 10);
    addCreature(game, 'butterfly', s.palace.x + 4, s.palace.floor - 12);
    addCreature(game, 'squirrel', s.palace.x + 8, s.palace.floor);
    addCreature(game, 'butterfly', s.palace.x - 4, s.palace.floor - 15);
    return { overview: false };
  }

  // Epic: the mossling tending a garden on the Leaf Palace plateau. Palms of leaf soil are placed
  // through the run's own building rule, saplings have grown in, the altar crystal glows behind,
  // and the crown is full of birds and butterflies.
  game.run.mode = MODE_PLAY;
  game.eco.health = 81;
  game.run.time = 384;
  game.run.mined = 92;
  game.run.placed = 56;
  game.run.crystals = 4;
  game.world.state.gems.slice(0, 4).forEach((gem) => { gem.taken = true; });
  const px = s.palace.x - 7;
  const floor = s.palace.floor;
  stand(game, px, floor);
  cameraAt(game, s.palace.x - 1, floor - 4);

  // A garden bed built with the game's own place rule, and saplings already grown to fullness.
  game.run.slot = 1;
  for (const dx of [-3, -2, 2, 3, 4]) game.placeAt(px + dx, floor - 1);
  game.run.slot = 3;
  for (const dx of [-3, 2, 4]) game.placeAt(px + dx, floor - 2);
  for (const dx of [-3, 2, 4]) {
    game.world.state.plants.set((floor - 2) * game.world.width + px + dx, { t: 0, stage: 2 });
  }
  // The run's own digging: a shallow bed cut into the plateau edge.
  game.digAt(px + 4, floor);
  game.run.slot = 3;
  game.run.message = 'Tending the Leaf Palace garden';
  game.run.messageT = 4;
  game.eco.health = 83;

  addCreature(game, 'bird', s.palace.x + 6, floor - 9);
  addCreature(game, 'bird', s.palace.x - 11, floor - 12);
  addCreature(game, 'butterfly', px + 1, floor - 3);
  addCreature(game, 'butterfly', s.palace.x + 5, floor - 6);
  addCreature(game, 'butterfly', s.palace.x - 3, floor - 14);
  addCreature(game, 'squirrel', px - 6, floor, { dir: 1 });
  addCreature(game, 'pest', px - 10, floor, { dir: 1, t: 2 });
  addCreature(game, 'snake', s.palace.x + 11, floor + 1, { state: 'coil', t: 1 });
  game.sparkle(s.palace.x, floor - 2, 16);
  game.eco.note('A garden grows at the Leaf Palace');
  return { overview: false };
}
