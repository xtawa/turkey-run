// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.

import { GROUND_Y, PX_PER_M, VIEW } from './config.js';
import { resetWorld, stepWorld } from './world.js';
import { turkeyHitBox } from './turkey.js';
import { KIND_KNIFE, KIND_PUDDLE } from './obstacles.js';
import { speedAt } from './stages.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 2;
const PLAY_SECONDS = 24;
const CAUGHT_LIMIT_SECONDS = 150;
const ESCAPED_START_M = 1470;

/**
 * How soon before an obstacle arrives the pilot jumps (seconds): the play and
 * escaped scenes jump in time to clear it; the caught scene reacts too late,
 * so it is caught out once the hazards speed up, as a hurried player is.
 */
const JUMP_WINDOW_PLAY = 0.32;
const JUMP_WINDOW_CAUGHT = 0.10;

/**
 * Decide this step's input: jump when a hazard is about to arrive (timed so
 * the turkey is at the top of its arc as it passes), shuffle away from a
 * knife's landing spot instead of jumping into the blade, dash when the
 * farmer is on the turkey's tail, and chase the nearest corn when it is safe.
 */
function autopilot(world, jumpWindow) {
  const turkey = world.turkey;
  const speed = speedAt(world.distanceM);
  let jump = false;
  let dash = false;
  let left = false;
  let right = false;

  // The nearest solid hazard ahead of the turkey, and when it arrives.
  let threat = null;
  let threatTime = Infinity;
  for (const o of world.obstacles) {
    if (o.kind === KIND_PUDDLE) continue;
    const dist = o.x - (turkey.x + 20);
    if (dist < -10) continue;
    const t = dist / speed;
    if (t < threatTime) {
      threatTime = t;
      threat = o;
    }
  }
  // A knife about to land on the turkey.
  let knife = null;
  for (const o of world.obstacles) {
    if (o.kind !== KIND_KNIFE || o.landed) continue;
    if (Math.abs(o.targetX - turkey.x) < 70 && o.elapsed > o.flight - 0.4) knife = o;
  }
  if (turkey.grounded && threat && threatTime < jumpWindow) jump = true;

  // Step aside from a knife's landing marker; never jump into the blade.
  if (knife) {
    if (knife.targetX >= turkey.x) left = true;
    else right = true;
  }

  // Dash when the farmer is close and the dash is ready.
  if (world.farmer.gap < 80 && turkey.dashCooldown <= 0) dash = true;

  // Shuffle toward the nearest corn when nothing threatens.
  if (!threat && !knife) {
    let corn = null;
    for (const p of world.pickups) {
      if (!corn || p.x < corn.x) corn = p;
    }
    if (corn) {
      if (corn.x > turkey.x + 24) right = true;
      else if (corn.x < turkey.x - 24) left = true;
    }
  }

  return {
    left,
    right,
    // Hold the jump while the turkey is still rising, so a jump the pilot
    // triggers is a full jump (a one-frame press would otherwise cut it short).
    get jumpHeld() {
      return turkey.vy < -100;
    },
    takeJump() {
      const asked = jump;
      jump = false;
      return asked;
    },
    takeDash() {
      const asked = dash;
      dash = false;
      return asked;
    },
    takeStart() {
      return false;
    },
    wasPressed() {
      return false;
    },
    endFrame() {},
  };
}

/**
 * Set `world` to the named scene and return the screen to draw. The world is
 * left frozen at the staged moment (its time is fixed, so the frame is stable).
 */
export function stageShot(name, world) {
  resetWorld(world, 1);
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.over) break;
      stepWorld(world, autopilot(world, JUMP_WINDOW_PLAY), STEP);
    }
    world.time = 3.0; // freeze the blink and clouds on a readable frame
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.score) };
  }
  if (name === 'caught') {
    for (let i = 0; i < CAUGHT_LIMIT_SECONDS / STEP; i += 1) {
      if (world.over) break;
      stepWorld(world, autopilot(world, JUMP_WINDOW_CAUGHT), STEP);
    }
    if (!world.over) {
      // A too-good pilot: take the bird's last life so the end screen shows.
      world.lives = 0;
      world.over = 'caught';
    }
    world.time = 3.0;
    return { screen: SCREEN_OVER, best: Math.floor(world.score) };
  }
  if (name === 'escaped') {
    // Fast-forward to the last stretch, then let the pilot run it home. Seed
    // the score and corn as a full run to this distance would have earned, so
    // the end screen reads consistently with the distance.
    world.scrollX = ESCAPED_START_M * PX_PER_M;
    world.distanceM = ESCAPED_START_M;
    world.score = ESCAPED_START_M * 24 + 30 * 50;
    world.corn = 30;
    world.nextSpawnAt = world.scrollX + 420;
    world.stageIndex = 2;
    for (let i = 0; i < 30 / STEP; i += 1) {
      if (world.over) break;
      stepWorld(world, autopilot(world, JUMP_WINDOW_PLAY), STEP);
    }
    if (!world.over) {
      world.over = 'escaped';
      world.distanceM = 1500;
    }
    world.time = 3.0;
    return { screen: SCREEN_OVER, best: Math.floor(world.score) };
  }
  // Title (and anything else): a couple of seconds of ambient motion.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    world.time += STEP;
    world.scrollX += 60 * STEP;
  }
  world.time = 0.2; // blink the "press enter" prompt on
  return { screen: SCREEN_TITLE, best: 0 };
}
