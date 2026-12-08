// The ball in three dimensions: it rolls, bounces, curls, rises and dips, rattles the woodwork,
// and tells the match when it crosses a line (goal, goal kick, corner or throw-in).

import { PITCH } from '../look/broadcastCamera.js';

const G = 9.81;
const ROLL_DECEL = 2.8; // m/s² on the grass
const AIR_DRAG = 0.012; // per metre of speed
const BOUNCE = 0.52;
const RADIUS = 0.11;

export function makeBall() {
  return { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, owner: null, lastTouch: null, kicker: null, trail: [], flight: null, dead: null, spinAngle: 0 };
}

export function placeBall(ball, x, y) {
  Object.assign(ball, { x, y, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, flight: null });
  ball.trail.length = 0;
}

// Strike the ball: a velocity along the pitch, a lift, a curl. The kind ('pass', 'through',
// 'shot', 'lob') decides how its trail is drawn.
export function strike(ball, kicker, vx, vy, vz, spin, kind) {
  ball.owner = null;
  ball.kicker = kicker;
  ball.lastTouch = kicker;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.spin = spin;
  ball.flight = { kind, from: { x: ball.x, y: ball.y }, t: 0, team: kicker.team, peak: 0 };
  ball.trail.length = 0;
}

// Steps the free ball and returns a line event: { type: 'goal'|'post'|'bar'|'byline'|'touch', ... }.
export function stepBall(ball, dt) {
  if (ball.owner) return null;
  const sp = Math.hypot(ball.vx, ball.vy);
  if (ball.z > RADIUS || ball.vz > 0) {
    ball.vz -= G * dt;
    const drag = 1 - AIR_DRAG * sp * dt;
    ball.vx *= drag;
    ball.vy *= drag;
    // Curl: spin bends the flight sideways, across the direction of travel.
    if (sp > 1) {
      ball.vx += (-ball.vy / sp) * ball.spin * dt;
      ball.vy += (ball.vx / sp) * ball.spin * dt;
    }
  } else if (sp > 0) {
    const nsp = Math.max(0, sp - ROLL_DECEL * dt - 0.004 * sp * sp * dt);
    ball.vx *= nsp / sp;
    ball.vy *= nsp / sp;
    ball.spin *= 1 - dt * 2;
  }
  const px = ball.x;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.spinAngle += sp * dt * 1.6;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 1.2 ? -ball.vz * BOUNCE : 0;
  }
  if (ball.flight) {
    ball.flight.t += dt;
    ball.flight.peak = Math.max(ball.flight.peak, ball.z);
  }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 26) ball.trail.shift();
  return lineCrossing(ball, px);
}

function lineCrossing(ball, px) {
  for (const gx of [0, PITCH.L]) {
    const crossed = (px - gx) * (ball.x - gx) <= 0 && px !== gx;
    if (!crossed) continue;
    const off = Math.abs(ball.y - PITCH.W / 2);
    if (off > PITCH.goalHalf - 0.12 && off < PITCH.goalHalf + 0.16 && ball.z < PITCH.barZ) {
      ball.x = gx + (px < gx ? -0.15 : 0.15);
      ball.vx *= -0.55;
      return { type: 'post', goalX: gx };
    }
    if (off < PITCH.goalHalf && ball.z > PITCH.barZ - 0.1 && ball.z < PITCH.barZ + 0.16) {
      ball.x = gx + (px < gx ? -0.15 : 0.15);
      ball.vx *= -0.5;
      ball.vz = -Math.abs(ball.vz) * 0.5;
      return { type: 'bar', goalX: gx };
    }
    if (off < PITCH.goalHalf && ball.z < PITCH.barZ) return { type: 'goal', goalX: gx };
    return { type: 'byline', goalX: gx };
  }
  if (ball.y < 0 || ball.y > PITCH.W) return { type: 'touch', side: ball.y < 0 ? 0 : PITCH.W };
  return null;
}

// Inside the net the ball is caught by the mesh: it slows hard and drops.
export function settleInNet(ball, goalX, dt) {
  const back = goalX === 0 ? -1.9 : PITCH.L + 1.9;
  ball.vx *= 1 - dt * 5;
  ball.vy *= 1 - dt * 5;
  if ((goalX === 0 && ball.x < back) || (goalX !== 0 && ball.x > back)) {
    ball.x = back;
    ball.vx = 0;
  }
  ball.vz -= G * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z = Math.max(0, ball.z + ball.vz * dt);
  if (ball.z === 0) ball.vz = 0;
}

// The carrier dribbles: the ball runs a touch ahead of the feet in the direction they face.
export function dribble(ball, p, dt) {
  const reach = 0.55 + Math.min(0.6, p.speed * 0.08);
  const tx = p.x + Math.cos(p.face) * reach;
  const ty = p.y + Math.sin(p.face) * reach;
  ball.vx = (tx - ball.x) / Math.max(dt, 0.016);
  ball.vy = (ty - ball.y) / Math.max(dt, 0.016);
  ball.x = tx;
  ball.y = ty;
  ball.z = 0;
  ball.vz = 0;
  ball.spinAngle += p.speed * dt * 1.6;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy, ball.vz);
}
