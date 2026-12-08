// Six original clubs of the Driftwood League, their home and change kits, their grounds, the
// players' names, and how a footballer and the ball are drawn: kits that read at a glance, a
// number on every back, a ball with a shadow that tells you how high it is.

import { project } from './broadcastCamera.js';

export const CLUBS = [
  { name: 'Brindlemoor Kites', short: 'BRK', crest: 'kite', shirt: '#f7b51e', sleeve: '#1b2a57', shorts: '#1b2a57', socks: '#f7b51e', num: '#1b2a57', alt: { shirt: '#1b2a57', sleeve: '#f7b51e', shorts: '#f7b51e', socks: '#1b2a57', num: '#f7b51e' }, keeper: '#3fe07a', fans: ['#f7b51e', '#1b2a57', '#f7b51e', '#ffffff'] },
  { name: 'Tidewick Herons', short: 'TDH', crest: 'heron', shirt: '#f2f6fb', sleeve: '#2a8edb', shorts: '#2a8edb', socks: '#f2f6fb', num: '#1a4f86', alt: { shirt: '#2a8edb', sleeve: '#f2f6fb', shorts: '#f2f6fb', socks: '#2a8edb', num: '#ffffff' }, keeper: '#ff5fb2', fans: ['#2a8edb', '#f2f6fb', '#2a8edb', '#123a66'] },
  { name: 'Ashcombe Foundry', short: 'ASH', crest: 'anvil', shirt: '#d8542b', sleeve: '#2a2a30', shorts: '#2a2a30', socks: '#d8542b', num: '#ffffff', alt: { shirt: '#ecdcc0', sleeve: '#d8542b', shorts: '#d8542b', socks: '#ecdcc0', num: '#2a2a30' }, keeper: '#9be23a', fans: ['#d8542b', '#2a2a30', '#d8542b', '#f0e0c8'] },
  { name: 'Velmora Comets', short: 'VEL', crest: 'star', shirt: '#6c3fc6', sleeve: '#e9e4ff', shorts: '#ffffff', socks: '#6c3fc6', num: '#ffffff', alt: { shirt: '#e9e4ff', sleeve: '#6c3fc6', shorts: '#6c3fc6', socks: '#e9e4ff', num: '#6c3fc6' }, keeper: '#ffd23f', fans: ['#6c3fc6', '#e9e4ff', '#6c3fc6', '#2b145e'] },
  { name: 'Port Selwyn Mariners', short: 'PSM', crest: 'anchor', shirt: '#0f8b84', sleeve: '#ffffff', shorts: '#0d2a4a', socks: '#0f8b84', num: '#ffffff', alt: { shirt: '#ffffff', sleeve: '#0f8b84', shorts: '#0f8b84', socks: '#ffffff', num: '#0f8b84' }, keeper: '#ff8a1f', fans: ['#0f8b84', '#ffffff', '#0d2a4a', '#0f8b84'] },
  { name: 'Corrowmere Redcaps', short: 'COR', crest: 'cap', shirt: '#cc1f3e', sleeve: '#cc1f3e', shorts: '#ffffff', socks: '#111318', num: '#ffffff', alt: { shirt: '#111318', sleeve: '#cc1f3e', shorts: '#111318', socks: '#cc1f3e', num: '#ffffff' }, keeper: '#36d6ff', fans: ['#cc1f3e', '#ffffff', '#cc1f3e', '#111318'] },
];

export const GROUNDS = [
  { name: 'The Kiln Yard', weather: 'CLEAR AFTERNOON', sky: ['#7fb6e6', '#d9ecf7'], grass: ['#3f9a3a', '#4aa843'], stand: '#8a4b34', roof: '#3b2a26', light: 1, rain: 0, night: 0 },
  { name: 'Gullhaven Park', weather: 'FLOODLIT NIGHT', sky: ['#060a1c', '#1a2448'], grass: ['#2f8a3b', '#3a9a45'], stand: '#2b3346', roof: '#141a26', light: 0.9, rain: 0, night: 1 },
  { name: 'Lantern Ground', weather: 'AUTUMN RAIN', sky: ['#4b5563', '#8b95a3'], grass: ['#2f7d3a', '#378a42'], stand: '#5a5f6a', roof: '#2c3038', light: 0.78, rain: 1, night: 0 },
];

