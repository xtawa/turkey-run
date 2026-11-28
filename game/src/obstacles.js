// Hazards: fences, hay bales, crates, the oven, rolling pins, mud puddles and
// the farmer's thrown knives. Each one knows how to spawn, move, draw and test
// a hit against the turkey.

import { GROUND_Y, VIEW } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_CRATE = 'crate';
export const KIND_OVEN = 'oven';
export const KIND_ROLLER = 'roller';
export const KIND_PUDDLE = 'puddle';
export const KIND_KNIFE = 'knife';

// Width/height and the points a clean jump over one is worth (dodge bonus).
const SHAPES = {
  fence: { width: 46, height: 70 },
  hay: { width: 92, height: 64 },
  crate: { width: 78, height: 78 },
  oven: { width: 72, height: 118 },
  roller: { width: 60, height: 34 },
  puddle: { width: 130, height: 14 },
  knife: { width: 26, height: 12 },
};

export function makeObstacle(kind, x, rng) {
  const shape = SHAPES[kind];
  const obstacle = {
    kind,
    x,
    y: GROUND_Y - shape.height,
    width: shape.width,
    height: shape.height,
    passed: false, // scored a dodge yet?
    seed: rng(),
  };
  if (kind === KIND_KNIFE) {
    // A thrown knife arcs from the farmer to a landing spot on the ground.
    obstacle.vx = 0;
    obstacle.vy = 0;
    obstacle.landed = false;
    obstacle.stuckTimer = 0;
  }
  return obstacle;
}

/** The farmer hurls a knife at a ground spot, arcing through the air. */
export function throwKnife(fromX, targetX, rng) {
  const knife = makeObstacle(KIND_KNIFE, fromX, rng);
  const flightTime = 0.75;
  const startY = GROUND_Y - 80; // the farmer's raised hand
  const landY = GROUND_Y - 26;
  // Projectile arc: pick vx so it arrives in flightTime, vy so it lands at landY.
  knife.vx = (targetX - fromX) / flightTime;
  knife.vy = (landY - startY - 0.5 * 1400 * flightTime * flightTime) / flightTime;
  knife.y = startY;
  knife.flight = flightTime;
  knife.elapsed = 0;
  knife.targetX = targetX;
  return knife;
}

/** Move obstacles left with the world; knives fly their arc, then stick. */
export function updateObstacles(list, scroll, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const o = list[i];
    if (o.kind === KIND_KNIFE && !o.landed) {
      o.elapsed += dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vy += 1400 * dt;
      if (o.y >= GROUND_Y - 26) {
        o.y = GROUND_Y - 26;
        o.landed = true;
        o.stuckTimer = 1.6;
      }
    } else if (o.kind === KIND_KNIFE) {
      o.x -= scroll * dt;
      o.stuckTimer -= dt;
      if (o.stuckTimer <= 0) list.splice(i, 1);
    } else {
      o.x -= scroll * dt;
    }
    if (o.x + o.width < -80) list.splice(i, 1);
  }
}

/** AABB test with a little forgiveness (the turkey's box is already inset). */
export function hitsTurkey(o, box) {
  if (o.kind === KIND_KNIFE && !o.landed) {
    // A flying knife only counts in the air near the bird's body.
    return o.x + 26 > box.x && o.x < box.x + box.width && o.y + 8 > box.y && o.y < box.y + box.height;
  }
  if (o.kind === KIND_PUDDLE) {
    return o.x < box.x + box.width && o.x + o.width > box.x && box.y + box.height > GROUND_Y - 6;
  }
  return o.x < box.x + box.width - 4 && o.x + o.width > box.x + 4 && o.y < box.y + box.height && o.y + o.height > box.y + 6;
}

