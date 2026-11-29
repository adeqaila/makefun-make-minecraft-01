// The one tree, grown from a seed: a tapered trunk, a lumpy canopy, a root crown dangling into the
// void, six great limbs with leaf platforms, ponds of dew and sap, ore veins in the root stone, the
// ruined Leaf Palace on the high plateau, and the Giant Bridge reaching a lonely stump island with
// two broken spans. Every crystal is placed here; the world records them as the goal.
import {
  AIR, BARK_FROST, BARK_MOSS, BARK_OLD, BARK_YOUNG, BLOOM, COPPER_ORE, DEW, DRY_TWIG, IRON_ORE,
  LEAF_POOL, ROOT_LAKE, ROOT_STONE, SAP, SAP_CRYSTAL, SOIL_LEAF, SOIL_RICH, SOIL_ROOT, WORLD,
} from './config.js';

/** A small deterministic hash for shifting colours and lumps without touching the seeded stream. */
function hash(x, y, salt = 0) {
  const n = Math.sin((x * 127.1 + y * 311.7 + salt * 74.7) * 0.017) * 43758.5453;
  return n - Math.floor(n);
}

export function buildAncientTree(world) {
  const W = WORLD.width;
  const H = WORLD.height;
  const cx = Math.floor(W / 2);
  const rand = world.random;
  const cells = world.state.cells;
  const put = (x, y, id) => {
    if (x >= 0 && y >= 0 && x < W && y < H) cells[y * W + x] = id;
  };
  const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? cells[y * W + x] : AIR);
  const disc = (ox, oy, r, id) => {
    const rr = Math.ceil(r);
    for (let dy = -rr; dy <= rr; dy += 1) {
      for (let dx = -rr; dx <= rr; dx += 1) {
        if (dx * dx + dy * dy <= r * r) put(Math.round(ox) + dx, Math.round(oy) + dy, id);
      }
    }
  };
  const surfaceAt = (x) => {
    for (let y = 0; y < H; y += 1) {
      const id = at(x, y);
      if (id !== AIR && id !== DEW && id !== SAP && id !== LEAF_POOL && id !== ROOT_LAKE) return y;
    }
    return H;
  };

  const trunkTop = 27;
  const trunkBottom = 143;
  const trunkHalf = (y) => {
    const t = Math.max(0, Math.min(1, (y - trunkTop) / (trunkBottom - trunkTop)));
    return 5 + t * 7.2 + Math.sin(t * 7.3) * 0.7;
  };

  // The trunk: old heartwood inside, a young bark skin, moss bands and frost high up.
  for (let y = trunkTop; y <= trunkBottom; y += 1) {
    const half = trunkHalf(y);
    const lo = Math.round(cx - half);
    const hi = Math.round(cx + half);
    for (let x = lo; x <= hi; x += 1) {
      const edge = x === lo || x === hi || x === lo + 1 || x === hi - 1;
      let id = edge ? BARK_YOUNG : BARK_OLD;
      if (y < 40 && edge && hash(x, y) > 0.55) id = BARK_FROST;
      if (hash(x, y, 3) > 0.9 && edge) id = BARK_MOSS;
      put(x, y, id);
    }
    // Buttress roots flaring out where the trunk meets the crown.
    if (y > 128) {
      const flare = Math.round((y - 128) * 0.65);
      for (let i = 0; i < flare; i += 1) {
        put(lo - i, y, i > flare - 3 ? BARK_OLD : BARK_MOSS);
        put(hi + i, y, i > flare - 3 ? BARK_OLD : BARK_MOSS);
      }
    }
  }

  // The root crown: a broad knot under the trunk, its roots tapering off into the sky.
  const rootCy = 147;
  for (let y = 136; y <= 158; y += 1) {
    const t = (y - rootCy) / 12;
    if (Math.abs(t) > 1) continue;
    const half = 24 * Math.sqrt(1 - t * t);
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x += 1) {
      const edge = Math.abs(x - cx) > half - 2.5;
      if (at(x, y) === AIR) put(x, y, edge ? SOIL_ROOT : ROOT_STONE);
    }
  }
  for (let i = 0; i < 13; i += 1) {
    const rx = Math.round(cx - 21 + i * 3.5 + (rand() - 0.5) * 2);
    const start = 150 + Math.round(rand() * 4);
    const len = 4 + Math.round(rand() * 9);
    for (let d = 0; d < len; d += 1) {
      const thick = d < len * 0.4 ? 1 : 0;
      put(rx, start + d, d > len - 3 ? BARK_OLD : SOIL_ROOT);
      if (thick) put(rx + 1, start + d, BARK_OLD);
      if (rand() < 0.15) put(rx - 1, start + d, SOIL_ROOT);
    }
  }
  // A dark lake caught in the root bowl, with a root-stone shelf to stand on.
  for (let x = cx - 6; x <= cx + 6; x += 1) {
    for (let y = 150; y <= 153; y += 1) put(x, y, ROOT_LAKE);
    put(x, 154, ROOT_STONE);
    put(x, 149, SOIL_ROOT);
  }

  // Leaf platforms at the end of a limb: two rows of leaf soil over a bark underside.
  function leafPad(px, py, width) {
    for (let dx = -width; dx <= width; dx += 1) {
      const edge = Math.abs(dx) > width - 2;
      put(px + dx, py, SOIL_LEAF);
      put(px + dx, py + 1, edge && hash(px + dx, py, 8) > 0.55 ? BARK_MOSS : edge ? BARK_OLD : SOIL_LEAF);
      if (Math.abs(dx) < width - 1) put(px + dx, py + 2, BARK_OLD);
      if (edge && rand() < 0.65) put(px + dx, py - 1, SOIL_LEAF);
      if (hash(px + dx, py, 9) > 0.82) put(px + dx, py, SOIL_RICH);
    }
  }

  // A limb: a sweeping curve of bark from the trunk to its pad, thicker at the trunk.
  function limb(side, y0, rise, len, thick) {
    const ex = cx + side * len;
    const ey = y0 + rise;
    const ctrlX = cx + side * len * 0.55;
    const ctrlY = y0 - 4;
    let last = null;
    for (let i = 0; i <= 60; i += 1) {
      const t = i / 60;
      const x = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * ctrlX + t * t * ex;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ctrlY + t * t * ey;
      const r = thick * (1 - t * 0.55);
      disc(x, y, r, hash(x, y, 5) > 0.88 ? BARK_MOSS : BARK_OLD);
      last = { x: Math.round(x), y: Math.round(y) };
    }
    leafPad(ex, ey, 6 + Math.round(thick));
    // A tuft of leaves where the limb leaves the trunk.
    disc(cx + side * 4, y0 - 6, 5, SOIL_LEAF);
    return { ex, ey, last };
  }

  const b1 = limb(-1, 55, -8, 26, 3.6); // upper left: the leaf pond
  const b2 = limb(1, 61, -10, 24, 3.4); // upper right: the frost pad
  const b3 = limb(-1, 89, 5, 24, 3.8); // lower left: the burnt limb
  const b4 = limb(1, 84, -2, 24, 4.4); // right: the bridge limb
  const b5 = limb(-1, 114, 7, 20, 3.2); // deep left: twigs and ore
  const b6 = limb(1, 122, 4, 17, 3.0); // deep right

  // The canopy: a lumpy leafy roof a few blocks deep, with sky and open limbs beneath it, so the
  // crown reads as a place you can walk on and shelter under.
  const crownTop = (x) => {
    const edge = Math.max(0, 1 - Math.abs(x - cx) / 49);
    return Math.round(31 - edge * 7 + Math.sin(x * 0.21) * 1.8 + Math.sin(x * 0.085 + 1.3) * 1.3);
  };
  for (let x = cx - 48; x <= cx + 48; x += 1) {
    const top = crownTop(x);
    if (top > 42 || top < 18) continue;
    const depth = 2 + Math.round(hash(x, 1, 12) * 3);
    for (let d = 0; d < depth; d += 1) {
      let id = SOIL_LEAF;
      if (hash(x, top + d, 6) > 0.9) id = SOIL_RICH;
      if (d === depth - 1 && depth >= 4) id = BARK_OLD;
      put(x, top + d, id);
    }
    if (hash(x, top, 13) > 0.68) put(x, top - 1, SOIL_LEAF);
  }
  // Heavy clumps and hanging leaf curtains below the crown.
  for (let i = 0; i < 18; i += 1) {
    const x = Math.round(cx - 45 + i * 5.2 + (rand() - 0.5) * 4);
    const y = crownTop(x) + 3 + Math.round(rand() * 4);
    const rx = 2 + Math.round(rand() * 3);
    const ry = 1 + Math.round(rand() * 2);
    for (let dy = -ry; dy <= ry; dy += 1) {
      for (let dx = -rx; dx <= rx; dx += 1) {
        if (dx * dx + dy * dy <= rx * rx && hash(x + dx, y + dy, 14) > 0.3) put(x + dx, y + dy, SOIL_LEAF);
      }
    }
  }

  // Ponds: dew on the canopy, a leaf pond in the upper left platform.
  for (let x = cx + 17; x <= cx + 22; x += 1) {
    const top = surfaceAt(x);
    if (at(x, top) === SOIL_LEAF) put(x, top, DEW);
    if (at(x, top - 1) === SOIL_LEAF) put(x, top - 1, DEW);
  }
  for (let dx = -2; dx <= 2; dx += 1) {
    put(b1.ex + dx, b1.ey, LEAF_POOL);
    if (Math.abs(dx) === 2) put(b1.ex + dx, b1.ey - 1, SOIL_LEAF);
  }

  // The Leaf Palace: found the plateau, clear it, and raise a ruin of root stone and moss.
  let floorY = 0;
  for (let x = cx - 9; x <= cx + 9; x += 1) floorY = Math.max(floorY, surfaceAt(x));
  for (let x = cx - 17; x <= cx + 10; x += 1) {
    for (let y = floorY - 10; y < floorY; y += 1) put(x, y, AIR);
  }
  for (let x = cx - 8; x <= cx + 8; x += 1) {
    for (let y = floorY; y <= floorY + 2; y += 1) put(x, y, y === floorY ? SOIL_RICH : ROOT_STONE);
  }
  const roof = floorY - 12;
  // A tiered pavilion of leaf and bark: wide eaves, a crown ridge, and mossy pillars.
  for (let x = cx - 4; x <= cx + 4; x += 1) {
    put(x, roof, SOIL_LEAF);
    put(x, roof - 1, x === cx ? BLOOM : SOIL_LEAF);
  }
  for (let x = cx - 7; x <= cx + 7; x += 1) put(x, roof + 1, Math.abs(x - cx) > 5 ? SOIL_LEAF : BARK_OLD);
  for (let x = cx - 9; x <= cx + 9; x += 1) {
    put(x, roof + 2, BARK_OLD);
    put(x, roof + 3, Math.abs(x - cx) > 7 ? SOIL_LEAF : BARK_MOSS);
  }
  for (const px of [cx - 8, cx - 4, cx + 4, cx + 8]) {
    for (let y = roof + 4; y < floorY - 1; y += 1) put(px, y, y % 5 === 0 ? BARK_MOSS : BARK_OLD);
    put(px, roof + 4, BARK_MOSS);
    put(px, roof + 6, COPPER_ORE);
    put(px, floorY - 1, BARK_MOSS);
  }
  // A beam across the front and vines of leaf above the doorway.
  for (let x = cx - 7; x <= cx + 7; x += 1) put(x, floorY - 5, BARK_OLD);
  for (let x = cx - 2; x <= cx + 2; x += 1) put(x, floorY - 4, SOIL_LEAF);
  // Altar and the palace crystal.
  put(cx, floorY - 1, ROOT_STONE);
  put(cx, floorY - 2, SAP_CRYSTAL);
  put(cx - 2, floorY - 1, BLOOM);
  put(cx + 2, floorY - 1, BLOOM);

  // The Giant Bridge: a bark deck out to a lonely stump, with two spans torn away.
  const bridgeY = b4.ey;
  const bridgeStart = b4.ex - 3;
  const bridgeEnd = 92;
  const gaps = [];
  for (let x = bridgeStart; x <= bridgeEnd; x += 1) {
    const broken = (x >= 81 && x <= 83) || (x >= 87 && x <= 89);
    if (broken) {
      gaps.push([x, bridgeY]);
      continue;
    }
    put(x, bridgeY, BARK_OLD);
    if ((x - bridgeStart) % 5 === 0) put(x, bridgeY - 1, BARK_MOSS);
    if ((x - bridgeStart) % 8 === 3) {
      put(x, bridgeY - 1, BARK_OLD);
      put(x, bridgeY - 2, BARK_MOSS);
    }
  }
  put(bridgeStart + 1, bridgeY - 1, BARK_OLD);
  put(bridgeStart + 2, bridgeY - 2, BARK_OLD);
  // The lonely stump island: a floating rock with a leaf crown and the second wayward crystal.
  for (let y = 78; y <= 98; y += 1) {
    const t = Math.max(0, (y - 82) / 16);
    const half = 6 * (1 - t) + 1;
    for (let x = Math.round(97 - half); x <= Math.round(97 + half); x += 1) {
      if (at(x, y) === AIR) put(x, y, y <= 82 ? SOIL_LEAF : y < 86 ? SOIL_ROOT : ROOT_STONE);
    }
  }
  for (let x = 93; x <= 101; x += 1) put(x, 82, SOIL_LEAF);
  put(97, 81, SAP_CRYSTAL);
  put(99, 82, BARK_MOSS);

  // Two small seed islets adrift beside the tree, old pods that rooted in the sky.
  function islet(ix, iy, half) {
    for (let dy = 0; dy <= half * 2; dy += 1) {
      const w = Math.max(0, Math.round(half * (1 - dy / (half * 2 + 1))));
      for (let x = ix - w; x <= ix + w; x += 1) {
        put(x, iy + dy, dy === 0 ? SOIL_LEAF : dy < 3 ? SOIL_ROOT : ROOT_STONE);
      }
    }
    put(ix, iy - 1, BLOOM);
    put(ix - 1, iy - 1, hash(ix, iy, 15) > 0.5 ? SOIL_LEAF : BLOOM);
    for (let d = 0; d < 3; d += 1) put(ix + 1, iy + half * 2 + d, SOIL_ROOT);
    put(ix - 1, iy, hash(ix, iy, 16) > 0.5 ? BARK_MOSS : SOIL_LEAF);
  }
  islet(17, 69, 4);
  islet(87, 115, 3);

  // The upper platforms hold the frost crystal and the pond crystal.
  put(b2.ex, b2.ey - 1, SAP_CRYSTAL);
  put(b2.ex - 2, b2.ey, BARK_FROST);
  put(b2.ex + 2, b2.ey - 1, BARK_FROST);
  put(b1.ex + 4, b1.ey - 1, SAP_CRYSTAL);

  // A crystal in a nook cut into the deep trunk, and one beside the root lake.
  const nookY = 112;
  const nookX = Math.round(cx + trunkHalf(nookY) - 1);
  put(nookX, nookY, SAP_CRYSTAL);
  put(nookX, nookY - 1, AIR);
  put(nookX, nookY + 1, BARK_OLD);
  put(cx - 5, 151, SAP_CRYSTAL);

  // The burnt limb: dry twigs crowd its platform, and old fire scars the bark.
  for (let dx = -7; dx <= 7; dx += 1) {
    const x = b3.ex + dx;
    const y = b3.ey;
    if (hash(x, y, 13) > 0.52) {
      put(x, y, DRY_TWIG);
      if (hash(x, y, 17) > 0.8) put(x, y - 1, DRY_TWIG);
    }
  }
  for (let dx = -3; dx <= 3; dx += 1) if (hash(dx, 3, 21) > 0.4) put(b3.ex + dx, b3.ey - 2, DRY_TWIG);
  for (let i = 0; i < 9; i += 1) {
    const x = Math.round(cx - 18 + rand() * 36);
    const y = Math.round(70 + rand() * 66);
    if (at(x, y) === AIR) put(x, y, DRY_TWIG);
  }

  // Ore veins in the root stone and heartwood, and sap pockets inside the trunk.
  let placed = 0;
  for (let tries = 0; tries < 500 && placed < 26; tries += 1) {
    const x = Math.round(cx - 22 + rand() * 44);
    const y = Math.round(88 + rand() * 64);
    const base = at(x, y);
    if (base !== ROOT_STONE && base !== BARK_OLD && base !== SOIL_ROOT) continue;
    const ore = placed % 2 === 0 ? IRON_ORE : COPPER_ORE;
    disc(x, y, 1.4, ore);
    placed += 1;
  }
  for (let i = 0; i < 5; i += 1) {
    const x = Math.round(cx - 4 + rand() * 8);
    const y = Math.round(58 + rand() * 70);
    for (let dy = 0; dy < 2; dy += 1) for (let dx = 0; dx < 2; dx += 1) {
      if (at(x + dx, y + dy) === BARK_OLD) put(x + dx, y + dy, SAP);
    }
  }

  // Wild blooms in the canopy garden, so the crown reads as alive before you plant anything.
  for (let i = 0; i < 34; i += 1) {
    const x = Math.round(cx - 42 + rand() * 84);
    const top = surfaceAt(x);
    if (top < H && at(x, top - 1) === AIR && at(x, top) === SOIL_LEAF) put(x, top - 1, BLOOM);
  }

  const crystals = [
    [cx, floorY - 2, 'Leaf Palace'],
    [97, 81, 'Lonely Stump'],
    [b1.ex + 4, b1.ey - 1, 'Leaf Pond'],
    [b2.ex, b2.ey - 1, 'Frost Limb'],
    [nookX, nookY, 'Heartwood Nook'],
    [cx - 5, 151, 'Root Lake'],
  ];

  return {
    centerX: cx,
    trunkTop,
    trunkBottom,
    rootY: rootCy,
    palace: { x: cx, y: floorY, floor: floorY, roof },
    bridge: { y: bridgeY, from: bridgeStart, to: bridgeEnd, gaps },
    island: { x: 97, y: 82 },
    crystals,
    spawnX: cx - 12,
  };
}
