// What the screen shows: the sky behind the tree, textured visible blocks, hanging vines, glowing
// crystals and fire, the creatures, the mossling, particles, the aim cursor, then the HUD or a card.
// It also owns the whole-world overview: every block of the tree at once, labelled.
import {
  AIR, BARK_FROST, BARK_MOSS, BARK_OLD, BARK_YOUNG, BLOCKS, DEW, FIRE, LEAF_POOL, PLAYER,
  ROOT_LAKE, ROOT_STONE, SAP, SAP_CRYSTAL, SOIL_LEAF, SOIL_RICH, SOIL_ROOT, TILE, VIEW,
} from './config.js';
import {
  foliageColor, hash, mix, paintBlock, paintMotes, paintSky, paintVine, shade,
} from './art.js';
import { MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { drawHud, drawLose, drawOverviewTitle, drawPause, drawTitle, drawWin } from './ui.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  let muted = false;

  function visibleRange(game) {
    const { camera } = game;
    return {
      x0: Math.floor(camera.x / TILE) - 1,
      y0: Math.floor(camera.y / TILE) - 1,
      x1: Math.ceil((camera.x + VIEW.width) / TILE) + 1,
      y1: Math.ceil((camera.y + VIEW.height) / TILE) + 1,
    };
  }

  function drawWorld(game, time) {
    const { world, camera, eco } = game;
    const { x0, y0, x1, y1 } = visibleRange(game);
    const health = eco.health;

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        paintBlock(g, id, sx, sy, x, y, time, health, world.get(x, y - 1), world.plantStage(x, y));
      }
    }

    // Vines and leafy fringe hanging from exposed leaf ledges.
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id !== SOIL_LEAF && id !== SOIL_RICH && id !== BARK_MOSS) continue;
        if (world.get(x, y + 1) !== AIR) continue;
        const h = hash(x, y, 31);
        if (h > 0.34) continue;
        const sx = x * TILE - camera.x;
        const sy = (y + 1) * TILE - camera.y;
        paintVine(g, sx + 6 + h * 20, sy + 2, 20 + h * 70, time * 0.8 + h * 8);
      }
    }

    // Soft light from crystals and fire.
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let y = Math.max(0, y0); y <= Math.min(world.height - 1, y1); y += 1) {
      for (let x = Math.max(0, x0); x <= Math.min(world.width - 1, x1); x += 1) {
        const id = world.get(x, y);
        if (id !== SAP_CRYSTAL && id !== FIRE) continue;
        const sx = x * TILE - camera.x + TILE / 2;
        const sy = y * TILE - camera.y + TILE / 2;
        const pulse = 0.6 + Math.sin(time * 3 + x) * 0.25;
        const glow = g.createRadialGradient(sx, sy, 2, sx, sy, id === FIRE ? 84 : 62);
        const color = id === FIRE ? '255,150,60' : '255,211,92';
        glow.addColorStop(0, `rgba(${color},${0.32 * pulse})`);
        glow.addColorStop(1, `rgba(${color},0)`);
        g.fillStyle = glow;
        g.fillRect(sx - 90, sy - 90, 180, 180);
      }
    }
    g.restore();
  }

  function drawBird(c, sx, sy, time) {
    const flap = Math.sin(time * 14 + c.t * 3);
    g.save();
    g.translate(sx, sy);
    g.scale(c.dir < 0 ? -1 : 1, 1);
    g.fillStyle = '#3f7180';
    g.beginPath();
    g.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#8fd1cf';
    g.beginPath();
    g.ellipse(3, -1, 3.6, 3, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2e565f';
    g.beginPath();
    g.moveTo(-1, -1);
    g.lineTo(-7, -6 - flap * 4);
    g.lineTo(-1, 3);
    g.closePath();
    g.fill();
    g.fillStyle = '#e8a04c';
    g.beginPath();
    g.moveTo(6, -1);
    g.lineTo(10, 0);
    g.lineTo(6, 2);
    g.closePath();
    g.fill();
    g.fillStyle = '#14231f';
    g.beginPath();
    g.arc(5, -2, 1.1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawSquirrel(c, sx, sy, time) {
    g.save();
    g.translate(sx, sy);
    g.scale(c.dir < 0 ? -1 : 1, 1);
    const bob = c.state === 'hop' ? Math.abs(Math.sin(time * 8 + c.t)) * 2 : 0;
    g.fillStyle = 'rgba(30,20,10,0.2)';
    g.beginPath();
    g.ellipse(0, 0, 8, 2.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b46a3a';
    g.beginPath();
    g.ellipse(0, -7 - bob, 6, 7.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d18a55';
    g.beginPath();
    g.ellipse(1, -4 - bob, 4, 4.5, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a55f33';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-5, -4 - bob);
    g.quadraticCurveTo(-13, -6 - bob, -10, -17 - bob);
    g.stroke();
    g.fillStyle = '#c77a45';
    g.beginPath();
    g.arc(-10, -17 - bob, 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#8f4f2a';
    g.beginPath();
    g.moveTo(3, -13 - bob);
    g.lineTo(5, -18 - bob);
    g.lineTo(6, -12 - bob);
    g.closePath();
    g.fill();
    g.fillStyle = '#201610';
    g.beginPath();
    g.arc(4, -9 - bob, 1.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawButterfly(c, sx, sy, time) {
    const flap = Math.sin(time * 9 + c.t * 4);
    g.save();
    g.translate(sx, sy);
    const palette = c.t % 2 > 1 ? ['#f0a9c6', '#ffd98a'] : ['#9ad4de', '#f6e7a2'];
    for (const side of [-1, 1]) {
      g.fillStyle = palette[0];
      g.beginPath();
      g.ellipse(side * 4, -1, 4.5, 3 + flap * 2.4, side * 0.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = palette[1];
      g.beginPath();
      g.ellipse(side * 3.4, 2.6, 3.2, 2.2, side * 0.4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#3a3630';
    g.fillRect(-1, -4, 2, 8);
    g.restore();
  }

  function drawSnake(c, sx, sy, time) {
    const angry = c.state === 'hostile';
    const wobble = angry ? Math.sin(time * 12) * 3 : Math.sin(time * 2 + c.t) * 1.5;
    g.save();
    g.translate(sx, sy);
    g.strokeStyle = angry ? '#5a8a3a' : '#567a3a';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-12, 0);
    for (let i = 0; i < 4; i += 1) {
      g.quadraticCurveTo(-14 + i * 3, -6 - (i % 2) * 4, -8 + i * 7, -1 + (i % 2) * 2);
    }
    g.stroke();
    g.fillStyle = angry ? '#6f9d42' : '#6b9145';
    g.beginPath();
    g.arc(12, -6 + wobble * 0.2, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f0e0a0';
    g.beginPath();
    g.arc(9, -10 + wobble * 0.2, 4.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = angry ? '#d64b3a' : '#e0b33e';
    g.beginPath();
    g.arc(12, -10 + wobble * 0.2, 1.5, 0, Math.PI * 2);
    g.fill();
    if (angry) {
      g.strokeStyle = '#d64b3a';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(14, -4);
      g.lineTo(22, -3 + Math.sin(time * 20) * 2);
      g.stroke();
    }
    g.restore();
  }

  function drawPest(c, sx, sy, time) {
    const squirm = Math.sin(time * 6 + c.t * 2) * 2;
    const hit = c.fear > 0 ? Math.sin(time * 30) * 2 : 0;
    g.save();
    g.translate(sx + hit, sy + squirm * 0.2);
    g.scale(c.dir < 0 ? -1 : 1, 1);
    g.fillStyle = 'rgba(20,25,10,0.24)';
    g.beginPath();
    g.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = i % 2 ? '#b9d98a' : '#a4c974';
      g.beginPath();
      g.arc(-8 + i * 6, -6 - Math.sin(i + time * 5) * 2, 5.6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#8fbc62';
    g.beginPath();
    g.arc(15, -8 + Math.sin(time * 6) * 2, 6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2c3a1e';
    g.beginPath();
    g.arc(17, -10, 1.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#5d4a2c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(19, -6);
    g.lineTo(25, -3);
    g.moveTo(19, -4);
    g.lineTo(24, -1);
    g.stroke();
    g.fillStyle = '#78974f';
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(-8 + i * 6, -2, 1.5, 4);
    }
    g.restore();
  }

  function drawCreatures(game, time) {
    const { creatures, camera } = game;
    for (const c of creatures.list) {
      const sx = c.x * TILE - camera.x;
      const sy = c.kind === 'bird' ? c.y * TILE - camera.y : c.y * TILE - camera.y;
      if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) continue;
      if (c.kind === 'bird') drawBird(c, sx, sy, time);
      else if (c.kind === 'squirrel') drawSquirrel(c, sx, sy, time);
      else if (c.kind === 'butterfly') drawButterfly(c, sx, sy, time);
      else if (c.kind === 'snake') drawSnake(c, sx, sy, time);
      else drawPest(c, sx, sy, time);
    }
  }

  function drawPlayer(game, time) {
    const b = game.player.body;
    const px = b.x * TILE - game.camera.x;
    const py = b.y * TILE - game.camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const walk = Math.sin(b.walk) * 2;
    g.save();

    // Shadow on the ground below.
    g.fillStyle = 'rgba(20,26,14,0.22)';
    g.beginPath();
    g.ellipse(px + w / 2, py + h + 2, w * 0.6, 3, 0, 0, Math.PI * 2);
    g.fill();

    // Legs.
    g.fillStyle = '#6c8f4a';
    g.fillRect(px + 3, py + h - 6 + walk, 6, 6);
    g.fillRect(px + w - 10, py + h - 6 - walk, 6, 6);

    // Cloak of leaves.
    const cloak = g.createLinearGradient(px, py, px, py + h);
    cloak.addColorStop(0, '#7fb45a');
    cloak.addColorStop(1, '#4d7c3c');
    g.fillStyle = cloak;
    g.beginPath();
    g.ellipse(px + w / 2, py + h * 0.62, w * 0.58, h * 0.36, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#88bd5f';
    g.beginPath();
    g.ellipse(px + w / 2, py + h * 0.45, w * 0.48, h * 0.25, 0, 0, Math.PI * 2);
    g.fill();

    // Face.
    g.fillStyle = '#f4e6c4';
    g.beginPath();
    g.ellipse(px + w / 2, py + h * 0.36, w * 0.36, h * 0.22, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#26331e';
    const eye = b.facing > 0 ? 1.5 : -1.5;
    g.beginPath();
    g.arc(px + w / 2 + eye, py + h * 0.35, 1.7, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(px + w / 2 + eye - 6 * b.facing, py + h * 0.35, 1.5, 0, Math.PI * 2);
    g.fill();

    // Leaf cap.
    g.fillStyle = '#5e9440';
    g.beginPath();
    g.ellipse(px + w / 2, py + h * 0.18, w * 0.52, h * 0.12, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3c652d';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + w / 2 + 4, py + h * 0.16);
    g.quadraticCurveTo(px + w / 2 + 10, py + h * 0.04, px + w / 2 + 14, py + h * 0.09);
    g.stroke();

    // In water, a little ripple.
    if (b.inWater) {
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(px + w / 2, py + h * 0.55, w * 0.9, 4, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  function drawAim(game, mouse, time) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    const pulse = 0.65 + Math.sin(time * 5) * 0.2;
    g.save();
    g.strokeStyle = `rgba(255,255,240,${pulse})`;
    g.lineWidth = 2;
    const c = 8;
    for (const [dx, dy, ax, ay] of [[0, 0, 1, 1], [TILE, 0, -1, 1], [0, TILE, 1, -1], [TILE, TILE, -1, -1]]) {
      g.beginPath();
      g.moveTo(sx + dx, sy + dy + ay * c);
      g.lineTo(sx + dx, sy + dy);
      g.lineTo(sx + dx + ax * c, sy + dy);
      g.stroke();
    }
    g.restore();
  }

  function drawParticles(game) {
    for (const p of game.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = alpha;
      g.fillStyle = p.color;
      const size = Math.max(1, p.size * TILE);
      g.fillRect(p.x * TILE - game.camera.x, p.y * TILE - game.camera.y, size, size);
    }
    g.globalAlpha = 1;
  }

  function drawScene(game, mouse, time) {
    const shakeX = game.eco.shake > 0 ? (Math.random() - 0.5) * game.eco.shake * 6 : 0;
    const shakeY = game.eco.shake > 0 ? (Math.random() - 0.5) * game.eco.shake * 6 : 0;
    g.save();
    g.translate(shakeX, shakeY);
    paintSky(g, game.camera, 1);
    paintMotes(g, game.camera, time, game.eco.health);
    drawWorld(game, time);
    drawCreatures(game, time);
    drawPlayer(game, time);
    drawParticles(game);
    if (game.run.mode === MODE_PLAY) drawAim(game, mouse, time);
    g.restore();
  }

  /** The whole tree at once, every block simplified to its colour, with labels on the landmarks. */
  function drawOverview(game, time) {
    g.fillStyle = '#182a33';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const bg = g.createRadialGradient(VIEW.width / 2, 260, 40, VIEW.width / 2, 320, 620);
    bg.addColorStop(0, '#3d6d72');
    bg.addColorStop(0.5, '#203d4a');
    bg.addColorStop(1, '#0d1922');
    g.fillStyle = bg;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const W = game.world.width;
    const H = game.world.height;
    const scale = Math.min((VIEW.height - 128) / H, (VIEW.width - 560) / W);
    const ox = VIEW.width / 2 - (W * scale) / 2;
    const oy = 86;
    const health = game.eco.health;

    // A soft halo behind the crown.
    const halo = g.createRadialGradient(ox + W * scale * 0.5, oy + 32 * scale, 4, ox + W * scale * 0.5, oy + 32 * scale, 150);
    halo.addColorStop(0, 'rgba(160,220,140,0.18)');
    halo.addColorStop(1, 'rgba(160,220,140,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const id = game.world.get(x, y);
        if (id === AIR) continue;
        let color = BLOCKS[id].color;
        if (id === SOIL_LEAF || id === SOIL_RICH) color = foliageColor(health);
        if (id === SAP_CRYSTAL) color = '#ffe27a';
        if (id === FIRE) color = '#ff9a3c';
        if (id === BARK_MOSS) color = '#587a41';
        if (id === BARK_FROST) color = '#a9c0d0';
        if (id === ROOT_STONE) color = shade('#6e655a', 0.9);
        g.fillStyle = color;
        g.fillRect(ox + x * scale, oy + y * scale, Math.max(1, scale + 0.35), Math.max(1, scale + 0.35));
      }
    }

    // Glow on the crystals, visible even at this scale.
    for (const gem of game.world.state.gems) {
      if (gem.taken) continue;
      const gx = ox + gem.x * scale;
      const gy = oy + gem.y * scale;
      const glow = g.createRadialGradient(gx, gy, 1, gx, gy, 16);
      glow.addColorStop(0, 'rgba(255,226,122,0.9)');
      glow.addColorStop(1, 'rgba(255,226,122,0)');
      g.fillStyle = glow;
      g.fillRect(gx - 18, gy - 18, 36, 36);
      g.fillStyle = '#fff4c4';
      g.beginPath();
      g.arc(gx, gy, 2.4 + Math.sin(time * 3 + gem.x) * 0.6, 0, Math.PI * 2);
      g.fill();
    }

    // Labels with leader lines, kept on the clear sides of the silhouette.
    const s = game.world.state.structures;
    const label = (text, tx, ty, lx, ly, align = 'left') => {
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(lx, ly);
      g.stroke();
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(tx, ty, 2.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(245,247,232,0.92)';
      g.font = '600 12px system-ui, sans-serif';
      g.textAlign = align;
      g.fillText(text, lx + (align === 'left' ? 6 : -6), ly + 4);
    };
    label('LEAF PALACE', ox + s.palace.x * scale, oy + s.palace.roof * scale, ox + W * scale + 34, oy + 40);
    label('FROST LIMB', ox + 76 * scale, oy + 51 * scale, ox + W * scale + 34, oy + 140);
    label('GIANT BRIDGE', ox + 84 * scale, oy + s.bridge.y * scale, ox + W * scale + 34, oy + 230);
    label('LONELY STUMP', ox + s.island.x * scale, oy + s.island.y * scale, ox + W * scale + 34, oy + 300);
    const leftX = Math.max(34, ox - 36);
    label('LEAF POND', ox + 30 * scale, oy + 46 * scale, leftX, oy + 150, 'right');
    label('THE HEARTWOOD', ox + s.centerX * scale, oy + 96 * scale, leftX, oy + 330, 'right');
    label('ROOT LAKE', ox + s.centerX * scale, oy + 151 * scale, leftX, oy + H * scale - 22, 'right');

    // A little status strip at the bottom.
    drawOverviewTitle(g);
    const barW = 240;
    const bx = VIEW.width / 2 - barW / 2;
    const by = VIEW.height - 40;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(bx, by, barW, 8);
    g.fillStyle = health >= 70 ? '#7fd06a' : health >= 45 ? '#e7c75c' : '#d9534f';
    g.fillRect(bx, by, barW * (health / 100), 8);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.font = '600 12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`TREE HEALTH ${Math.round(health)}%   ·   SAP CRYSTALS ${game.run.crystals}/6`, VIEW.width / 2, by - 12);
  }

  function draw(game, mouse, best, options = {}) {
    muted = Boolean(options.muted);
    const time = performance.now() / 1000;
    if (options.overview) {
      drawOverview(game, time);
      return;
    }
    drawScene(game, mouse, time);
    const mode = game.run.mode;
    if (mode === MODE_PLAY) drawHud(g, game, muted);
    else if (mode === MODE_TITLE) drawTitle(g, game, best);
    else if (mode === MODE_PAUSED) drawPause(g, game);
    else if (mode === MODE_WON) drawWin(g, game, best);
    else drawLose(g, game);
  }

  return { draw, drawOverview };
}
