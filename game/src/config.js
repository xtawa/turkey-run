// Tuning and stage definitions for Turkey Run: one place for every number the
// game balances on, so the difficulty curve is easy to read and retune.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600; // y of the ground line (feet stand here)
export const GOAL_M = 1500; // distance in metres that wins the run
export const PX_PER_M = 24; // pixels of scroll per metre

export const TURKEY = {
  x: 330, // home screen position (the bird may shuffle left/right of it)
  minX: 220,
  maxX: 460,
  width: 64,
  height: 58,
  runSpeed: 380, // px/s at the start of a run
  topSpeed: 640, // px/s by the kitchen
  moveSpeed: 430, // px/s sideways shuffle
  jumpVelocity: -1000,
  gravity: 2600,
  coyote: 0.1, // seconds of grace after leaving the ground
  jumpBuffer: 0.12, // seconds a pressed jump is remembered
  dashBoost: 260, // extra px/s while dashing
  dashTime: 0.35,
  dashCooldown: 1.2,
};

export const FARMER = {
  gapStart: 170, // px behind the turkey at the start
  gapMax: 200,
  gapRecover: 12, // px/s the gap grows back while running clean
  hitPenalty: 80, // px the farmer gains when the turkey is hit
  grabReset: 200, // gap after the farmer grabs at the turkey
  throwMin: 3.5, // seconds between thrown knives, stage scaled
  throwMax: 6.0,
};

export const LIVES = 3;

// Stages by distance. Each stage names its look, its hazards and how hard it is.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    to: 500,
    sky: ['#ffd98a', '#ffb36b'],
    ground: '#c98a4b',
    grass: '#7fae4c',
    accent: '#e8a33d',
    hazards: ['fence', 'hay', 'puddle'],
    spawnGap: [420, 700],
    knifeEvery: [5.5, 8.0],
    speed: [380, 460],
  },
  {
    name: 'THE BARN',
    from: 500,
    to: 1000,
    sky: ['#f7b267', '#e07a5f'],
    ground: '#8a5a33',
    grass: '#a9803e',
    accent: '#c0392b',
    hazards: ['fence', 'hay', 'crate', 'puddle'],
    spawnGap: [420, 680],
    knifeEvery: [5.0, 7.0],
    speed: [460, 560],
  },
  {
    name: 'THE KITCHEN',
    from: 1000,
    to: 1500,
    sky: ['#f2a65a', '#d95f43'],
    ground: '#6e4a2f',
    grass: '#b5763a',
    accent: '#e74c3c',
    hazards: ['oven', 'fence', 'roller', 'puddle'],
    spawnGap: [400, 640],
    knifeEvery: [4.0, 6.0],
    speed: [560, 640],
  },
];

export const SCORES = { corn: 50, pumpkin: 150, metre: 1, dodgeKnife: 25 };
