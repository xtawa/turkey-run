// The farmer: he chases the turkey from behind, throws carving knives, and
// grabs at the bird whenever he gets close enough. His distance behind the
// turkey is the run's real pressure gauge.

import { FARMER, GROUND_Y } from './config.js';

const TAUNTS = [
  'Get back here!',
  'Thanksgiving is coming!',
  'That bird is MINE!',
  'No turkey escapes me!',
  'Come back, dinner!',
];

export function createFarmer() {
  return {
    gap: FARMER.gapStart, // px behind the turkey
    runPhase: 0,
    throwTimer: 4.5, // seconds until the next knife
    taunt: 'Get back here!',
    tauntTimer: 0,
    lunging: 0, // seconds of lunge animation after a grab
    armSwing: 0,
  };
}

/**
 * Step the farmer. Returns 'throw' when he hurls a knife, 'grab' when he
 * closes the gap and swipes at the turkey. `clean` is whether the turkey ran
 * without a hit this frame (the gap grows back a little then).
 */
export function updateFarmer(farmer, turkey, throwEvery, dt, rng) {
  farmer.runPhase += dt * 11;
  farmer.lunging = Math.max(0, farmer.lunging - dt);
  farmer.tauntTimer -= dt;
  if (farmer.tauntTimer <= 0) {
    farmer.taunt = TAUNTS[Math.floor(rng() * TAUNTS.length)];
    farmer.tauntTimer = 4 + rng() * 3;
  }
  // The gap grows back while the turkey runs clean.
  farmer.gap = Math.min(FARMER.gapMax, farmer.gap + FARMER.gapRecover * dt);
  // Throw a knife on a timer.
  farmer.throwTimer -= dt;
  if (farmer.throwTimer <= 0) {
    farmer.throwTimer = throwEvery[0] + rng() * (throwEvery[1] - throwEvery[0]);
    return 'throw';
  }
  // Close enough to swipe: the grab costs the turkey a life (handled by world).
  if (farmer.gap <= 0) {
    farmer.gap = FARMER.grabReset;
    farmer.lunging = 0.6;
    return 'grab';
  }
  return null;
}

/** The farmer loses ground when the turkey dashes, and gains it on a hit. */
export function farmerShove(farmer, px) {
  farmer.gap = Math.min(FARMER.gapMax, farmer.gap + px);
}
export function farmerGain(farmer, px) {
  farmer.gap = Math.max(0, farmer.gap - px);
}

/** Draw the farmer behind the turkey, running with a carving knife in hand. */
export function drawFarmer(ctx, farmer, turkey, time) {
  const x = turkey.x - farmer.gap;
  const feet = GROUND_Y;
  const swing = Math.sin(farmer.runPhase) * 8;
  const lunge = farmer.lunging > 0 ? (0.6 - farmer.lunging) * 40 : 0;

  ctx.save();
  ctx.translate(x + lunge, feet);

  // Legs (overalls, running).
  ctx.strokeStyle = '#3b5a8a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-4 + swing, 0);
  ctx.moveTo(4, -34);
  ctx.lineTo(4 - swing, 0);
  ctx.stroke();

  // Body: checked shirt and overalls.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-14, -72, 28, 40);
  ctx.fillStyle = '#f5f0e1';
  ctx.fillRect(-14, -64, 28, 5);
  ctx.fillRect(-14, -52, 28, 5);
  ctx.fillStyle = '#3b5a8a';
  ctx.fillRect(-12, -52, 24, 20);

  // Head with straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -84, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c33d';
  ctx.beginPath();
  ctx.ellipse(0, -92, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -96, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Angry eyes and moustache.
  ctx.fillStyle = '#222';
  ctx.fillRect(-8, -88, 4, 2);
  ctx.fillRect(4, -88, 4, 2);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(-7, -78, 14, 4);

  // Arm with the carving knife, raised when he is about to throw.
  const armAngle = farmer.throwTimer < 0.8 ? -1.9 : -0.5 + Math.sin(farmer.runPhase) * 0.2;
  ctx.save();
  ctx.translate(10, -66);
  ctx.rotate(armAngle);
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  // The knife: bright blade, dark handle.
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(16, -3);
  ctx.lineTo(38, -1);
  ctx.lineTo(16, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(12, -3, 6, 6);
  ctx.restore();

  // Taunt speech bubble (local coordinates: this context is translated to the
  // farmer's feet, so the bubble sits above his head).
  if (farmer.tauntTimer > 0.5) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(farmer.taunt).width + 18;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -158, w, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a2d1d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(farmer.taunt, 0, -145);
  }

  ctx.restore();
}
