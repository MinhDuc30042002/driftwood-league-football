// Every player's move each step: the keeper, the man the human controls, the man on the ball,
// the receiver running onto a pass, the pressers, and the rest holding the team's shape.

import { drainStamina, topSpeed } from '../play/staminaDrain.js';
import { shapeSpot, runTo, steer } from './teamShape.js';
import { aiOnBall } from './onTheBall.js';
import { keeper } from './goalkeeper.js';
import { keys, stickVector } from '../input/keyboardAndMouse.js';

function movePlayer(g, p, dt) {
  const b = g.ball;
  p.dir = g.teams[p.team].dir;
  if (p.kickAnim > 0) p.kickAnim -= dt;
  if (p.stumble > 0) {
    p.stumble -= dt;
    steer(p, p.face, 0, dt);
    drainStamina(p, dt * legClock(g), g.teams[p.team].press);
    return;
  }
  if (p.role === 'GK') {
    keeper(g, p, dt);
  } else if (p.human) {
    humanMove(g, p, dt);
  } else if (b.owner === p) {
    p.hold -= dt;
    aiOnBall(g, p, dt);
  } else if (b.flight && b.flight.receiver === p && !b.owner) {
    runTo(p, b.flight.to?.x ?? b.x, b.flight.to?.y ?? b.y, true, dt);
  } else if (p.pressing && p.pressSpot) {
    runTo(p, p.pressSpot.x, p.pressSpot.y, true, dt);
  } else {
    const s = shapeSpot(g, p);
    const far = Math.hypot(s.x - p.x, s.y - p.y);
    runTo(p, s.x, s.y, far > 9 || p.runningBehind, dt, far < 3 ? 0.6 : 1);
  }
  drainStamina(p, dt * legClock(g), g.teams[p.team].press);
}

// Legs tire per minute of the match, so a 4-minute and a 10-minute match end equally tired.
function legClock(g) {
  return g.clock.rate / 15;
}

function humanMove(g, p, dt) {
  const st = stickVector();
  const b = g.ball;
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (st.x || st.y) {
    g.idleT = 0;
    const carrying = b.owner === p;
    steer(p, Math.atan2(st.y, st.x), topSpeed(p, sprint) * (carrying ? 0.9 : 1), dt);
    p.sprinting = sprint && p.speed > 5.6;
    return;
  }
  g.idleT += dt;
  if (b.owner === p) {
    steer(p, p.face, 0, dt);
    return;
  }
  // Hands off the keys: the man runs the team's plan (onto a pass, into the press, back to shape).
  if (b.flight && b.flight.receiver === p) runTo(p, b.flight.to?.x ?? b.x, b.flight.to?.y ?? b.y, true, dt);
  else if (p.pressing && p.pressSpot && g.idleT > 0.6) runTo(p, p.pressSpot.x, p.pressSpot.y, true, dt);
  else if (g.idleT > 1.2) {
    const s = shapeSpot(g, p);
    runTo(p, s.x, s.y, false, dt, 0.8);
  } else steer(p, p.face, 0, dt);
}

export { movePlayer };
