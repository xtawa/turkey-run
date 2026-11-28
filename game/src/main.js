// Turkey Run: boot, the fixed-step game loop, the title/play/over screens, and
// the ?shot= scenes for screenshots. Keyboard and mouse both play: Space or a
// click jumps, Shift dashes, Enter starts and restarts.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { drawOver, drawPlay, drawTitle, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;
const shotName = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let staged = null;

/** Fit the 1280x720 game into the window, letterboxed, and return the transform. */
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;
  const scale = Math.min(vw / VIEW.width, vh / VIEW.height) * dpr;
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  return { scale, ox, oy };
}

let view = fitCanvas();
window.addEventListener('resize', () => {
  view = fitCanvas();
});

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

/** Play the sound for a world event. */
function playEvent(event) {
  if (event === 'jump') audio.gobble();
  else if (event === 'corn') audio.corn();
  else if (event === 'pumpkin') audio.pumpkin();
  else if (event === 'hit') audio.hit();
  else if (event === 'grab') audio.shout();
  else if (event === 'throw') audio.whistle();
  else if (event === 'caught') audio.caught();
  else if (event === 'escaped') audio.escaped();
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  // Screen shake while the turkey is reeling.
  if (world.shake > 0) {
    const mag = world.shake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (screen === SCREEN_PLAY) drawPlay(ctx, world);
  else drawOver(ctx, world);
}

function startRun() {
  audio.unlock();
  resetWorld(world, (Math.random() * 1e9) | 0);
  screen = SCREEN_PLAY;
  announce('Running! Jump the fences and the oven, grab the corn, outrun the farmer.');
}

// A ?shot= scene: stage it once and hold the frame (no loop, no input).
if (shotName) {
  staged = stageShot(shotName, world);
  screen = staged.screen;
  render();
} else {
  let last = performance.now();
  let acc = 0;
  announce('Turkey Run. Press Enter or click to run from the farmer.');

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;

    if (input.wasPressed('KeyM')) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }

    if (screen === SCREEN_TITLE) {
      world.time += dt;
      world.scrollX += 60 * dt;
      if (input.takeStart()) startRun();
    } else if (screen === SCREEN_PLAY) {
      while (acc >= STEP) {
        const events = stepWorld(world, input, STEP);
        for (const event of events) playEvent(event);
        acc -= STEP;
        if (world.over) {
          screen = SCREEN_OVER;
          announce(
            world.over === 'escaped'
              ? `Escaped! Score ${Math.floor(world.score)}, ${Math.floor(world.distanceM)} metres. Press Enter to run again.`
              : `Caught! Score ${Math.floor(world.score)}, ${Math.floor(world.distanceM)} metres. Press Enter to run again.`,
          );
          break;
        }
      }
    } else if (screen === SCREEN_OVER) {
      world.time += dt;
      if (input.takeStart()) startRun();
    }

    input.endFrame();
    render();
  }
  requestAnimationFrame(frame);
}