function drawFence(ctx, o) {
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(o.x, o.y + 8, 6, o.height - 8);
  ctx.fillRect(o.x + o.width - 6, o.y + 8, 6, o.height - 8);
  ctx.fillStyle = '#a9713a';
  ctx.fillRect(o.x - 4, o.y + 16, o.width + 8, 9);
  ctx.fillRect(o.x - 4, o.y + 40, o.width + 8, 9);
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.moveTo(o.x + 3, o.y + 8);
  ctx.lineTo(o.x + 3, o.y - 2);
  ctx.lineTo(o.x + 9, o.y - 2);
  ctx.lineTo(o.x + 9, o.y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawHay(ctx, o, time) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b5822a';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 10, (o.height / 2 - 8) * (1 - Math.abs(i) * 0.3), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A few stray stalks.
  ctx.strokeStyle = '#e8c33d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x + 12, o.y + 4);
  ctx.lineTo(o.x + 8, o.y - 8);
  ctx.moveTo(o.x + o.width - 14, o.y + 6);
  ctx.lineTo(o.x + o.width - 10, o.y - 6);
  ctx.stroke();
}

function drawCrate(ctx, o) {
  ctx.fillStyle = '#b5822a';
  ctx.fillRect(o.x, o.y, o.width, o.height);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  ctx.strokeRect(o.x + 2, o.y + 2, o.width - 4, o.height - 4);
  ctx.beginPath();
  ctx.moveTo(o.x, o.y);
  ctx.lineTo(o.x + o.width, o.y + o.height);
  ctx.moveTo(o.x + o.width, o.y);
  ctx.lineTo(o.x, o.y + o.height);
  ctx.stroke();
  ctx.fillStyle = '#e8a33d';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CORN', o.x + o.width / 2, o.y + o.height / 2 + 5);
}

function drawOven(ctx, o, time) {
  // The kitchen's signature hazard: a hot oven, glowing, with a "HOT!" sign.
  const glow = 0.5 + Math.sin(time * 6) * 0.25;
  ctx.fillStyle = `rgba(255,120,40,${0.25 * glow})`;
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width, o.height * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a4a52';
  ctx.fillRect(o.x, o.y, o.width, o.height);
  ctx.fillStyle = '#2e2e34';
  ctx.fillRect(o.x, o.y, o.width, 16);
  // Door window, glowing orange.
  ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * glow)},30,0.95)`;
  ctx.fillRect(o.x + 10, o.y + 30, o.width - 20, 34);
  ctx.fillStyle = '#2e2e34';
  ctx.fillRect(o.x + 10, o.y + 30, o.width - 20, 4);
  ctx.fillRect(o.x + 10, o.y + 60, o.width - 20, 4);
  // Knobs and handle.
  ctx.fillStyle = '#dfe6ee';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(o.x + 16 + i * 20, o.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e74c3c';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', o.x + o.width / 2, o.y + o.height - 12);
}

function drawRoller(ctx, o) {
  ctx.fillStyle = '#d9b48a';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(o.x - 8, o.y + o.height / 2 - 3, 10, 6);
  ctx.fillRect(o.x + o.width - 2, o.y + o.height / 2 - 3, 10, 6);
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DOUGH', o.x + o.width / 2, o.y + o.height / 2 + 4);
}

function drawPuddle(ctx, o, time) {
  ctx.fillStyle = 'rgba(122,74,33,0.75)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, GROUND_Y - 4, o.width / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2 - 14, GROUND_Y - 6, 18, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawKnife(ctx, o, time) {
  ctx.save();
  ctx.translate(o.x + 13, o.y + 12);
  ctx.rotate(o.landed ? -0.5 : Math.atan2(o.vy, o.vx) * 0.6);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(16, -1);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(-22, -4, 9, 8);
  ctx.restore();
  // Landing marker while it flies: a pulsing red ring on the ground.
  if (!o.landed) {
    const pulse = 0.5 + Math.sin(time * 12) * 0.3;
    ctx.strokeStyle = `rgba(231,76,60,${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.targetX, GROUND_Y - 4, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(231,76,60,${pulse})`;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', o.targetX, GROUND_Y - 22);
  }
}

export function drawObstacle(ctx, o, time) {
  if (o.kind === KIND_FENCE) drawFence(ctx, o);
  else if (o.kind === KIND_HAY) drawHay(ctx, o, time);
  else if (o.kind === KIND_CRATE) drawCrate(ctx, o);
  else if (o.kind === KIND_OVEN) drawOven(ctx, o, time);
  else if (o.kind === KIND_ROLLER) drawRoller(ctx, o);
  else if (o.kind === KIND_PUDDLE) drawPuddle(ctx, o, time);
  else if (o.kind === KIND_KNIFE) drawKnife(ctx, o, time);
}
