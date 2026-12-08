// Around the pitch: the sky, the floodlight pylons, the advertising boards, the corner flags,
// and the weather that falls across the broadcast.

import { PITCH, project } from './broadcastCamera.js';

const BOARDS = ['DRIFTWOOD LEAGUE', 'KILN & CO BRICKS', 'GULLHAVEN FERRIES', 'SALTPAN CRISPS', 'LANTERN RADIO 94.2', 'MOSSWICK BOOTS', 'TIDEWICK TEA', 'PELL & DUN INSURANCE'];

export function drawSky(ctx, cam, ground) {
  const g = ctx.createLinearGradient(0, 0, 0, 260);
  g.addColorStop(0, ground.sky[0]);
  g.addColorStop(1, ground.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cam.w, cam.h);
  if (ground.night) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 337.7 + 40) % cam.w;
      const y = (i * 91.3) % 120;
      ctx.fillRect(x - ((cam.x * 0.4) % 40), y, 1.4, 1.4);
    }
  }
}

// Pylons stand behind the far stand; at night their banks of lamps flare.
export function drawFloodlights(ctx, cam, ground) {
  for (const fx of [-6, 52.5, 111]) {
    const base = project(cam, fx, 96, 0);
    const top = project(cam, fx, 96, 34);
    ctx.strokeStyle = ground.night ? '#3a4258' : '#5b5f68';
    ctx.lineWidth = Math.max(2, base.s * 0.6);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    const w = top.s * 5;
    ctx.fillStyle = ground.night ? '#fffbe6' : '#d4d8de';
    ctx.fillRect(top.x - w / 2, top.y - top.s * 2.2, w, top.s * 2.2);
    if (ground.night) {
      const glow = ctx.createRadialGradient(top.x, top.y - top.s, 2, top.x, top.y - top.s, top.s * 22);
      glow.addColorStop(0, 'rgba(255,250,220,0.85)');
      glow.addColorStop(0.25, 'rgba(255,245,200,0.25)');
      glow.addColorStop(1, 'rgba(255,245,200,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(top.x - top.s * 22, top.y - top.s * 23, top.s * 44, top.s * 44);
    }
  }
}

export function drawBoards(ctx, cam, ground) {
  const y = PITCH.W + 2.8;
  const step = 11;
  for (let i = -2; i < 13; i++) {
    const x0 = i * step - 6;
    const x1 = x0 + step - 0.3;
    const a = project(cam, x0, y, 0);
    const b = project(cam, x1, y, 1);
    if (b.x < -20 || a.x > cam.w + 20) continue;
    const idx = (i + 20) % BOARDS.length;
    ctx.fillStyle = ['#13284a', '#e8e1cf', '#7c1d2a', '#14483c'][idx % 4];
    ctx.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
    ctx.fillStyle = idx % 4 === 1 ? '#13284a' : '#fff4d6';
    ctx.font = `800 ${Math.max(7, Math.round((a.y - b.y) * 0.62))}px "Trebuchet MS", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BOARDS[idx], (a.x + b.x) / 2, (a.y + b.y) / 2 + 1, b.x - a.x - 6);
  }
}

// Corner flags in the home colours.
export function drawFlags(ctx, cam, colour, t) {
  for (const [x, y] of [[0, 0], [PITCH.L, 0], [0, PITCH.W], [PITCH.L, PITCH.W]]) {
    const a = project(cam, x, y, 0);
    const b = project(cam, x, y, 1.6);
    ctx.strokeStyle = '#f2f2f2';
    ctx.lineWidth = Math.max(1, a.s * 0.06);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillStyle = colour;
    const w = b.s * 0.55;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + w, b.y + w * 0.25 + Math.sin(t * 6 + x) * w * 0.15);
    ctx.lineTo(b.x, b.y + w * 0.5);
    ctx.fill();
  }
}

// Rain streaks across the whole broadcast.
export function drawWeather(ctx, cam, ground, t) {
  if (ground.snow) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 140; i++) {
      const x = (i * 131.7 + Math.sin(t * 0.8 + i) * 30 + t * 40) % (cam.w + 40) - 20;
      const y = (i * 71.3 + t * 70 * (0.6 + (i % 5) * 0.12)) % (cam.h + 20) - 10;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (ground.fog) {
    const g = ctx.createLinearGradient(0, 120, 0, cam.h);
    g.addColorStop(0, 'rgba(220,226,232,0.55)');
    g.addColorStop(0.45, 'rgba(220,226,232,0.22)');
    g.addColorStop(1, 'rgba(220,226,232,0.04)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.w, cam.h);
    return;
  }
  if (ground.dusk) {
    const g = ctx.createLinearGradient(0, 0, cam.w, 0);
    g.addColorStop(0, 'rgba(255,150,70,0.16)');
    g.addColorStop(1, 'rgba(90,40,120,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.w, cam.h);
    return;
  }
  if (!ground.rain) return;
  ctx.strokeStyle = 'rgba(210,225,240,0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 160; i++) {
    const x = (i * 97.3 + t * 260 + (i % 7) * 40) % (cam.w + 80) - 40;
    const y = (i * 53.1 + t * 900) % (cam.h + 40) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(80,90,110,0.12)';
  ctx.fillRect(0, 0, cam.w, cam.h);
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, v + amt)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
