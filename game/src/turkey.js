// The turkey: the player. Runs, jumps with coyote time and a jump buffer,
// dashes, shuffles left and right, and squashes and stretches as it lands.

import { GROUND_Y, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: GROUND_Y, // feet
    vy: 0,
    grounded: true,
    coyote: 0,
    buffer: 0,
    dashTime: 0,
    dashCooldown: 0,
    facing: 1,
    runPhase: 0, // leg cycle
    squash: 0, // 0..1, set on landing, decays
    invulnerable: 0, // seconds of flashing after a hit
    moving: 0, // -1, 0, 1 sideways shuffle this frame
  };
}

/** Ask the turkey to jump (buffered, so a slightly early press still works). */
export function queueJump(turkey) {
  turkey.buffer = TURKEY.jumpBuffer;
}

/** Ask the turkey to dash (a burst of speed that also shoves the farmer back). */
export function queueDash(turkey) {
  if (turkey.dashCooldown > 0) return false;
  turkey.dashTime = TURKEY.dashTime;
  turkey.dashCooldown = TURKEY.dashCooldown;
  return true;
}

export function updateTurkey(turkey, input, speed, dt) {
  // Sideways shuffle: A/Left and D/Right, clamped to the lane.
  turkey.moving = 0;
  if (input.left) turkey.moving -= 1;
  if (input.right) turkey.moving += 1;
  turkey.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, turkey.x + turkey.moving * TURKEY.moveSpeed * dt));
  if (turkey.moving !== 0) turkey.facing = turkey.moving;

  // Jump: buffered, with coyote time, and a shorter hop if released early.
  turkey.buffer = Math.max(0, turkey.buffer - dt);
  turkey.coyote = turkey.grounded ? TURKEY.coyote : Math.max(0, turkey.coyote - dt);
  if (turkey.buffer > 0 && turkey.coyote > 0) {
    turkey.vy = TURKEY.jumpVelocity;
    turkey.grounded = false;
    turkey.coyote = 0;
    turkey.buffer = 0;
    turkey.squash = -0.25; // stretch on take-off
    return true; // jumped this frame
  }
  if (!input.jumpHeld && turkey.vy < -300) turkey.vy *= 1 - 6 * dt; // cut the jump short

  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= GROUND_Y) {
    if (!turkey.grounded && turkey.vy > 500) turkey.squash = 0.35; // squash on landing
    turkey.y = GROUND_Y;
    turkey.vy = 0;
    turkey.grounded = true;
  } else {
    turkey.grounded = false;
  }

  // Dash timers and the run cycle.
  turkey.dashTime = Math.max(0, turkey.dashTime - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  turkey.squash += (0 - turkey.squash) * Math.min(1, 10 * dt);
  if (turkey.grounded) turkey.runPhase += (speed / 60) * dt;
  return false;
}

/** The turkey's hit box (a little smaller than the drawing, for fair hits). */
export function turkeyHitBox(turkey) {
  return {
    x: turkey.x - 22,
    y: turkey.y - TURKEY.height + 8,
    width: 44,
    height: TURKEY.height - 8,
  };
}

/** Draw the turkey: body, wing, fanned tail, head, beak, wattle, legs. */
export function drawTurkey(ctx, turkey, time) {
  const w = TURKEY.width;
  const h = TURKEY.height;
  const cx = turkey.x;
  const feet = turkey.y;
  const squashX = 1 + turkey.squash * 0.6;
  const squashY = 1 - turkey.squash * 0.6;
  const bob = turkey.grounded ? Math.sin(turkey.runPhase * 2) * 2 : 0;
  const blink = turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;

  ctx.save();
  ctx.translate(cx, feet + bob);
  ctx.scale(squashX, squashY);
  if (blink) ctx.globalAlpha = 0.35;

  // Fanned tail (behind the body).
  ctx.fillStyle = '#a0522d';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.38);
    ctx.beginPath();
    ctx.ellipse(-26, -h + 12, 7, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#e8a33d';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.38);
    ctx.beginPath();
    ctx.ellipse(-26, -h + 16, 3.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs (alternating while running).
  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase * 2) * 7 : 5;
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -h / 2 - 4, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9713a';
  ctx.beginPath();
  ctx.ellipse(4, -h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  const wingFlap = turkey.grounded ? Math.sin(turkey.runPhase * 2) * 3 : -8;
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(-2, -h / 2 - 2 + wingFlap, 16, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(18, -h - 2, 9, 16, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c65d3b';
  ctx.beginPath();
  ctx.arc(24, -h - 16, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak and wattle.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(33, -h - 18);
  ctx.lineTo(44, -h - 14);
  ctx.lineTo(33, -h - 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(30, -h - 8, 3.5, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(27, -h - 19, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(28, -h - 19, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
