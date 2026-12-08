// Kick-offs, half time, and the ball going out: throw-ins, corners and goal kicks, with the taker
// walking to the ball and the rest taking up their spots before play goes live again.

import { PITCH, followBall } from '../look/broadcastCamera.js';
import { placeBall } from '../feel/ballPhysics.js';
import { crowdFollows, gasp } from '../feel/crowdReacts.js';
import { resetMove, playPass } from '../play/passingLanes.js';
import { halfTimeRest } from '../play/staminaDrain.js';
import { toPitch, shapeSpot, runTo } from '../team/teamShape.js';
import { keeper } from '../team/goalkeeper.js';
import { CLUBS } from '../look/clubsAndKits.js';
import { setHuman, nearestTo } from './matchState.js';
import { scoreGoal } from './goalCelebration.js';

// Kick-off: both sides in their own half, the kicking side's 9 and 10 on the centre spot.
function setKickoff(g, kickTeam) {
  for (const p of g.players) {
    const team = g.teams[p.team];
    const u = Math.min(p.home.u * 0.92, 0.46);
    const spot = toPitch(team, u, p.home.v);
    p.x = spot.x;
    p.y = spot.y;
    p.vx = p.vy = p.speed = 0;
    p.face = team.dir > 0 ? 0 : Math.PI;
    p.dive = null;
    p.stumble = 0;
    p.pressing = false;
  }
  const kt = g.teams[kickTeam];
  const nine = g.players.find((p) => p.team === kickTeam && p.num === 9);
  const ten = g.players.find((p) => p.team === kickTeam && p.num === 10);
  nine.x = PITCH.L / 2 - kt.dir * 0.4;
  nine.y = PITCH.W / 2;
  ten.x = PITCH.L / 2 - kt.dir * 1.5;
  ten.y = PITCH.W / 2 + 6;
  placeBall(g.ball, PITCH.L / 2, PITCH.W / 2);
  g.ball.owner = nine;
  g.ball.lastTouch = nine;
  nine.hold = 0.5;
  resetMove(g, kickTeam);
  g.mode = 'kickoff';
  g.modeT = 0;
  g.kickoffGrace = g.time + 2.6;
  g.save = null;
  g.netHit = null;
  g.restart = null;
  g.charge = null;
  setHuman(g, kickTeam === 0 ? nine : nearestTo(g, 0, g.ball));
  g.sound.whistle(1);
}

function secondHalf(g) {
  for (const t of g.teams) t.dir *= -1;
  halfTimeRest(g.players);
  g.clock.running = true;
  setKickoff(g, 1);
}

// The ball crossed a line: goal, woodwork, goal kick, corner or throw-in.
function onLine(g, line) {
  const b = g.ball;
  if (line.type === 'post' || line.type === 'bar') {
    g.feed(line.type === 'post' ? 'OFF THE POST!' : 'OFF THE BAR!', b.lastTouch?.team ?? 0, `${b.lastTouch?.short ?? ''} so close`);
    gasp(g.crowd, 1);
    g.sound.post();
    return;
  }
  if (line.type === 'goal') {
    const team = g.teams[0].dir > 0 === (line.goalX === PITCH.L) ? 0 : 1;
    scoreGoal(g, team, line.goalX);
    return;
  }
  const last = b.lastTouch?.team ?? 0;
  if (line.type === 'touch') {
    gasp(g.crowd, 0.2);
    beginRestart(g, 'THROW-IN', 1 - last, Math.max(1, Math.min(PITCH.L - 1, b.x)), line.side === 0 ? 0.4 : PITCH.W - 0.4);
    return;
  }
  // Over the byline: a corner if the defenders put it there, a goal kick if the attackers did.
  const defending = g.teams[0].dir > 0 === (line.goalX === PITCH.L) ? 1 : 0;
  if (Math.abs(b.y - PITCH.W / 2) < 9) gasp(g.crowd, 0.9);
  if (last === defending) {
    const cy = b.y < PITCH.W / 2 ? 0.6 : PITCH.W - 0.6;
    beginRestart(g, 'CORNER', 1 - defending, line.goalX === 0 ? 0.6 : PITCH.L - 0.6, cy);
  } else {
    beginRestart(g, 'GOAL KICK', defending, line.goalX === 0 ? 5.5 : PITCH.L - 5.5, PITCH.W / 2 + (b.y < PITCH.W / 2 ? -4 : 4));
  }
}

function beginRestart(g, kind, team, x, y) {
  const b = g.ball;
  placeBall(b, x, y);
  b.dead = team;
  b.owner = null;
  g.save = null;
  const taker = kind === 'GOAL KICK' ? g.players.find((p) => p.team === team && p.role === 'GK') : nearestTo(g, team, { x, y });
  g.restart = { kind, team, x, y, taker };
  g.mode = 'restart';
  g.modeT = 0;
  resetMove(g, team);
  if (team === 0 && kind !== 'GOAL KICK') setHuman(g, taker);
  g.feed(kind, team, `to ${CLUBS[g.teams[team].club].short}`);
}

// The taker walks to the ball, the others take up their spots, then it is live again.
function restartStep(g, dt) {
  const r = g.restart;
  const t = r.taker;
  const off = g.teams[r.team].dir;
  runTo(t, r.x - off * 0.6, r.y + (r.y < 1 ? -0.4 : r.y > PITCH.W - 1 ? 0.4 : 0), true, dt);
  for (const p of g.players) {
    if (p === t) continue;
    if (p.role === 'GK') keeper(g, p, dt);
    else {
      const s = shapeSpot(g, p);
      if (r.kind === 'CORNER' && p.team === r.team && p.role !== 'DF') {
        const gx = off > 0 ? PITCH.L : 0;
        s.x = gx - off * (6 + (p.num % 5) * 2);
        s.y = PITCH.W / 2 + ((p.num % 3) - 1) * 6;
      }
      runTo(p, s.x, s.y, false, dt);
    }
  }
  followBall(g.cam, g.ball, dt);
  crowdFollows(g.crowd, g, dt);
  if (g.modeT > 1.3 && Math.hypot(t.x - r.x, t.y - r.y) < 1.4) {
    g.mode = 'play';
    g.ball.owner = t;
    g.ball.lastTouch = t;
    g.ball.dead = null;
    t.hold = r.kind === 'CORNER' ? 0.2 : 0.35;
    t.face = Math.atan2(PITCH.W / 2 - t.y, (off > 0 ? PITCH.L : 0) - t.x);
    if (r.kind === 'CORNER' && !t.human) {
      const box = g.players.filter((p) => p.team === r.team && p !== t && Math.abs(p.x - r.x) < 16);
      const target = box[Math.floor(g.rand() * box.length)];
      if (target) {
        playPass(g, t, { x: target.x, y: target.y }, 'lob');
        g.ball.flight.receiver = target;
      }
    }
  }
}

export { setKickoff, secondHalf, onLine, restartStep };
