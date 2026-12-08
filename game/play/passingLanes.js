// Passing: every teammate is a lane with a risk. A lane is risky when an opponent can reach some
// point of it before the ball does. Passes are led into the receiver's run, travel along the grass
// or over a defender, and a chain of completed passes builds a MOVE that sharpens the shot at its end.

import { strike } from '../feel/ballPhysics.js';
import { tiredError } from './staminaDrain.js';

const ROLL = 3.3; // effective deceleration of a ground pass, m/s²
const G = 9.81;

// Seconds for a ground pass of d metres that arrives at speed va.
function groundPass(d, va) {
  const v0 = Math.sqrt(va * va + 2 * ROLL * d);
  return { v0, t: (2 * d) / (v0 + va) };
}

// Chance (0..1) that an opponent cuts out a ball travelling from (ax,ay) to (bx,by) in t seconds.
export function laneRisk(game, team, ax, ay, bx, by, t, lofted = false) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let safe = 1;
  for (const o of game.players) {
    if (o.team === team || o.sentOff) continue;
    let u = ((o.x - ax) * dx + (o.y - ay) * dy) / len2;
    if (lofted) u = Math.max(u, 0.86);
    u = Math.max(0, Math.min(1, u));
    const cx = ax + dx * u;
    const cy = ay + dy * u;
    const reach = Math.hypot(o.x - cx, o.y - cy);
    // A rolling pass slows down, so it reaches the near part of its lane early.
    const tBall = t * u * (lofted ? 1 : 0.75 + 0.25 * u);
    const tMan = Math.max(0, reach - 1) / (o.role === 'GK' ? 4.5 : 5.5) + 0.35;
    const r = 1 / (1 + Math.exp((tMan - tBall) * 5));
    safe *= 1 - r * (u < 0.08 ? 0.3 : 1);
  }
  return 1 - safe;
}

// Where to put the ball so it meets the runner: his spot plus his run over the ball's travel time.
export function leadSpot(from, to, kind) {
  let tx = to.x;
  let ty = to.y;
  let t = 0;
  for (let k = 0; k < 3; k++) {
    const d = Math.hypot(tx - from.x, ty - from.y);
    t = kind === 'lob' ? 1.1 + d / 32 : groundPass(d, kind === 'through' ? 6 : 9).t;
    tx = to.x + to.vx * t * 0.85;
    ty = to.y + to.vy * t * 0.85;
  }
  if (kind === 'through') {
    tx += to.dir * 5.5;
  }
  return { x: tx, y: Math.max(1, Math.min(67, ty)), t };
}

// Every lane from the carrier, scored: forward metres won, how open the receiver is, the risk.
export function passOptions(game, carrier) {
  const out = [];
  const dir = game.teams[carrier.team].dir;
  for (const m of game.players) {
    if (m.team !== carrier.team || m === carrier || m.sentOff) continue;
    const d = Math.hypot(m.x - carrier.x, m.y - carrier.y);
    if (d < 4 || d > 52) continue;
    const lofted = d > 34;
    const kind = lofted ? 'lob' : 'pass';
    const spot = leadSpot(carrier, m, kind);
    const risk = laneRisk(game, carrier.team, carrier.x, carrier.y, spot.x, spot.y, spot.t, lofted);
    const gain = (spot.x - carrier.x) * dir;
    const space = nearestOpponent(game, m) ;
    const toGoal = Math.abs((dir > 0 ? 105 : 0) - spot.x);
    const value = 1 + gain * 0.045 + Math.min(space, 9) * 0.05 + (toGoal < 25 ? 0.35 : 0) - (m.role === 'GK' ? 0.6 : 0);
    out.push({ m, spot, risk, gain, d, kind, value, score: value * (1 - risk) * (1 - risk) });
  }
  return out.sort((a, b) => b.score - a.score);
}

export function nearestOpponent(game, p) {
  let best = 99;
  for (const o of game.players) {
    if (o.team === p.team || o.sentOff) continue;
    best = Math.min(best, Math.hypot(o.x - p.x, o.y - p.y));
  }
  return best;
}

// The human's pass: the lane that best matches the stick (or the mouse), riskier lanes still allowed.
export function pickInDirection(options, carrier, ax, ay) {
  const al = Math.hypot(ax, ay);
  if (!al) return options[0] ?? null;
  let best = null;
  let bestScore = -1;
  for (const o of options) {
    const vx = o.m.x - carrier.x;
    const vy = o.m.y - carrier.y;
    const cos = (vx * ax + vy * ay) / (Math.hypot(vx, vy) * al);
    if (cos < 0.55) continue;
    const s = cos * cos * 2 + o.score - o.d * 0.008;
    if (s > bestScore) {
      bestScore = s;
      best = o;
    }
  }
  return best;
}

// Kick it. Ground passes roll and arrive at a receivable pace; lobs rise and drop at the spot.
export function playPass(game, carrier, spot, kind) {
  const b = game.ball;
  const pressure = Math.max(0, 1 - nearestOpponent(game, carrier) / 4);
  const sigma = 0.03 * tiredError(carrier) * (1 + pressure * 0.9) * (kind === 'through' ? 1.25 : 1);
  const ang = Math.atan2(spot.y - b.y, spot.x - b.x) + gauss(game) * sigma;
  const d = Math.hypot(spot.x - b.x, spot.y - b.y) * (1 + gauss(game) * sigma * 1.4);
  let vh;
  let vz = 0;
  if (kind === 'lob') {
    const T = 1.1 + d / 32;
    vh = (d / T) * 1.08;
    vz = (G * T) / 2;
  } else {
    vh = groundPass(d, kind === 'through' ? 6 : 9).v0;
  }
  strike(b, carrier, Math.cos(ang) * vh, Math.sin(ang) * vh, vz, 0, kind);
  b.flight.to = { x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d };
  carrier.kickAnim = 0.3;
  game.stats[carrier.team].passTries++;
  game.sound?.kick(kind === 'lob' ? 0.6 : 0.4);
}

// A pass found its man: the MOVE grows (passes, metres, switches of flank).
export function passCompleted(game, receiver) {
  const b = game.ball;
  const f = b.flight;
  if (!f || f.team !== receiver.team || b.kicker === receiver) return;
  if (!['pass', 'through', 'lob'].includes(f.kind)) return;
  const mv = game.move;
  if (mv.team !== receiver.team) resetMove(game, receiver.team);
  mv.passes++;
  mv.metres += Math.hypot(receiver.x - f.from.x, receiver.y - f.from.y);
  if (Math.abs(receiver.y - f.from.y) > 24) mv.switches++;
  game.stats[receiver.team].passes++;
  game.stats[receiver.team].longestMove = Math.max(game.stats[receiver.team].longestMove, mv.passes);
}

export function resetMove(game, team) {
  game.move = { team, passes: 0, metres: 0, switches: 0 };
}

// What a built move is worth at the end of it: a tighter shot and a keeper pulled across.
export function moveBonus(move) {
  return Math.min(0.48, move.passes * 0.07 + move.switches * 0.09);
}

function gauss(game) {
  const r = game.rand;
  return (r() + r() + r() - 1.5) * 1.15;
}
