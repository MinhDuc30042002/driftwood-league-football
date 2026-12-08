// The pitch: mown stripes, every marking of a full-size pitch (halfway line, centre circle, both
// penalty areas, six-yard boxes, spots, arcs, corner quarter-circles) and two goals whose nets bulge.

import { PITCH, project, polyOnGround } from './broadcastCamera.js';
import { shade } from './stadiumAndWeather.js';

// Grass in mown stripes, darker beyond the lines; wet and shiny in the rain.
export function drawGrass(ctx, cam, ground) {
  ctx.fillStyle = shade(ground.grass[0], -18);
  polyOnGround(ctx, cam, [[-30, -14], [135, -14], [135, PITCH.W + 2.8], [-30, PITCH.W + 2.8]]);
  ctx.fill();
  const n = 18;
  const w = PITCH.L / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = ground.grass[i % 2];
    polyOnGround(ctx, cam, [[i * w, -1.5], [(i + 1) * w, -1.5], [(i + 1) * w, PITCH.W + 1.5], [i * w, PITCH.W + 1.5]]);
    ctx.fill();
  }
  // A soft falloff toward the far touchline gives the pitch depth.
  const far = project(cam, 0, PITCH.W, 0).y;
  const near = project(cam, 0, 0, 0).y;
  const g = ctx.createLinearGradient(0, far, 0, near);
  g.addColorStop(0, ground.night ? 'rgba(0,0,20,0.28)' : 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, far - 10, cam.w, near - far + 10);
  if (ground.night) {
    for (const lx of [10, 52.5, 95]) {
      const c = project(cam, lx, 40, 0);
      const pool = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.s * 40);
      pool.addColorStop(0, 'rgba(255,250,220,0.16)');
      pool.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = pool;
      ctx.fillRect(c.x - c.s * 40, c.y - c.s * 20, c.s * 80, c.s * 40);
    }
  }
}

function lineWidthAt(cam, y) {
  return Math.max(1.3, project(cam, 0, y, 0).s * 0.13);
}

function seg(ctx, cam, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const p = project(cam, x, y, 0);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.lineWidth = lineWidthAt(cam, pts[0][1]);
  ctx.stroke();
}

function arc(ctx, cam, cx, cy, r, a0, a1, keep = () => true) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = a0 + ((a1 - a0) * i) / 40;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (keep(x, y)) pts.push([x, y]);
    else if (pts.length > 1) {
      seg(ctx, cam, pts);
      pts.length = 0;
    }
  }
  if (pts.length > 1) seg(ctx, cam, pts);
}

function dot(ctx, cam, x, y) {
  const p = project(cam, x, y, 0);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.s * 0.24, p.s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Every line of a full-size pitch, in white paint.
export function drawMarkings(ctx, cam, ground) {
  const L = PITCH.L;
  const W = PITCH.W;
  const m = W / 2;
  ctx.strokeStyle = ground.night ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.88)';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineJoin = 'round';
  seg(ctx, cam, [[0, 0], [L, 0]]);
  seg(ctx, cam, [[0, W], [L, W]]);
  seg(ctx, cam, [[0, 0], [0, W]]);
  seg(ctx, cam, [[L, 0], [L, W]]);
  seg(ctx, cam, [[L / 2, 0], [L / 2, W]]);
  arc(ctx, cam, L / 2, m, 9.15, 0, Math.PI * 2);
  dot(ctx, cam, L / 2, m);
  for (const [gx, s] of [[0, 1], [L, -1]]) {
    seg(ctx, cam, [[gx, m - 20.16], [gx + s * 16.5, m - 20.16], [gx + s * 16.5, m + 20.16], [gx, m + 20.16]]);
    seg(ctx, cam, [[gx, m - 9.16], [gx + s * 5.5, m - 9.16], [gx + s * 5.5, m + 9.16], [gx, m + 9.16]]);
    dot(ctx, cam, gx + s * 11, m);
    arc(ctx, cam, gx + s * 11, m, 9.15, 0, Math.PI * 2, (x) => (s > 0 ? x > 16.5 : x < L - 16.5));
  }
  for (const [cx, cy, a0] of [[0, 0, 0], [L, 0, Math.PI / 2], [L, W, Math.PI], [0, W, Math.PI * 1.5]]) {
    arc(ctx, cam, cx, cy, 1, a0, a0 + Math.PI / 2);
  }
}

// A goal: posts, bar and a net stretched back two metres. bulge (0..1) pushes the back of the
// net out where the ball struck it.
export function drawGoal(ctx, cam, gx, bulge = 0, hitY = PITCH.W / 2, hitZ = 1) {
  const s = gx === 0 ? -1 : 1;
  const m = PITCH.W / 2;
  const half = PITCH.goalHalf;
  const H = PITCH.barZ;
  const depth = 2.1;
  const back = (y, z) => {
    const push = bulge * 0.9 * Math.exp(-((y - hitY) ** 2) / 4 - ((z - hitZ) ** 2) / 1.5);
    return project(cam, gx + s * (depth + push), y, z);
  };
  // Net: back panel, roof and sides, as a soft white mesh.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  const c1 = back(m - half, 0), c2 = back(m - half, H * 0.82), c3 = back(m + half, H * 0.82), c4 = back(m + half, 0);
  ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i++) {
    const y = m - half + (i * 2 * half) / 12;
    const a = back(y, 0);
    const b = back(y, H * 0.82);
    const t = project(cam, gx, y, H);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const z = (j * H * 0.82) / 6;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const y = m - half + (i * 2 * half) / 12;
      const p = back(y, z);
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
  }
  for (const y of [m - half, m + half]) {
    for (let j = 0; j <= 4; j++) {
      const z = (j * H) / 4;
      const a = project(cam, gx, y, z);
      const b = back(y, z * 0.82);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  // Posts and crossbar, thick and white.
  const p0 = project(cam, gx, m - half, 0);
  const p1 = project(cam, gx, m - half, H);
  const p2 = project(cam, gx, m + half, H);
  const p3 = project(cam, gx, m + half, 0);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, p1.s * 0.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}
