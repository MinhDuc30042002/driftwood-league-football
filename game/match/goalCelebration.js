// A goal: the score, the scorer and how the goal was made (passes in the move, how high the shot
// rose, its xG), the net bulging, the gantry shaking, the scorer wheeling away to his fans.

import { PITCH, followBall } from '../look/broadcastCamera.js';
import { settleInNet } from '../feel/ballPhysics.js';
import { crowdErupts, crowdFollows } from '../feel/crowdReacts.js';
import { runTo } from '../team/teamShape.js';
import { minute } from './matchClock.js';
import { setKickoff } from './kickoffAndRestarts.js';

function scoreGoal(g, team, goalX) {
  const b = g.ball;
  const scorerP = b.lastTouch;
  const own = scorerP && scorerP.team !== team;
  g.teams[team].score++;
  const shot = g.lastShot && g.time - g.lastShot.t < 4 ? g.lastShot : null;
  const passes = g.move.team === team ? g.move.passes : 0;
  const how = own
    ? 'OWN GOAL'
    : `${passes ? `${passes}-PASS MOVE` : 'SOLO RUN'}${shot ? ` · SHOT ROSE ${Math.max(shot.rise, b.flight?.peak ?? 0).toFixed(1)} m · xG ${shot.xg.toFixed(2)}` : ''}`;
  const goal = { team, scorer: scorerP ? `${scorerP.name}${own ? ' (OG)' : ''}` : 'Unknown', by: scorerP, minute: minute(g.clock), how, t: g.time };
  g.goals.push(goal);
  g.lastGoal = goal;
  g.netHit = { gx: goalX, y: b.y, z: Math.min(2.2, Math.max(0.3, b.z)), t: g.time };
  crowdErupts(g.crowd, team);
  g.cam.shake = 1;
  g.sound.roar();
  g.mode = 'goal';
  g.modeT = 0;
}

function goalAftermath(g, dt) {
  settleInNet(g.ball, g.netHit.gx, dt);
  const team = g.lastGoal.team;
  const scorer = g.lastGoal.by;
  for (const p of g.players) {
    if (p === scorer && p.team === team) {
      runTo(p, p.x - g.teams[team].dir * 8, p.y < PITCH.W / 2 ? 2 : PITCH.W - 2, true, dt);
    } else if (p.team === team && p.role !== 'GK' && scorer) runTo(p, scorer.x, scorer.y + (p.num % 3) - 1, true, dt, 0.8);
    else runTo(p, p.x, p.y, false, dt);
  }
  followBall(g.cam, { ...g.ball, owner: null, vx: 0, x: scorer ? scorer.x : g.ball.x }, dt);
  crowdFollows(g.crowd, g, dt);
  if (g.modeT > 4.2) setKickoff(g, 1 - team);
}

export { scoreGoal, goalAftermath };
