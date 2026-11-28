// Rendering: everything the player sees — the scrolling world, the turkey, the
// farmer, the HUD, the stage banner, and the title and end screens. All art is
// drawn with canvas paths (no image files), in one autumn palette.

import { FARMER, GOAL_M, GROUND_Y, LIVES, VIEW } from './config.js';
import { drawFarmer } from './farmer.js';
import { drawTurkey } from './turkey.js';
import { drawObstacle } from './obstacles.js';
import { drawPickup } from './pickups.js';
import { drawBackground, drawWoods, stageAt } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawHeart(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? '#e74c3c' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -7);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.fill();
  ctx.restore();
}

/** The HUD: score, distance with a progress bar to the woods, lives, farmer meter. */
export function drawHUD(ctx, world) {
  const { stage } = stageAt(world.distanceM);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(30,20,12,0.55)';
  roundRect(ctx, 16, 14, VIEW.width - 32, 56, 12);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 34, 42);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`🌽 ${world.corn}`, 220, 42);

  // Distance and the progress bar to the woods.
  const progress = Math.min(1, world.distanceM / GOAL_M);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(world.distanceM)} m  ·  ${stage.name}`, VIEW.width / 2, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, VIEW.width / 2 - 190, 50, 380, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7fbf5a';
  roundRect(ctx, VIEW.width / 2 - 190, 50, 380 * progress, 10, 5);
  ctx.fill();
  // Stage markers on the bar.
  ctx.fillStyle = '#fff';
  for (const mark of [500, 1000]) {
    const mx = VIEW.width / 2 - 190 + (380 * mark) / GOAL_M;
    ctx.fillRect(mx - 1, 48, 2, 14);
  }
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('🌲 WOODS', VIEW.width / 2 + 210, 55);

  // Lives (hearts) on the right.
  for (let i = 0; i < LIVES; i += 1) {
    drawHeart(ctx, VIEW.width - 130 + i * 30, 42, i < world.lives);
  }

  // Farmer closeness meter (bottom left): red fills as he closes in.
  const gapFrac = 1 - world.farmer.gap / FARMER.gapMax;
  ctx.fillStyle = 'rgba(30,20,12,0.55)';
  roundRect(ctx, 16, VIEW.height - 46, 240, 30, 10);
  ctx.fill();
  ctx.fillStyle = gapFrac > 0.7 ? '#e74c3c' : gapFrac > 0.4 ? '#f2a541' : '#7fbf5a';
  roundRect(ctx, 20, VIEW.height - 42, 150 * gapFrac, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('👨‍🌾 FARMER', 176, VIEW.height - 31);
  if (gapFrac > 0.7) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText("HE'S RIGHT BEHIND YOU!", 268, VIEW.height - 31);
  }
  ctx.restore();
}

/** The stage banner shown when the run enters a new act. */
export function drawStageBanner(ctx, world) {
  if (!world.stageBanner) return;
  const alpha = Math.min(1, world.stageBanner.timer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.fillText(world.stageBanner.text, VIEW.width / 2, 150);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText("he's getting closer — keep running!", VIEW.width / 2, 184);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Draw the live run: background, pickups, obstacles, farmer, turkey, HUD. */
export function drawPlay(ctx, world) {
  const { stage } = stageAt(world.distanceM);
  drawBackground(ctx, stage, world.scrollX, world.time);
  for (const p of world.pickups) drawPickup(ctx, p);
  for (const o of world.obstacles) drawObstacle(ctx, o, world.time);
  drawFarmer(ctx, world.farmer, world.turkey, world.time);
  drawTurkey(ctx, world.turkey, world.time);
  drawParticles(ctx, world);
  drawHUD(ctx, world);
  drawStageBanner(ctx, world);
  // Red flash on a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(231,76,60,${world.flash * 0.8})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Dash cooldown pip (bottom right).
  if (world.turkey.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('DASH…', VIEW.width - 20, VIEW.height - 20);
  } else {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SHIFT / → : DASH (ready)', VIEW.width - 20, VIEW.height - 20);
  }
}

/** The title screen: the game name, the stakes, the controls, best run. */
export function drawTitle(ctx, world) {
  const { stage } = stageAt(0);
  drawBackground(ctx, stage, world.scrollX, world.time);
  // The turkey and the farmer idling on the ground (farmer behind, to the left).
  drawTurkey(ctx, { ...world.turkey, x: 600, y: GROUND_Y, runPhase: world.time * 2, grounded: true, squash: 0, invulnerable: 0 }, world.time);
  drawFarmer(ctx, { ...world.farmer, gap: 150, taunt: 'Get back here!', tauntTimer: 9 }, { x: 600, y: GROUND_Y }, world.time);

  // Title card.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30,20,12,0.45)';
  roundRect(ctx, VIEW.width / 2 - 360, 92, 720, 250, 18);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 16;
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 178);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Escape the Thanksgiving table!', VIEW.width / 2, 224);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('The farmer is behind you. The oven is ahead. Run 1,500 m to the woods.', VIEW.width / 2, 258);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('SPACE / CLICK — jump      ← → — shuffle      SHIFT — dash', VIEW.width / 2, 300);

  // Blinking start prompt.
  if (Math.floor(world.time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('▶  PRESS ENTER OR CLICK TO RUN', VIEW.width / 2, 392);
  }
  if (world.best.score > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Best run: ${world.best.score} pts · ${world.best.distance} m`, VIEW.width / 2, 432);
  }
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('M — mute · grab corn for points, pumpkins heal · dodge the knives and the oven', VIEW.width / 2, 470);
  ctx.restore();
}

/** The end screen: caught by the farmer, or safe in the woods. */
export function drawOver(ctx, world) {
  const escaped = world.over === 'escaped';
  if (escaped) {
    drawWoods(ctx, world.time);
  } else {
    const { stage } = stageAt(world.distanceM);
    drawBackground(ctx, stage, world.scrollX, world.time);
    // The farmer holding the (unharmed, annoyed) turkey.
    drawFarmer(ctx, { ...world.farmer, gap: 0, taunt: 'Gotcha!', tauntTimer: 9 }, { x: 640, y: GROUND_Y }, world.time);
    drawTurkey(ctx, { ...world.turkey, x: 640, y: GROUND_Y, runPhase: 0, grounded: true, squash: 0.2, invulnerable: 0 }, world.time);
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30,20,12,0.55)';
  roundRect(ctx, VIEW.width / 2 - 330, 120, 660, 300, 18);
  ctx.fill();
  if (escaped) {
    ctx.fillStyle = '#7fbf5a';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2, 200);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('You made it to the woods. No Thanksgiving dinner today!', VIEW.width / 2, 244);
  } else {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 200);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('The farmer got you… this time. The oven will have to wait.', VIEW.width / 2, 244);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(
    `Score ${Math.floor(world.score)}  ·  ${Math.floor(world.distanceM)} m  ·  🌽 ${world.corn}`,
    VIEW.width / 2,
    300,
  );
  ctx.fillStyle = '#fff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`Best: ${Math.floor(world.best.score)} pts · ${world.best.distance} m`, VIEW.width / 2, 336);
  if (Math.floor(world.time * 2) % 2 === 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('▶  PRESS ENTER OR CLICK TO RUN AGAIN', VIEW.width / 2, 388);
  }
  ctx.restore();
}
