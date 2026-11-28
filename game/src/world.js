// The world: everything about one run — distance, score, lives, the farmer's
// gap, the spawn director, collisions and particles. main.js calls step() once
// a frame; step() returns the events that happened (for sounds and feedback).

import { FARMER, GOAL_M, GROUND_Y, LIVES, PX_PER_M, SCORES, TURKEY, VIEW } from './config.js';
import { mulberry32, pick, range } from './random.js';
import { createTurkey, queueDash, queueJump, turkeyHitBox, updateTurkey } from './turkey.js';
import { createFarmer, farmerGain, farmerShove, updateFarmer } from './farmer.js';
import { hitsTurkey, KIND_KNIFE, KIND_OVEN, KIND_PUDDLE, makeObstacle, throwKnife, updateObstacles } from './obstacles.js';
import { KIND_CORN, KIND_PUMPKIN, makePickup, touchesPickup, updatePickups } from './pickups.js';
import { stageAt, speedAt } from './stages.js';

export const EVENT_JUMP = 'jump';
export const EVENT_DASH = 'dash';
export const EVENT_CORN = 'corn';
export const EVENT_PUMPKIN = 'pumpkin';
export const EVENT_HIT = 'hit';
export const EVENT_GRAB = 'grab';
export const EVENT_THROW = 'throw';
export const EVENT_PUDDLE = 'puddle';
export const EVENT_DODGE = 'dodge';
export const EVENT_STAGE = 'stage';
export const EVENT_CAUGHT = 'caught';
export const EVENT_ESCAPED = 'escaped';

export function createWorld(seed) {
  const world = {
    seed,
    rng: mulberry32(seed),
    time: 0,
    distanceM: 0,
    scrollX: 0,
    score: 0,
    corn: 0,
    lives: LIVES,
    turkey: createTurkey(),
    farmer: createFarmer(),
    obstacles: [],
    pickups: [],
    particles: [],
    nextSpawnAt: 500, // scroll px at which the next pattern spawns
    stageIndex: 0,
    stageBanner: null, // { text, timer }
    slowTimer: 0, // mud slow
    over: null, // 'caught' | 'escaped'
    shake: 0,
    flash: 0,
    dustTimer: 0,
    best: loadBest(),
  };
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
}

function loadBest() {
  try {
    const raw = window.localStorage.getItem('turkey-run-best');
    if (!raw) return { score: 0, distance: 0 };
    const parsed = JSON.parse(raw);
    return { score: parsed.score | 0, distance: parsed.distance | 0 };
  } catch (err) {
    return { score: 0, distance: 0 };
  }
}

export function saveBest(world) {
  const best = {
    score: Math.floor(Math.max(world.best.score, world.score)),
    distance: Math.max(world.best.distance, Math.floor(world.distanceM)),
  };
  world.best = best;
  try {
    window.localStorage.setItem('turkey-run-best', JSON.stringify(best));
  } catch (err) {
    /* storage unavailable; the run still counts */
  }
}

function addFeathers(world, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      kind: 'feather',
      x,
      y,
      vx: -60 - world.rng() * 120,
      vy: -80 - world.rng() * 160,
      life: 0.9,
      max: 0.9,
      size: 4 + world.rng() * 5,
      color: world.rng() < 0.5 ? '#8b5a2b' : '#f5f0e1',
    });
  }
}

function addSparkle(world, x, y) {
  for (let i = 0; i < 8; i += 1) {
    world.particles.push({
      kind: 'spark',
      x,
      y,
      vx: (world.rng() - 0.5) * 160,
      vy: (world.rng() - 0.5) * 160,
      life: 0.4,
      max: 0.4,
      size: 2 + world.rng() * 3,
      color: '#ffd94d',
    });
  }
}

function addDust(world, x, y) {
  world.particles.push({
    kind: 'dust',
    x,
    y,
    vx: -40 - world.rng() * 40,
    vy: -20 - world.rng() * 30,
    life: 0.5,
    max: 0.5,
    size: 5 + world.rng() * 6,
    color: 'rgba(210,180,140,0.6)',
  });
}

/** Spawn one pattern just off the right edge. */
function spawnPattern(world) {
  const { stage } = stageAt(world.distanceM);
  const x = VIEW.width + 80;
  const roll = world.rng();
  if (roll < 0.22) {
    // A line of corn to chase (sometimes arcing over a fence).
    const n = 3 + Math.floor(world.rng() * 3);
    const arc = world.rng() < 0.5;
    for (let i = 0; i < n; i += 1) {
      const px = x + i * 64;
      const py = arc ? GROUND_Y - 90 - Math.sin((i / (n - 1)) * Math.PI) * 70 : GROUND_Y - 60;
      world.pickups.push(makePickup(KIND_CORN, px, py));
    }
    return;
  }
  if (roll < 0.28) {
    // A rare pumpkin, high up: a full jump for a life back.
    world.pickups.push(makePickup(KIND_PUMPKIN, x + 40, GROUND_Y - 190));
    return;
  }
  // A hazard (sometimes two spaced out in the later stages).
  const kind = pick(world.rng, stage.hazards);
  world.obstacles.push(makeObstacle(kind, x, world.rng));
  if (world.distanceM > 600 && world.rng() < 0.2) {
    const kind2 = pick(world.rng, stage.hazards);
    if (kind2 !== KIND_OVEN) world.obstacles.push(makeObstacle(kind2, x + 280, world.rng));
  }
  // A corn cob just past the hazard, as a reward for clearing it.
  if (world.rng() < 0.6) world.pickups.push(makePickup(KIND_CORN, x + 170, GROUND_Y - 90));
}

