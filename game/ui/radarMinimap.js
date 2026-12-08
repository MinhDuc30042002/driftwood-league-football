// The radar: the whole pitch from above, both goals, all 22 players, the ball and the camera's view.

import { PITCH } from '../look/broadcastCamera.js';
import { panel } from './hudText.js';

// Bottom right: the whole pitch from above, both goals, all 22 men, the ball, the camera's view.
export function drawRadar(ctx, game) {
  const w = 252;
  const h = (w * PITCH.W) / PITCH.L;
  const x = 1280 - w - 22;
  const y = 756 - h;
  panel(ctx, x - 8, y - 8, w + 16, h + 16, 0.8);
  ctx.fillStyle = '#2f7f38';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  const kx = w / PITCH.L;
  const ky = h / PITCH.W;
  const P = (px, py) => [x + px * kx, y + (PITCH.W - py) * ky];
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 9.15 * kx, 0, Math.PI * 2);
  ctx.stroke();
  for (const gx of [0, PITCH.L]) {
    const s = gx ? -1 : 1;
    const [bx, by] = P(gx, PITCH.W / 2 + 20.16);
    ctx.strokeRect(bx, by, s * 16.5 * kx, 40.32 * ky);
    ctx.fillStyle = '#fff';
    const [gx0, gy0] = P(gx, PITCH.W / 2 + PITCH.goalHalf);
    ctx.fillRect(gx0 - (gx ? 0 : 4), gy0, 4, PITCH.goalHalf * 2 * ky);
  }
  // The camera's view
  const cam = game.cam;
  const half = (cam.w / 2) * ((PITCH.W / 2 + cam.D) / cam.F);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + Math.max(0, cam.x - half) * kx, y, Math.min(PITCH.L, half * 2) * kx, h);
  for (const p of game.players) {
    const [px, py] = P(p.x, p.y);
    ctx.fillStyle = p.role === 'GK' ? game.kits[p.team].keeper : game.kits[p.team].shirt;
    ctx.beginPath();
    ctx.arc(px, py, p.human ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.human ? '#ffe34d' : 'rgba(0,0,0,0.7)';
    ctx.lineWidth = p.human ? 2 : 1;
    ctx.stroke();
  }
  const [bx, by] = P(game.ball.x, game.ball.y);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
}
