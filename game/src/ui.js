// The interface: the tree-health bar and goal pips, the crystal counter, the hotbar, the controls
// legend, toasts, and the title, pause, victory and loss cards. Everything is drawn over the real
// world, never in place of it.
import {
  BLOCKS, CRYSTALS, HEALTH_WIN, HOTBAR, VIEW,
} from './config.js';
import { paintBlock, mix } from './art.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function healthColor(health) {
  if (health >= 70) return '#7fd06a';
  if (health >= 45) return '#e7c75c';
  if (health >= 20) return '#e2954c';
  return '#d9534f';
}

function diamond(g, x, y, r, filled) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r * 0.78, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r * 0.78, y);
  g.closePath();
  if (filled) {
    g.fillStyle = '#ffd35c';
    g.fill();
    g.strokeStyle = '#fff2b8';
    g.lineWidth = 1.4;
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(255,255,255,0.38)';
    g.lineWidth = 1.4;
    g.stroke();
  }
}

function leafIcon(g, x, y, s, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, s, s * 0.55, -0.55, 0, Math.PI * 2);
  g.fill();
}

/** The in-play HUD: tree health, goal, crystals, clock, hotbar and hints. */
export function drawHud(g, game, muted = false) {
  const { run, eco } = game;
  const health = eco.health;
  g.save();
  g.textAlign = 'left';

  // Wordmark and tree health.
  g.font = `600 15px ${FONT}`;
  g.fillStyle = 'rgba(18,38,30,0.72)';
  roundRect(g, 20, 18, 306, 86, 10);
  g.fill();
  g.fillStyle = 'rgba(232,247,226,0.9)';
  g.font = `600 13px ${FONT}`;
  g.fillText('THE CANOPY', 36, 40);
  g.font = `600 12px ${FONT}`;
  g.fillStyle = healthColor(health);
  leafIcon(g, 44, 61, 8, healthColor(health));
  g.fillStyle = 'rgba(255,255,255,0.84)';
  g.font = `600 12px ${FONT}`;
  g.fillText(eco.status(), 58, 65);
  g.textAlign = 'right';
  g.fillStyle = healthColor(health);
  g.font = `700 15px ${FONT}`;
  g.fillText(`${Math.round(health)}%`, 308, 65);

  // Health bar.
  const bx = 36;
  const by = 74;
  const bw = 272;
  g.fillStyle = 'rgba(8,20,14,0.65)';
  roundRect(g, bx, by, bw, 11, 5.5);
  g.fill();
  const fill = Math.max(0, Math.min(1, health / 100));
  g.fillStyle = healthColor(health);
  roundRect(g, bx + 2, by + 2, Math.max(4, (bw - 4) * fill), 7, 3.5);
  g.fill();
  // The goal notch.
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(bx + (bw * HEALTH_WIN) / 100, by - 3, 2, 17);

  // Goal line under the bar.
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = `500 12px ${FONT}`;
  g.fillText(`Heal to ${HEALTH_WIN}%  ·  gather sap crystals ${run.crystals}/${CRYSTALS}`, 36, 97);

  // Crystals and clock, top right.
  g.textAlign = 'right';
  g.fillStyle = 'rgba(18,38,30,0.6)';
  roundRect(g, VIEW.width - 262, 18, 242, 54, 10);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = `600 12px ${FONT}`;
  g.fillText('SAP CRYSTALS', VIEW.width - 38, 38);
  g.textAlign = 'left';
  for (let i = 0; i < CRYSTALS; i += 1) diamond(g, VIEW.width - 238 + i * 26, 58, 9, i < run.crystals);
  g.textAlign = 'right';
  g.font = `600 13px ${FONT}`;
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.fillText(formatTime(run.time), VIEW.width - 38, 64);

  // Hotbar.
  const slots = HOTBAR.length;
  const slotW = 58;
  const total = slots * slotW;
  const startX = VIEW.width / 2 - total / 2;
  const y = VIEW.height - 78;
  for (let i = 0; i < slots; i += 1) {
    const id = HOTBAR[i];
    const x = startX + i * slotW;
    const selected = i === run.slot;
    g.fillStyle = selected ? 'rgba(255,246,214,0.92)' : 'rgba(12,25,18,0.6)';
    roundRect(g, x, y, slotW - 6, slotW - 6, 8);
    g.fill();
    g.save();
    g.globalAlpha = run.carried[id] > 0 ? 1 : 0.35;
    paintBlock(g, id, x + 11, y + 11, id * 7, 3, 0, 100, 0);
    g.restore();
    g.fillStyle = selected ? 'rgba(20,30,20,0.9)' : 'rgba(255,255,255,0.75)';
    g.font = `600 10px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(String(i + 1), x + 6, y + 14);
    g.textAlign = 'right';
    g.fillStyle = selected ? 'rgba(20,30,20,0.9)' : 'rgba(255,255,255,0.75)';
    g.fillText(String(run.carried[id]), x + slotW - 12, y + slotW - 12);
  }
  // Held block name.
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = `600 12px ${FONT}`;
  g.fillText(BLOCKS[HOTBAR[run.slot]].name, VIEW.width / 2, y - 10);

  // Controls legend.
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.62)';
  g.font = `500 11px ${FONT}`;
  g.fillText('A/D walk   W jump   LMB dig or strike   RMB place   1-7 choose   P pause', 22, VIEW.height - 24);
  g.textAlign = 'right';
  g.fillText(muted ? 'sound off (M)' : 'M mute', VIEW.width - 22, VIEW.height - 24);

  g.restore();

  // Toast: the latest thing the tree or the player did.
  const note = eco.notes[eco.notes.length - 1];
  const text = run.messageT > 0 ? run.message : note && note.fresh < 2.8 ? note.text : '';
  if (text) {
    g.save();
    g.textAlign = 'center';
    g.font = `600 16px ${FONT}`;
    const w = g.measureText(text).width + 44;
    g.fillStyle = 'rgba(14,30,22,0.68)';
    roundRect(g, VIEW.width / 2 - w / 2, 116, w, 34, 17);
    g.fill();
    g.fillStyle = '#eaf7df';
    g.fillText(text, VIEW.width / 2, 139);
    g.restore();
  }
}

function overlay(g, alpha = 0.62) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, `rgba(9,28,26,${alpha})`);
  grad.addColorStop(0.55, `rgba(12,32,28,${alpha * 0.86})`);
  grad.addColorStop(1, `rgba(6,18,20,${alpha})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(10,26,22,0.72)';
  roundRect(g, x, y, w, h, 16);
  g.fill();
  g.strokeStyle = 'rgba(190,226,188,0.22)';
  g.lineWidth = 1.5;
  g.stroke();
}

/** The title screen: name, promise, how to play and the goal, in a column beside the tree. */
export function drawTitle(g, game, best) {
  const side = g.createLinearGradient(0, 0, 980, 0);
  side.addColorStop(0, 'rgba(7,23,26,0.92)');
  side.addColorStop(0.55, 'rgba(8,26,28,0.74)');
  side.addColorStop(1, 'rgba(8,26,28,0)');
  g.fillStyle = side;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const floor = g.createLinearGradient(0, 400, 0, VIEW.height);
  floor.addColorStop(0, 'rgba(4,16,18,0)');
  floor.addColorStop(1, 'rgba(4,16,18,0.5)');
  g.fillStyle = floor;
  g.fillRect(0, 400, VIEW.width, VIEW.height - 400);

  g.save();
  g.textAlign = 'left';
  g.fillStyle = '#f3f1cf';
  g.font = `700 96px ${SERIF}`;
  g.fillText('CANOPY', 76, 216);
  g.font = `600 15px ${FONT}`;
  g.fillStyle = '#cfe6b6';
  g.fillText('ONE ANCIENT TREE, ADRIFT IN THE SKY', 80, 250);
  g.font = `400 16px ${FONT}`;
  g.fillStyle = 'rgba(232,242,222,0.84)';
  g.fillText('Mend its wounds, gather six sap crystals, and wake the canopy.', 80, 284);

  panel(g, 64, 314, 636, 214);
  g.font = `600 12px ${FONT}`;
  g.fillStyle = '#a9d18a';
  g.fillText('HOW TO GROW', 92, 344);
  g.font = `400 14px ${FONT}`;
  g.fillStyle = 'rgba(240,246,232,0.9)';
  const rows = [
    'Mine bark and leaf soil with the left button. Build with the right. 1-7 choose a block.',
    'Every block you dig costs the tree health. Planting and placing give it back.',
    'A healthy tree calls birds and butterflies, grows footings, and opens blossoms.',
    'Leaf pests, fire on the dry limbs, and the long drop into the sky can end the run.',
  ];
  rows.forEach((line, i) => g.fillText(line, 92, 374 + i * 25));
  g.font = `600 13px ${FONT}`;
  g.fillStyle = '#ffd35c';
  g.fillText('YOUR GOALS  ·  HEAL THE TREE TO 85%  ·  RECOVER 6/6 SAP CRYSTALS', 92, 508);

  g.font = `600 21px ${FONT}`;
  g.fillStyle = '#f7f8e8';
  const pulse = 0.72 + Math.sin(performance.now() / 380) * 0.28;
  g.globalAlpha = pulse;
  g.fillText('Press SPACE or click to climb', 80, 594);
  g.globalAlpha = 1;
  g.font = `500 13px ${FONT}`;
  g.fillStyle = 'rgba(220,235,214,0.7)';
  g.fillText(best > 0 ? `Best bloom ${formatTime(best)}` : 'A run takes a few minutes. The tree remembers what you take.', 80, 626);
  g.restore();
}

export function drawPause(g, game) {
  overlay(g, 0.55);
  drawHud(g, game);
  g.save();
  g.textAlign = 'center';
  g.fillStyle = '#f3f1cf';
  g.font = `700 52px ${SERIF}`;
  g.fillText('Resting in the leaves', VIEW.width / 2, 330);
  g.font = `400 17px ${FONT}`;
  g.fillStyle = 'rgba(235,244,226,0.85)';
  g.fillText('Press P or Space to go on', VIEW.width / 2, 372);
  g.restore();
}

export function drawWin(g, game, best) {
  overlay(g, 0.48);
  const { run, eco } = game;
  g.save();
  g.textAlign = 'center';
  g.fillStyle = '#ffe9a8';
  g.font = `700 68px ${SERIF}`;
  g.fillText('THE CANOPY AWAKENS', VIEW.width / 2, 214);
  g.font = `500 18px ${FONT}`;
  g.fillStyle = '#d8eec2';
  g.fillText('The old tree drinks the light again, and every limb is in leaf.', VIEW.width / 2, 254);

  panel(g, VIEW.width / 2 - 300, 292, 600, 196);
  const stats = [
    ['TREE HEALTH', `${Math.round(eco.health)}%`],
    ['SAP CRYSTALS', `${run.crystals} / ${CRYSTALS}`],
    ['TIME', formatTime(run.time)],
    ['CANOPY WORKED', `${run.mined} dug · ${run.placed} placed · ${run.pestsKilled} pests turned back`],
  ];
  stats.forEach(([label, value], i) => {
    g.textAlign = 'left';
    g.font = `600 13px ${FONT}`;
    g.fillStyle = 'rgba(196,224,178,0.8)';
    g.fillText(label, VIEW.width / 2 - 260, 332 + i * 40);
    g.textAlign = 'right';
    g.font = `600 19px ${FONT}`;
    g.fillStyle = '#f7f8e8';
    g.fillText(value, VIEW.width / 2 + 260, 333 + i * 40);
  });

  g.textAlign = 'center';
  g.font = `600 22px ${FONT}`;
  g.fillStyle = '#f7f8e8';
  g.globalAlpha = 0.75 + Math.sin(performance.now() / 400) * 0.25;
  g.fillText('Press SPACE to grow another tree', VIEW.width / 2, 552);
  g.globalAlpha = 1;
  if (best > 0) {
    g.font = `500 13px ${FONT}`;
    g.fillStyle = 'rgba(220,235,214,0.7)';
    g.fillText(`Best bloom ${formatTime(best)}`, VIEW.width / 2, 590);
  }
  g.restore();
}

export function drawLose(g, game) {
  overlay(g, 0.58);
  const { run } = game;
  g.save();
  g.textAlign = 'center';
  g.fillStyle = '#e7c2a5';
  g.font = `700 58px ${SERIF}`;
  g.fillText(run.lost || 'The tree goes quiet', VIEW.width / 2, 280);
  g.font = `400 17px ${FONT}`;
  g.fillStyle = 'rgba(238,240,228,0.85)';
  g.fillText(
    run.lost === 'The sky took you'
      ? 'The mossling is gone into the clouds. Mind the gaps in the limbs.'
      : 'Too much was taken and too little given back. Plant, place, and let the tree mend.',
    VIEW.width / 2, 322,
  );
  panel(g, VIEW.width / 2 - 250, 356, 500, 118);
  g.font = `500 15px ${FONT}`;
  g.fillStyle = '#f2f4e6';
  g.fillText(`Crystals ${run.crystals} / ${CRYSTALS}     Tree health ${Math.round(game.eco.health)}%`, VIEW.width / 2, 396);
  g.fillStyle = 'rgba(206,228,190,0.82)';
  g.font = `400 13px ${FONT}`;
  g.fillText(`${run.mined} blocks dug · ${run.placed} placed · ${formatTime(run.time)} aloft`, VIEW.width / 2, 428);
  g.font = `600 22px ${FONT}`;
  g.fillStyle = '#f7f8e8';
  g.globalAlpha = 0.75 + Math.sin(performance.now() / 400) * 0.25;
  g.fillText('Press SPACE to grow another tree', VIEW.width / 2, 540);
  g.globalAlpha = 1;
  g.restore();
}

/** A caption for the whole-world overview scene. */
export function drawOverviewTitle(g) {
  g.save();
  g.textAlign = 'center';
  g.fillStyle = 'rgba(244,242,214,0.94)';
  g.font = `700 30px ${SERIF}`;
  g.fillText('CANOPY', VIEW.width / 2, 52);
  g.font = `500 12px ${FONT}`;
  g.fillStyle = 'rgba(255,255,255,0.62)';
  g.fillText('the whole tree  ·  one canopy, six crystals, a sky below', VIEW.width / 2, 74);
  g.restore();
}

export { mix };