// Which kit each side wears: the away side changes when the two home shirts are too alike.
export function pickKits(home, away) {
  const a = CLUBS[home];
  const b = CLUBS[away];
  const clash = colourGap(a.shirt, b.shirt) < 140 || colourGap(a.shorts, b.shorts) < 60;
  return [kitOf(a, false), kitOf(b, clash)];
}

function kitOf(club, change) {
  const k = change ? club.alt : club;
  return { shirt: k.shirt, sleeve: k.sleeve, shorts: k.shorts, socks: k.socks, num: k.num, keeper: club.keeper, change };
}

function colourGap(h1, h2) {
  const c1 = rgb(h1);
  const c2 = rgb(h2);
  return Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]);
}

export function rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const FIRST = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V', 'W', 'Y'];
const HEAD = ['Var', 'Oke', 'Lind', 'Mar', 'Tol', 'Bre', 'Cas', 'Dun', 'Ferr', 'Hal', 'Ivo', 'Jas', 'Kel', 'Lom', 'Nor', 'Ost', 'Pell', 'Quin', 'Ros', 'Sef', 'Tam', 'Ulm', 'Vey', 'Wyn', 'Yar', 'Zor', 'Ade', 'Brun', 'Cole', 'Desh'];
const TAIL = ['row', 'ande', 'qvist', 'ello', 'by', 'ner', 'sall', 'mont', 'ari', 'ham', 'ovic', 'ett', 'ens', 'ade', 'ucci', 'aga', 'ley', 'hurst', 'oya', 'in', 'ford', 'ka'];

export function squadNames(rand) {
  const used = new Set();
  const out = [];
  while (out.length < 11) {
    const sur = HEAD[Math.floor(rand() * HEAD.length)] + TAIL[Math.floor(rand() * TAIL.length)];
    if (used.has(sur)) continue;
    used.add(sur);
    out.push(`${FIRST[Math.floor(rand() * FIRST.length)]}. ${sur}`);
  }
  return out;
}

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

// Club crests, drawn from shapes: a kite, a heron, an anvil, a star, an anchor, a cap.
export function drawCrest(ctx, club, x, y, size) {
  const c = CLUBS[club];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = c.shirt;
  ctx.strokeStyle = c.sleeve === c.shirt ? '#ffffff' : c.sleeve;
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, -size * 0.45);
  ctx.lineTo(size * 0.42, -size * 0.45);
  ctx.lineTo(size * 0.42, size * 0.05);
  ctx.quadraticCurveTo(size * 0.38, size * 0.38, 0, size * 0.5);
  ctx.quadraticCurveTo(-size * 0.38, size * 0.38, -size * 0.42, size * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  const u = size * 0.2;
  ctx.beginPath();
  if (c.crest === 'kite') {
    ctx.moveTo(0, -u * 1.5); ctx.lineTo(u, -u * 0.2); ctx.lineTo(0, u * 1.4); ctx.lineTo(-u, -u * 0.2);
  } else if (c.crest === 'heron') {
    ctx.moveTo(-u, u); ctx.lineTo(u * 0.2, -u * 0.2); ctx.lineTo(u * 0.1, -u * 1.4); ctx.lineTo(u * 0.9, -u * 1.1); ctx.lineTo(u * 0.5, -u * 0.1); ctx.lineTo(u, u);
  } else if (c.crest === 'anvil') {
    ctx.rect(-u * 1.2, -u * 0.8, u * 2.4, u * 0.7); ctx.rect(-u * 0.4, -u * 0.1, u * 0.8, u * 0.8); ctx.rect(-u, u * 0.7, u * 2, u * 0.4);
  } else if (c.crest === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? u * 0.55 : u * 1.35;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
  } else if (c.crest === 'anchor') {
    ctx.rect(-u * 0.15, -u * 1.2, u * 0.3, u * 2.2); ctx.rect(-u * 0.8, -u * 0.8, u * 1.6, u * 0.28);
    ctx.moveTo(-u, u * 0.4); ctx.quadraticCurveTo(0, u * 1.8, u, u * 0.4); ctx.lineTo(u * 0.8, u * 0.9); ctx.quadraticCurveTo(0, u * 1.5, -u * 0.8, u * 0.9);
  } else {
    ctx.arc(0, u * 0.2, u * 1.05, Math.PI, 0); ctx.rect(-u * 1.5, u * 0.15, u * 3, u * 0.35);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
