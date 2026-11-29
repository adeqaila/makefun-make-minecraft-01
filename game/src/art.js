// CANOPY's art, painted in code: the sky ramp and its clouds, the sun, the far floating islands, and a
// texture for every block. Leaf colours are mixed with the tree's health, so a healthy crown is deep
// green and a dying one turns straw. Nothing here is loaded from a file.
import {
  AIR, BARK_FROST, BARK_MOSS, BARK_OLD, BARK_YOUNG, BLOOM, COPPER_ORE, DEW, DRY_TWIG, FIRE,
  IRON_ORE, LEAF_POOL, ROOT_LAKE, ROOT_STONE, SAP, SAP_CRYSTAL, SAPLING, SKY, SOIL_LEAF, SOIL_RICH,
  SOIL_ROOT, TILE, VIEW,
} from './config.js';

export function hash(x, y, salt = 0) {
  const n = Math.sin((x * 127.1 + y * 311.7 + salt * 74.7) * 0.017) * 43758.5453;
  return n - Math.floor(n);
}

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Blend two #rrggbb colours, 0 for a and 1 for b. */
export function mix(a, b, t) {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return hex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Darken a colour by a factor (0.8 = a little darker). */
export function shade(color, factor) {
  const [r, g, b] = rgb(color);
  return hex(r * factor, g * factor, b * factor);
}

export function foliageColor(health) {
  const t = Math.max(0, Math.min(1, 1 - health / 100));
  if (t < 0.42) return mix('#4f9a44', '#60994a', t / 0.42);
  return mix('#60994a', '#b08a44', (t - 0.42) / 0.58);
}

/** The sky gradient for a camera position, with a warm horizon low and a violet abyss below. */
export function paintSky(g, camera, quality = 1) {
  const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
  for (const stop of SKY.stops) {
    const y = Math.max(0, Math.min(1, (stop.y * TILE - camera.y) / VIEW.height));
    sky.addColorStop(y, stop.color);
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  // The sun, a low pale disc with a soft corona.
  const sx = SKY.sun.x * TILE - camera.x;
  const sy = SKY.sun.y * TILE - camera.y;
  const glow = g.createRadialGradient(sx, sy, 10, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255,244,205,0.85)');
  glow.addColorStop(0.35, 'rgba(255,229,168,0.28)');
  glow.addColorStop(1, 'rgba(255,229,168,0)');
  g.fillStyle = glow;
  g.fillRect(sx - 200, sy - 200, 400, 400);
  g.fillStyle = '#fff6d6';
  g.beginPath();
  g.arc(sx, sy, 26, 0, Math.PI * 2);
  g.fill();

  if (quality > 0.5) {
    // Clouds: slow, soft banks that drift a little apart.
    const t = performance.now() / 1000;
    for (let i = 0; i < 12; i += 1) {
      const baseX = hash(i, 3, 1) * 1900 - 320;
      const baseY = hash(i, 7, 2) * 2800;
      const x = ((baseX + t * (3 + (i % 3))) % 2000) - 360 - camera.x * 0.22;
      const y = baseY - camera.y * 0.28;
      if (y < -160 || y > VIEW.height + 160) continue;
      const w = 90 + hash(i, 2, 5) * 150;
      const alpha = 0.16 + hash(i, 6, 6) * 0.12;
      for (let puff = 0; puff < 6; puff += 1) {
        const px = x + (puff - 2.5) * w * 0.22;
        const py = y + Math.sin(puff * 1.7 + i) * 7;
        const rx = w * (0.42 - Math.abs(puff - 2.5) * 0.05);
        const ry = rx * (0.34 + hash(i, puff, 2) * 0.08);
        const grad = g.createRadialGradient(px, py, 1, px, py, rx);
        grad.addColorStop(0, `rgba(255,253,244,${alpha})`);
        grad.addColorStop(0.6, `rgba(255,253,244,${alpha * 0.55})`);
        grad.addColorStop(1, 'rgba(255,253,244,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Far islands: faint silhouettes drifting in the haze.
    for (let i = 0; i < 4; i += 1) {
      const x = hash(i, 11, 3) * 1500 - 160 - camera.x * 0.1;
      const y = 170 + i * 260 - camera.y * 0.16 + Math.sin(performance.now() / 9000 + i) * 8;
      const w = 60 + hash(i, 5, 7) * 80;
      const a = 0.05 + hash(i, 9, 4) * 0.07;
      g.fillStyle = `rgba(38,58,66,${a})`;
      g.beginPath();
      g.ellipse(x, y, w, 12, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x - w * 0.55, y + 4);
      g.lineTo(x + w * 0.3, y + 4);
      g.lineTo(x + w * 0.05, y + 46);
      g.closePath();
      g.fill();
      g.fillStyle = `rgba(96,140,96,${a * 1.5})`;
      g.beginPath();
      g.ellipse(x - w * 0.1, y - 10, w * 0.6, 12, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** Draw one block at a screen tile, with a texture that never changes for the same world cell. */
export function paintBlock(g, id, sx, sy, wx, wy, time, health, above, stage = 0) {
  const H = hash(wx, wy);
  const H2 = hash(wx, wy, 2);
  const H3 = hash(wx, wy, 3);
  switch (id) {
    case BARK_YOUNG: return bark(g, sx, sy, wx, wy, '#8b5d36', '#6d4527', H, H2);
    case BARK_OLD: return bark(g, sx, sy, wx, wy, '#57402b', '#3f2d1e', H, H2);
    case BARK_MOSS: return bark(g, sx, sy, wx, wy, '#4f6238', '#3a4a2a', H, H2, true);
    case BARK_FROST: return bark(g, sx, sy, wx, wy, '#a9c6cd', '#82a3ad', H, H2, false, true);
    case SOIL_LEAF: return leafSoil(g, sx, sy, wx, wy, health, H, H2, H3);
    case SOIL_RICH: return richSoil(g, sx, sy, wx, wy, H, H2);
    case SOIL_ROOT: return rootSoil(g, sx, sy, wx, wy, H, H2);
    case DRY_TWIG: return twig(g, sx, sy, wx, wy, H, H2);
    case ROOT_STONE: return rootStone(g, sx, sy, wx, wy, H, H2, H3);
    case IRON_ORE: return ore(g, sx, sy, wx, wy, H, H2, '#b8ada2', '#7d7168');
    case COPPER_ORE: return ore(g, sx, sy, wx, wy, H, H2, '#d98a54', '#a05a35');
    case SAP_CRYSTAL: return crystal(g, sx, sy, time, H);
    case SAPLING: return sapling(g, sx, sy, time, H, stage);
    case BLOOM: return bloom(g, sx, sy, time, H);
    case FIRE: return fire(g, sx, sy, time, H);
    case DEW: return water(g, sx, sy, wx, wy, time, above, '#7fd2e4', '#c7f4fa');
    case SAP: return water(g, sx, sy, wx, wy, time, above, '#d9a03a', '#ffe0a0');
    case LEAF_POOL: return water(g, sx, sy, wx, wy, time, above, '#3f9370', '#9ce0bb');
    case ROOT_LAKE: return water(g, sx, sy, wx, wy, time, above, '#315f7c', '#80b9cf');
    default: return undefined;
  }
}

function bark(g, sx, sy, wx, wy, base, dark, H, H2, moss = false, frost = false) {
  g.fillStyle = base;
  g.fillRect(sx, sy, TILE, TILE);
  g.fillStyle = shade(base, 0.82);
  for (let i = 0; i < 3; i += 1) {
    const x = sx + 4 + Math.floor(hash(wx, wy, 10 + i) * (TILE - 8));
    g.fillRect(x, sy, 2, TILE);
  }
  g.fillStyle = dark;
  g.fillRect(sx, sy + Math.floor(6 + H2 * 10), TILE, 2);
  g.fillRect(sx, sy + Math.floor(20 + H * 8), TILE, 1);
  if (moss) {
    g.fillStyle = 'rgba(128,166,84,0.55)';
    for (let i = 0; i < 3; i += 1) {
      const side = i % 2 === 0 ? 0 : TILE - 10;
      const x = sx + side + hash(wx, wy, 20 + i) * 10;
      const y = sy + 4 + hash(wx, wy, 30 + i) * 22;
      g.beginPath();
      g.ellipse(x, y, 3 + H * 5, 2 + H2 * 3, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (frost) {
    g.fillStyle = 'rgba(236,250,255,0.8)';
    g.fillRect(sx, sy, TILE, 3);
    g.fillStyle = 'rgba(210,238,248,0.5)';
    for (let i = 0; i < 3; i += 1) {
      g.fillRect(sx + 5 + hash(wx, wy, 40 + i) * 22, sy + 3, 2, 4 + hash(wx, wy, 50 + i) * 6);
    }
  }
  g.strokeStyle = 'rgba(20,12,8,0.25)';
  g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
}

function leafSoil(g, sx, sy, wx, wy, health, H, H2, H3) {
  const base = foliageColor(health);
  g.fillStyle = shade(base, 0.82);
  g.fillRect(sx, sy, TILE, TILE);
  g.fillStyle = base;
  g.fillRect(sx, sy, TILE, TILE - 6);
  g.fillStyle = mix(base, '#e9f2b4', 0.2);
  g.fillRect(sx, sy, TILE, 3);
  // A few soft leaf shapes, close to the base colour: a crown, not camouflage.
  for (let i = 0; i < 4; i += 1) {
    const x = sx + 4 + hash(wx, wy, 60 + i) * 24;
    const y = sy + 5 + hash(wx, wy, 70 + i) * 20;
    g.fillStyle = mix(base, i % 2 ? '#d8e8a0' : '#2c4a24', 0.14 + H3 * 0.05);
    g.beginPath();
    g.ellipse(x, y, 3 + H * 4, 1.6 + H2 * 2.2, H3 * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = 'rgba(30,48,22,0.22)';
  g.fillRect(sx, sy + TILE - 4, TILE, 4);
}

function richSoil(g, sx, sy, wx, wy, H, H2) {
  g.fillStyle = '#3a7a4b';
  g.fillRect(sx, sy, TILE, TILE);
  g.fillStyle = '#2c5f3a';
  for (let i = 0; i < 6; i += 1) {
    g.fillRect(sx + hash(wx, wy, 80 + i) * TILE, sy + hash(wx, wy, 90 + i) * TILE, 3, 2);
  }
  g.fillStyle = '#8fd08a';
  g.fillRect(sx + 6 + H * 10, sy + 8 + H2 * 8, 2, 2);
  g.fillRect(sx + 18 + H2 * 8, sy + 20 + H * 6, 2, 2);
}

function rootSoil(g, sx, sy, wx, wy, H, H2) {
  g.fillStyle = '#6b4c32';
  g.fillRect(sx, sy, TILE, TILE);
  g.fillStyle = '#553a25';
  g.fillRect(sx, sy + TILE - 6, TILE, 6);
  g.strokeStyle = '#4a3220';
  g.lineWidth = 2;
  for (let i = 0; i < 2; i += 1) {
    g.beginPath();
    g.moveTo(sx + H * TILE, sy);
    g.quadraticCurveTo(sx + (H2 - 0.5) * TILE, sy + TILE / 2, sx + 4 + H2 * 24, sy + TILE);
    g.stroke();
  }
}

function twig(g, sx, sy, wx, wy, H, H2) {
  g.strokeStyle = '#7a5730';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(sx + 4, sy + 22 + H * 6);
  g.lineTo(sx + 28, sy + 8 + H2 * 6);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(sx + 14, sy + 17);
  g.lineTo(sx + 10, sy + 5);
  g.moveTo(sx + 22, sy + 12);
  g.lineTo(sx + 27, sy + 2);
  g.stroke();
  g.fillStyle = '#a9834a';
  g.fillRect(sx + 8, sy + 20, 4, 2);
}

function rootStone(g, sx, sy, wx, wy, H, H2, H3) {
  g.fillStyle = '#6e655a';
  g.fillRect(sx, sy, TILE, TILE);
  g.fillStyle = '#5b5349';
  g.fillRect(sx, sy + TILE - 5, TILE, 5);
  g.strokeStyle = 'rgba(46,40,35,0.7)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(sx + 2, sy + H * 12);
  g.lineTo(sx + 14, sy + 12 + H2 * 8);
  g.lineTo(sx + 22, sy + 6 + H3 * 8);
  g.stroke();
  g.fillStyle = 'rgba(220,205,180,0.28)';
  g.fillRect(sx + 6 + H * 10, sy + 6 + H2 * 8, 6, 3);
}

function ore(g, sx, sy, wx, wy, H, H2, bright, dark) {
  rootStone(g, sx, sy, wx, wy, H, H2, 0.4);
  for (let i = 0; i < 4; i += 1) {
    const x = sx + 5 + hash(wx, wy, 100 + i) * 22;
    const y = sy + 5 + hash(wx, wy, 110 + i) * 22;
    g.fillStyle = i % 2 ? bright : dark;
    g.beginPath();
    g.arc(x, y, 3 + hash(wx, wy, 120 + i) * 2.5, 0, Math.PI * 2);
    g.fill();
  }
}

function crystal(g, sx, sy, time, H) {
  const pulse = 0.5 + Math.sin(time * 3 + H * 9) * 0.25;
  g.save();
  g.shadowColor = `rgba(255,211,92,${0.5 + pulse * 0.5})`;
  g.shadowBlur = 14;
  g.fillStyle = '#ffd35c';
  g.beginPath();
  g.moveTo(sx + 16, sy + 3);
  g.lineTo(sx + 26, sy + 14);
  g.lineTo(sx + 20, sy + 28);
  g.lineTo(sx + 10, sy + 24);
  g.lineTo(sx + 6, sy + 12);
  g.closePath();
  g.fill();
  g.restore();
  g.fillStyle = '#fff4c4';
  g.beginPath();
  g.moveTo(sx + 16, sy + 6);
  g.lineTo(sx + 21, sy + 14);
  g.lineTo(sx + 15, sy + 22);
  g.lineTo(sx + 11, sy + 13);
  g.closePath();
  g.fill();
  g.fillStyle = '#e8a93a';
  g.beginPath();
  g.moveTo(sx + 15, sy + 22);
  g.lineTo(sx + 20, sy + 28);
  g.lineTo(sx + 10, sy + 24);
  g.closePath();
  g.fill();
}

function sapling(g, sx, sy, time, H, stage) {
  const sway = Math.sin(time * 1.6 + H * 9) * 2;
  const height = 10 + stage * 6;
  g.strokeStyle = '#5f7f3a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(sx + 16, sy + 30);
  g.quadraticCurveTo(sx + 16 + sway, sy + 22, sx + 16 + sway, sy + 30 - height);
  g.stroke();
  g.fillStyle = '#79c04a';
  for (let i = 0; i < 2 + stage; i += 1) {
    const side = i % 2 ? 1 : -1;
    const y = sy + 26 - i * (5 + stage * 2);
    g.beginPath();
    g.ellipse(sx + 16 + side * (4 + i), y, 4 + stage, 2.4, side * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  if (stage >= 2) {
    g.fillStyle = '#f2a6c8';
    g.beginPath();
    g.arc(sx + 16 + sway, sy + 8, 3, 0, Math.PI * 2);
    g.fill();
  }
}

function bloom(g, sx, sy, time, H) {
  sapling(g, sx, sy, time, H, 2);
  g.fillStyle = H > 0.5 ? '#f2a6c8' : '#ffd98a';
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.sin(time + H) * 0.2;
    g.beginPath();
    g.ellipse(sx + 16 + Math.cos(a) * 5, sy + 9 + Math.sin(a) * 5, 3.4, 2.4, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#fff3b0';
  g.beginPath();
  g.arc(sx + 16, sy + 9, 2.2, 0, Math.PI * 2);
  g.fill();
}

function fire(g, sx, sy, time, H) {
  const flick = Math.sin(time * 14 + H * 20) * 4;
  g.save();
  g.shadowColor = 'rgba(255,150,50,0.9)';
  g.shadowBlur = 18;
  g.fillStyle = '#ff8a2a';
  g.beginPath();
  g.moveTo(sx + 6, sy + 30);
  g.quadraticCurveTo(sx + 4, sy + 16, sx + 14 + flick, sy + 4);
  g.quadraticCurveTo(sx + 26, sy + 16, sx + 26, sy + 30);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffd35c';
  g.beginPath();
  g.moveTo(sx + 11, sy + 30);
  g.quadraticCurveTo(sx + 10, sy + 18, sx + 16 + flick * 0.5, sy + 12);
  g.quadraticCurveTo(sx + 23, sy + 20, sx + 22, sy + 30);
  g.closePath();
  g.fill();
  g.restore();
}

function water(g, sx, sy, wx, wy, time, above, deep, foam) {
  g.fillStyle = deep;
  g.fillRect(sx, sy, TILE, TILE);
  const top = above !== undefined && above !== SAP && above !== DEW && above !== LEAF_POOL && above !== ROOT_LAKE;
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.fillRect(sx, sy + 4 + Math.sin(time * 1.4 + wx * 0.6) * 2, TILE, 2);
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  const wave = Math.sin(time * 1.8 + wx * 0.9 + wy * 0.4);
  g.moveTo(sx + 3, sy + 12 + wave * 3);
  g.quadraticCurveTo(sx + 16, sy + 8 - wave * 4, sx + 29, sy + 13 + wave * 2);
  g.stroke();
  if (top) {
    g.fillStyle = foam;
    g.fillRect(sx, sy, TILE, 3);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(sx + 4, sy + 3, 8, 1);
    g.fillRect(sx + 20, sy + 4, 6, 1);
  }
  g.fillStyle = 'rgba(8,24,32,0.12)';
  g.fillRect(sx, sy + TILE - 6, TILE, 6);
}

/** Small floating motes and drifting seeds, alive in proportion to the tree's health. */
export function paintMotes(g, camera, time, health, count = 34) {
  const v = health / 100;
  for (let i = 0; i < count; i += 1) {
    const seed = hash(i, 1, 8);
    const x = ((seed * 2200 + time * (6 + seed * 9)) % (VIEW.width + 160)) - 80;
    const y = (hash(i, 2, 9) * 1400 + Math.sin(time * 0.7 + i) * 30 - camera.y * 0.35 + camera.y) % VIEW.height;
    const alpha = 0.18 + v * 0.5 * (0.5 + 0.5 * Math.sin(time * 2 + i));
    g.fillStyle = `rgba(255,248,214,${alpha})`;
    g.beginPath();
    g.arc(x, y, 1.2 + seed * 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

/** A hanging vine, drawn under a leafy ledge: a wavy line with pairs of small leaves. */
export function paintVine(g, x, y, length, phase) {
  g.strokeStyle = 'rgba(62,107,53,0.85)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y);
  const sway = Math.sin(phase) * 4;
  g.quadraticCurveTo(x + sway, y + length * 0.5, x + sway * 0.4, y + length);
  g.stroke();
  g.fillStyle = 'rgba(104,160,78,0.9)';
  for (let i = 1; i < 4; i += 1) {
    const yy = y + (length / 4) * i;
    const xx = x + Math.sin(phase + i * 0.6) * 3;
    g.beginPath();
    g.ellipse(xx + 4, yy, 4.5, 2.4, 0.6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(xx - 4, yy + 2, 4, 2.2, -0.6, 0, Math.PI * 2);
    g.fill();
  }
}

export { AIR, TILE };