function hurtTurkey(world, events, kind) {
  if (world.turkey.invulnerable > 0 || world.over) return;
  world.lives -= 1;
  world.turkey.invulnerable = 1.5;
  world.shake = 0.35;
  world.flash = 0.3;
  addFeathers(world, world.turkey.x, world.turkey.y - 40, 12);
  if (kind === 'grab') {
    events.push(EVENT_GRAB);
  } else {
    farmerGain(world.farmer, 80);
    events.push(EVENT_HIT);
  }
  if (world.lives <= 0) {
    world.over = 'caught';
    saveBest(world);
    events.push(EVENT_CAUGHT);
  }
}

/**
 * Advance the world one fixed step. `input` is the polled input object.
 * Returns the events that happened this step (for sounds and feedback).
 */
export function stepWorld(world, input, dt) {
  const events = [];
  if (world.over) {
    // The end screen still drifts the background a little.
    world.time += dt;
    return events;
  }
  world.time += dt;
  const { stage, index } = stageAt(world.distanceM);
  if (index !== world.stageIndex) {
    world.stageIndex = index;
    world.stageBanner = { text: stage.name, timer: 2.4 };
    events.push(EVENT_STAGE);
  }
  if (world.stageBanner) {
    world.stageBanner.timer -= dt;
    if (world.stageBanner.timer <= 0) world.stageBanner = null;
  }

  // Speed, mud and dash.
  let speed = speedAt(world.distanceM);
  if (world.slowTimer > 0) {
    world.slowTimer -= dt;
    speed *= 0.55;
  }
  if (input.takeDash() && queueDash(world.turkey)) {
    farmerShove(world.farmer, 40);
    events.push(EVENT_DASH);
  }
  if (input.takeJump()) queueJump(world.turkey);
  const jumped = updateTurkey(world.turkey, input, speed, dt);
  if (jumped) events.push(EVENT_JUMP);
  const scroll = speed + (world.turkey.dashTime > 0 ? TURKEY.dashBoost : 0);
  world.scrollX += scroll * dt;
  world.distanceM = world.scrollX / PX_PER_M;
  world.score += SCORES.metre * scroll * dt;

  // The farmer: throws knives, grabs when he closes in.
  const farmerEvent = updateFarmer(world.farmer, world.turkey, stage.knifeEvery, dt, world.rng);
  if (farmerEvent === 'throw') {
    const targetX = world.turkey.x + 40 + world.rng() * 60;
    world.obstacles.push(throwKnife(world.turkey.x - world.farmer.gap, targetX, world.rng));
    events.push(EVENT_THROW);
  } else if (farmerEvent === 'grab') {
    hurtTurkey(world, events, 'grab');
  }

  // Spawn patterns as the world scrolls.
  if (world.scrollX >= world.nextSpawnAt) {
    spawnPattern(world);
    const gap = range(world.rng, stage.spawnGap[0], stage.spawnGap[1]);
    world.nextSpawnAt = world.scrollX + gap;
  }

  // Move the world.
  updateObstacles(world.obstacles, scroll, dt);
  updatePickups(world.pickups, scroll, dt);

  // Collisions.
  const box = turkeyHitBox(world.turkey);
  for (const o of world.obstacles) {
    if (hitsTurkey(o, box)) {
      if (o.kind === KIND_PUDDLE) {
        world.slowTimer = 0.8;
        farmerGain(world.farmer, 25);
        events.push(EVENT_PUDDLE);
        o.x = -9999; // spent
      } else if (world.turkey.invulnerable <= 0) {
        hurtTurkey(world, events, 'hit');
      }
    }
    // Dodge bonus: cleared cleanly without a hit.
    if (!o.passed && o.x + o.width < world.turkey.x - 30 && o.kind !== KIND_PUDDLE) {
      o.passed = true;
      if (world.turkey.invulnerable <= 0) {
        world.score += SCORES.dodgeKnife;
        events.push(EVENT_DODGE);
      }
    }
  }
  for (const p of world.pickups) {
    if (!p.taken && touchesPickup(p, box)) {
      p.taken = true;
      world.corn += 1;
      if (p.kind === KIND_CORN) {
        world.score += SCORES.corn;
        farmerShove(world.farmer, 8);
        addSparkle(world, p.x, p.y);
        events.push(EVENT_CORN);
      } else {
        world.score += SCORES.pumpkin;
        world.lives = Math.min(LIVES, world.lives + 1);
        addSparkle(world, p.x, p.y);
        events.push(EVENT_PUMPKIN);
      }
    }
  }

  // Particles and running dust.
  world.dustTimer -= dt;
  if (world.turkey.grounded && world.dustTimer <= 0) {
    addDust(world, world.turkey.x - 24, GROUND_Y - 2);
    world.dustTimer = 0.16;
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'feather') p.vy += 500 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  world.shake = Math.max(0, world.shake - dt);
  world.flash = Math.max(0, world.flash - dt);

  // Escape: the woods at the end of the run.
  if (world.distanceM >= GOAL_M) {
    world.over = 'escaped';
    saveBest(world);
    events.push(EVENT_ESCAPED);
  }
  return events;
}
