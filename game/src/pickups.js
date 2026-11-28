// Pickups: corn cobs (the run's points) and the rare pumpkin (points plus a
// life back). They bob, sparkle, and drift left with the world.

import { GROUND_Y } from './config.js';

export const KIND_CORN = 'corn';
export const KIND_PUMPKIN = 'pumpkin';

export function makePickup(kind, x, y) {
  return { kind, x, y, taken: false, bob: Math.random() * Math.PI * 2 };
}

export function updatePickups(list, scroll, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.x -= scroll * dt;
    p.bob += dt * 4;
    if (p.taken || p.x < -60) list.splice(i, 1);
  }
}

/** Is the turkey close enough to grab this pickup? */
export function touchesPickup(p, box) {
  const px = p.x;
  const py = p.y + Math.sin(p.bob) * 4;
  const r = p.kind === KIND_PUMPKIN ? 22 : 16;
  const cx = Math.max(box.x, Math.min(px, box.x + box.width));
  const cy = Math.max(box.y, Math.min(py, box.y + box.height));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy < r * r;
}

export function drawPickup(ctx, p) {
  const y = p.y + Math.sin(p.bob) * 4;
  if (p.kind === KIND_CORN) {
    // Cob: yellow kernels, green husk leaves.
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(p.x, y, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(p.x + i * 5, y, 2, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5da244';
    ctx.beginPath();
    ctx.moveTo(p.x - 9, y + 8);
    ctx.lineTo(p.x - 16, y + 22);
    ctx.lineTo(p.x - 2, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x + 9, y + 8);
    ctx.lineTo(p.x + 16, y + 22);
    ctx.lineTo(p.x + 2, y + 14);
    ctx.closePath();
    ctx.fill();
  } else {
    // Pumpkin: ribbed orange round with a stem.
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.ellipse(p.x, y, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, y, 10, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5da244';
    ctx.fillRect(p.x - 2, y - 22, 5, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+1', p.x, y + 4);
  }
  // Sparkle.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(p.x - 12, y - 14, 2, 0, Math.PI * 2);
  ctx.fill();
}
