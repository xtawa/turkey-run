// Stages: the run's three acts — farmyard, barn, kitchen — each with its own
// palette, background layers and difficulty. The world scrolls through them as
// the distance grows, and the woods at the end mean escape.

import { STAGES, VIEW, GROUND_Y } from './config.js';

/** Which stage the given distance (metres) is in. */
export function stageAt(distanceM) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distanceM >= STAGES[i].from) return { stage: STAGES[i], index: i };
  }
  return { stage: STAGES[0], index: 0 };
}

/** The scroll speed (px/s) at this distance, ramping inside the stage. */
export function speedAt(distanceM) {
  const { stage } = stageAt(distanceM);
  const span = stage.to - stage.from;
  const t = Math.min(1, Math.max(0, (distanceM - stage.from) / span));
  return stage.speed[0] + (stage.speed[1] - stage.speed[0]) * t;
}

/** Draw the sky, sun, clouds, distant hills and the ground for a stage. */
export function drawBackground(ctx, stage, scrollX, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun.
  ctx.fillStyle = 'rgba(255,240,180,0.95)';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,180,0.35)';
  ctx.beginPath();
  ctx.arc(1120, 90, 58, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - scrollX * 0.12 + time * 6) % (VIEW.width + 360)) - 180;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills / rooftops.
  ctx.fillStyle = stage.grass;
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 6; i += 1) {
    const hx = ((i * 260 - scrollX * 0.3) % (VIEW.width + 520)) - 260;
    ctx.beginPath();
    ctx.ellipse(hx, GROUND_Y - 40, 180, 90, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  // Grass tufts / floorboards scrolling past.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let x = -((scrollX % 90) + 90); x < VIEW.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 12);
    ctx.lineTo(x + 8, GROUND_Y + 2);
    ctx.moveTo(x + 16, GROUND_Y + 12);
    ctx.lineTo(x + 22, GROUND_Y + 4);
    ctx.stroke();
  }
}

/** Draw the goal: the woods the turkey is running toward (shown at the win). */
export function drawWoods(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#7fb069');
  grad.addColorStop(1, '#4a7c59');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Pine trees.
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + i * 140 + (i % 2) * 40;
    const h = 220 + (i % 3) * 60;
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - h);
    ctx.lineTo(x - 55, GROUND_Y - 60);
    ctx.lineTo(x + 55, GROUND_Y - 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(x - 8, GROUND_Y - 70, 16, 70);
  }
  ctx.fillStyle = '#6a994e';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  // Falling leaves.
  ctx.fillStyle = 'rgba(232,163,61,0.8)';
  for (let i = 0; i < 12; i += 1) {
    const lx = (i * 113 + time * 22) % VIEW.width;
    const ly = (i * 67 + time * 34) % 420 + 40;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
