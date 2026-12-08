// Possession: a free ball goes to whoever reaches it first (a completed pass grows the MOVE, an
// interception starts the other side's), and the human's control follows the ball.

import { passCompleted, resetMove } from './passingLanes.js';
import { setHuman, nearestTo } from '../match/matchState.js';

// Defending, the control jumps to whoever is closest to the ball (not too often).
function autoSwitch(g, dt) {
  g.switchT = (g.switchT ?? 0) - dt;
  const b = g.ball;
  if (!g.human || g.switchT > 0) return;
  if (b.owner && b.owner.team === 0) {
    if (b.owner !== g.human && b.owner.role !== 'GK') setHuman(g, b.owner);
    return;
  }
  if (b.flight && b.flight.receiver && b.flight.receiver.team === 0) return;
  const near = nearestTo(g, 0, b);
  if (near && near !== g.human) {
    const dh = Math.hypot(g.human.x - b.x, g.human.y - b.y);
    const dn = Math.hypot(near.x - b.x, near.y - b.y);
    if (dh - dn > 7 || g.human.role === 'GK') {
      setHuman(g, near);
      g.switchT = 0.9;
    }
  }
}

// A free ball is taken by whoever reaches it first: a completed pass, an interception, a block.
function claimBall(g) {
  const b = g.ball;
  if (b.z > 1.9) return;
  let best = null;
  let bd = 99;
  for (const p of g.players) {
    if (p.stumble > 0.2 || (p.dive && p.dive.t < 0.4)) continue;
    if (b.dead != null && p.team !== b.dead) continue;
    if (p === b.kicker && b.flight && b.flight.t < 0.3) continue;
    const reach = p.role === 'GK' ? 1.5 : b.z > 1 ? 0.75 : 1.05;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < reach && d < bd) {
      bd = d;
      best = p;
    }
  }
  if (!best) return;
  const prevTeam = b.lastTouch?.team;
  passCompleted(g, best);
  if (g.move.team !== best.team) {
    resetMove(g, best.team);
    g.lostAt[1 - best.team] = g.time;
  }
  if (prevTeam != null && prevTeam !== best.team && b.flight && b.flight.kind !== 'shot' && b.flight.kind !== 'parry') g.lostAt[prevTeam] = g.time;
  if (b.kicker && b.kicker.team === best.team && b.kicker !== best) b.kicker.passesMade = (b.kicker.passesMade ?? 0) + 1;
  b.owner = best;
  b.lastTouch = best;
  b.flight = null;
  b.dead = null;
  g.save = null;
  best.hold = 0.18 + g.rand() * 0.25;
  best.carried = 0;
  best.think = 0.1;
  if (best.team === 0 && best.role !== 'GK') setHuman(g, best);
}

export { autoSwitch, claimBall };
