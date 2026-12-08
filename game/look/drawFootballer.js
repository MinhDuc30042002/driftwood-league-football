// How a footballer and the ball are drawn: kits that read at a glance, a number on every shirt,
// legs that run, a ball whose shadow stays on the grass so a rising shot visibly leaves it.

import { project } from './broadcastCamera.js';

const SKIN = ['#f1c9a5', '#d8a47f', '#b9794f', '#8d5a3b', '#5e3b26', '#e7b98f'];

const HAIR = ['#2a1c14', '#5a3a1e', '#111111', '#c9a25a', '#7a3b1b', '#3b2b22'];

export const BODY = 1.5; // players drawn a third taller than life so kits read when shrunk

// One footballer, feet on the grass at (x, y). Kits, a number on the shirt, legs that run.
export function drawPlayer(ctx, cam, p, kit, opts = {}) {
  const f = project(cam, p.x, p.y, 0);
  const s = f.s * BODY;
  const gk = p.role === 'GK';
  const shirt = gk ? kit.keeper : kit.shirt;
  const sleeve = gk ? kit.keeper : kit.sleeve;
  ctx.save();
  ctx.translate(f.x, f.y);
  // Shadow
  ctx.fillStyle = opts.night ? 'rgba(0,0,0,0.42)' : 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(s * 0.12, 0, s * 0.42, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  if (opts.ring) {
    ctx.strokeStyle = opts.ring;
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.62, s * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  let tilt = 0;
  if (p.dive) tilt = p.dive.side * Math.min(1, p.dive.t / 0.25) * 1.15 * (cam.D > 0 ? -1 : 1);
  if (p.stumble > 0.3) tilt = 0.5 * Math.sign(Math.cos(p.face) || 1);
  if (tilt) ctx.rotate(tilt);
  const swing = Math.sin(p.run) * Math.min(1, p.speed / 4) * 0.3;
  const kick = p.kickAnim > 0 ? Math.sin((1 - p.kickAnim / 0.35) * Math.PI) * 0.45 : 0;
  const lean = Math.cos(p.face) * Math.min(1, p.speed / 7) * 0.12;
  const hip = -0.92 * s;
  ctx.lineCap = 'round';
  // Legs: sock below the knee, skin above
  for (const side of [-1, 1]) {
    const k = side * swing + (side > 0 ? kick * Math.sign(Math.cos(p.face) || 1) : 0);
    ctx.strokeStyle = kit.socks;
    ctx.lineWidth = Math.max(2, s * 0.13);
    ctx.beginPath();
    ctx.moveTo(side * 0.08 * s + k * 0.5 * s, hip * 0.48);
    ctx.lineTo(side * 0.08 * s + k * s, -0.02 * s);
    ctx.stroke();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = Math.max(2, s * 0.15);
    ctx.beginPath();
    ctx.moveTo(side * 0.08 * s + k * s, -0.03 * s);
    ctx.lineTo(side * 0.08 * s + k * s + 0.09 * s, -0.01 * s);
    ctx.stroke();
    ctx.strokeStyle = SKIN[p.num % SKIN.length];
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(side * 0.08 * s + lean * s, hip);
    ctx.lineTo(side * 0.08 * s + k * 0.5 * s, hip * 0.48);
    ctx.stroke();
  }
  // Shorts
  ctx.fillStyle = gk ? '#222831' : kit.shorts;
  roundRect(ctx, -0.2 * s + lean * s, hip - 0.12 * s, 0.4 * s, 0.26 * s, 0.05 * s);
  ctx.fill();
  // Arms swing against the legs
  for (const side of [-1, 1]) {
    ctx.strokeStyle = sleeve;
    ctx.lineWidth = Math.max(2, s * 0.11);
    ctx.beginPath();
    ctx.moveTo(side * 0.22 * s + lean * s, -1.42 * s);
    ctx.lineTo(side * 0.3 * s - side * swing * 0.6 * s + lean * s, -1.08 * s);
    ctx.stroke();
    if (gk) {
      ctx.fillStyle = '#f4f4f4';
      ctx.beginPath();
      ctx.arc(side * 0.3 * s - side * swing * 0.6 * s + lean * s, -1.04 * s, 0.07 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shirt
  ctx.fillStyle = shirt;
  roundRect(ctx, -0.25 * s + lean * s, -1.52 * s, 0.5 * s, 0.62 * s, 0.1 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.stroke();
  if (s > 9) {
    ctx.fillStyle = gk ? '#111' : kit.num;
    ctx.font = `800 ${Math.round(0.36 * s)}px "Trebuchet MS", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), lean * s, -1.2 * s);
  }
  // Head and hair
  ctx.fillStyle = SKIN[(p.num * 7 + p.team) % SKIN.length];
  ctx.beginPath();
  ctx.arc(lean * s * 1.2, -1.7 * s, 0.15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAIR[(p.num * 3 + p.team * 5) % HAIR.length];
  ctx.beginPath();
  ctx.arc(lean * s * 1.2, -1.73 * s, 0.15 * s, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.restore();
}

// The ball: its shadow stays on the grass, so a rising shot visibly leaves the ground.
export function drawBall(ctx, cam, b, opts = {}) {
  const g = project(cam, b.x, b.y, 0);
  const p = project(cam, b.x, b.y, b.z + 0.11);
  const r = Math.max(4, 0.11 * p.s * 3);
  const lift = Math.min(1, b.z / 6);
  ctx.fillStyle = `rgba(0,0,0,${0.38 - lift * 0.22})`;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r * (1 + lift * 0.6), r * 0.42 * (1 + lift * 0.6), 0, 0, Math.PI * 2);
  ctx.fill();
  if (b.z > 0.5) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(p.x, p.y + r);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#fbfbf7';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#1c1c22';
  for (let i = 0; i < 5; i++) {
    const a = b.spinAngle + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a * 0.7) * r * 0.62, r * 0.27, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(Math.cos(b.spinAngle * 0.5) * r * 0.1, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = opts.night ? '#ffffff' : '#20232a';
  ctx.lineWidth = Math.max(1.2, r * 0.18);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The path the ball has travelled: a pass leaves a white wake, a shot a hot streak, and the shot's
// ground track underneath shows how far it has climbed.
export function drawTrail(ctx, cam, b) {
  const tr = b.trail;
  if (tr.length < 3 || !b.flight) return;
  const kind = b.flight.kind;
  const col = kind === 'shot' ? [255, 196, 64] : kind === 'through' ? [120, 230, 255] : [255, 255, 255];
  if (kind === 'shot' || kind === 'lob') {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    tr.forEach((t, i) => {
      const q = project(cam, t.x, t.y, 0);
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    });
    ctx.stroke();
  }
  for (let i = 1; i < tr.length; i++) {
    const a = project(cam, tr[i - 1].x, tr[i - 1].y, tr[i - 1].z + 0.11);
    const c = project(cam, tr[i].x, tr[i].y, tr[i].z + 0.11);
    const k = i / tr.length;
    ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${k * 0.75})`;
    ctx.lineWidth = Math.max(1, c.s * 0.22 * k * (kind === 'shot' ? 1.6 : 1));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
