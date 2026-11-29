// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps and the
// renderer paints what is there. Title, play, paused, victory and loss screens.
//
// ?seed=N fixes the tree. ?shot=title|epic|world|victory (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import {
  createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON,
} from './game.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(createRandom(seed), audio);
const renderer = createRenderer(canvas);
window.__canopy = { game, renderer };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(seconds) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(seconds)));
  } catch {
    // Storage may be off: the best bloom then lasts this visit only.
  }
}

function runShot(name) {
  const best = 0;
  const options = stageShot(name, game);
  const mouse = { x: VIEW.width / 2 + 40, y: VIEW.height / 2 + 30 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best, { ...options, muted: true });
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasPlaying = false;

  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  function saveWin() {
    if (game.run.mode === MODE_WON && (best === 0 || game.run.time < best)) {
      best = Math.floor(game.run.time);
      saveBest(best);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    if (actions & ACTION_MUTE) audio.toggle();
    if (actions & ACTION_CONFIRM && (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST)) {
      game.reset();
      run.mode = MODE_PLAY;
      input.takePlace();
      wasPlaying = false;
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) {
      run.mode = MODE_PAUSED;
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) {
      run.mode = MODE_PLAY;
    }
    while (accumulator >= STEP) {
      const controls = {
        move: input.move(),
        jump: input.jump(),
        slot: input.takeSlot(),
        digHeld: input.mouse.digHeld && run.mode === MODE_PLAY,
        placePressed: run.mode === MODE_PLAY ? input.takePlace() : input.takePlace(),
        mouse: input.mouse,
      };
      game.step(STEP, controls);
      accumulator -= STEP;
    }
    if (run.mode === MODE_PLAY) wasPlaying = true;
    if (wasPlaying && run.mode === MODE_WON) {
      saveWin();
      wasPlaying = false;
    }
    if (run.mode === MODE_LOST) wasPlaying = false;
    renderer.draw(game, input.mouse, best, { muted: audio.muted });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
