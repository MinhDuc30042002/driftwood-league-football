// Club crests drawn from shapes: a kite, a heron, an anvil, a star, an anchor, a cap.

import { CLUBS } from './clubsAndKits.js';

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
