// The goal replay line, drawn over the pitch like a pundit's pen: the shot's flight from boot to
// net, its shadow on the grass underneath, drop lines showing how high it climbed, and the peak.

import { project } from '../look/broadcastCamera.js';
import { FONT, text } from './hudText.js';
import { roundRect } from '../look/drawFootballer.js';

export function drawShotReplay(ctx, game) {
  const path = game.shotPath;
  const shot = game.lastShot;
  if (!path || path.length < 4 || !shot) return;
  const cam = game.cam;
  let peak = path[0];
  for (const q of path) if (q.z > peak.z) peak = q;
  // Ground track
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  path.forEach((q, i) => {
    const g = project(cam, q.x, q.y, 0);
    if (i) ctx.lineTo(g.x, g.y);
    else ctx.moveTo(g.x, g.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Drop lines from the flight to its shadow
  ctx.strokeStyle = 'rgba(255,220,120,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = 3; i < path.length; i += 4) {
    const a = project(cam, path[i].x, path[i].y, path[i].z);
    const g = project(cam, path[i].x, path[i].y, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(g.x, g.y);
    ctx.stroke();
  }
  // The flight itself, hot at the boot and white at the net
  for (let i = 1; i < path.length; i++) {
    const a = project(cam, path[i - 1].x, path[i - 1].y, path[i - 1].z);
    const b = project(cam, path[i].x, path[i].y, path[i].z);
    const k = i / path.length;
    ctx.strokeStyle = `rgb(255,${Math.round(170 + 85 * k)},${Math.round(40 + 215 * k)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const p = project(cam, peak.x, peak.y, peak.z);
  const label = `ROSE ${peak.z.toFixed(1)} m · ${Math.round(shot.speed * 3.6)} km/h · xG ${shot.xg.toFixed(2)}`;
  ctx.font = `900 18px ${FONT}`;
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(10,16,34,0.88)';
  roundRect(ctx, p.x - w / 2, p.y - 44, w, 28, 6);
  ctx.fill();
  text(ctx, label, p.x, p.y - 30, 18, '#ffd34a', 'center', 900);
}
