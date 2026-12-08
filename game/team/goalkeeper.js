// The goalkeeper: on the line between ball and goal, off it as the ball nears, out to claim a loose
// ball in his box, diving at a shot (the dive itself is set by shotThatRises), distributing.

import { PITCH } from '../look/broadcastCamera.js';
import { keeperSpot, runTo } from './teamShape.js';
import { aiOnBall } from './onTheBall.js';

function keeper(g, gk, dt) {
  const b = g.ball;
  if (gk.dive) {
    gk.dive.t += dt;
    const k = Math.min(1, dt * 7);
    gk.y += (gk.dive.y - gk.y) * k;
    gk.speed = 0;
    if (gk.dive.t > 1.1) gk.dive = null;
    return;
  }
  if (b.owner === gk) {
    gk.hold -= dt;
    if (gk.hold > 0.6) gk.hold = 0.6;
    if (gk.human) {
      if (g.idleT > 2.5) aiOnBall(g, gk, dt);
      return;
    }
    if (gk.hold <= 0) aiOnBall(g, gk, dt);
    return;
  }
  let spot = keeperSpot(g, gk);
  const ownGoal = g.teams[gk.team].dir > 0 ? 0 : PITCH.L;
  const inBox = Math.abs(b.x - ownGoal) < 16.5 && Math.abs(b.y - PITCH.W / 2) < 20;
  if (!b.owner && inBox && (!b.flight || b.flight.kind !== 'shot')) {
    const near = g.players.reduce((m, p) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(m.x - b.x, m.y - b.y) ? p : m));
    if (near === gk) spot = { x: b.x, y: b.y };
  }
  runTo(gk, spot.x, spot.y, Math.hypot(spot.x - gk.x, spot.y - gk.y) > 3, dt);
}

export { keeper };
