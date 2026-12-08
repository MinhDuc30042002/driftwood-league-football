// One step of the match: the clock, who presses, every player's move, the ball in flight, who
// wins it, the lines it crosses; and the warm-up behind the matchday menu.

import { PITCH, followBall } from '../look/broadcastCamera.js';
import { stepBall, dribble, placeBall } from '../feel/ballPhysics.js';
import { crowdFollows } from '../feel/crowdReacts.js';
import { passOptions, pickInDirection } from '../play/passingLanes.js';
import { assignPressers, aiTackles } from '../play/pressingTrap.js';
import { resolveSave } from '../play/shotThatRises.js';
import { claimBall, autoSwitch } from '../play/possession.js';
import { tickClock } from './matchClock.js';
import { toPitch, runTo } from '../team/teamShape.js';
import { movePlayer } from '../team/playerMovement.js';
import { onLine, restartStep, secondHalf } from './kickoffAndRestarts.js';
import { goalAftermath } from './goalCelebration.js';
import { stickVector } from '../input/keyboardAndMouse.js';

function step(g, dt) {
  g.tick++;
  g.modeT += dt;
  if (g.mode === 'menu') {
    g.time += dt;
    idleRun(g, dt);
    crowdFollows(g.crowd, g, dt);
    return;
  }
  if (g.paused || g.mode === 'fulltime' || g.mode === 'halftime') {
    crowdFollows(g.crowd, g, dt);
    if (g.mode === 'halftime' && g.modeT > 6) secondHalf(g);
    return;
  }
  g.time += dt;
  if (g.mode === 'kickoff') {
    if (g.modeT > 1.1) {
      g.mode = 'play';
      g.modeT = 0;
    }
    followBall(g.cam, g.ball, dt);
    crowdFollows(g.crowd, g, dt);
    return;
  }
  if (g.mode === 'goal') {
    goalAftermath(g, dt);
    return;
  }
  if (g.mode === 'restart') {
    restartStep(g, dt);
    return;
  }
  const ev = tickClock(g.clock, dt);
  if (ev === 'halftime') {
    g.mode = 'halftime';
    g.modeT = 0;
    g.sound.whistle(2);
    return;
  }
  if (ev === 'fulltime') {
    g.mode = 'fulltime';
    g.modeT = 0;
    g.sound.whistle(3);
    return;
  }
  const b = g.ball;
  if (b.owner) {
    const st = g.stats[b.owner.team];
    st.possession += dt;
    const u = g.teams[b.owner.team].dir > 0 ? b.owner.x / PITCH.L : 1 - b.owner.x / PITCH.L;
    if (u > 0.66) st.finalThird += dt;
  }
  if (g.charge) g.charge.power = Math.min(1, g.charge.power + dt * 0.95);

  // Who presses: the side without the ball, or both sides' nearest man to a loose ball.
  if (b.owner && g.time < (g.kickoffGrace ?? 0)) {
    // Kick-off: the other side stays outside the centre circle until the ball has been played.
    for (const p of g.players) p.pressing = false;
  } else if (b.owner) {
    assignPressers(g, 1 - b.owner.team);
    for (const p of g.players) if (p.team === b.owner.team) p.pressing = false;
  } else {
    assignPressers(g, 0);
    assignPressers(g, 1);
  }
  autoSwitch(g, dt);
  for (const p of g.players) movePlayer(g, p, dt);
  aiTackles(g, dt);

  if (b.owner) {
    dribble(b, b.owner, dt);
    b.trail.length = 0;
  } else {
    const line = stepBall(b, dt);
    if (b.flight && b.flight.kind === 'shot' && g.shotPath && g.shotPath.length < 240) g.shotPath.push({ x: b.x, y: b.y, z: b.z });
    resolveSave(g);
    if (line) onLine(g, line);
    else claimBall(g);
  }
  g.humanHasBall = !!g.human && b.owner === g.human;
  if (g.humanHasBall && (g.tick % 6 === 0 || !g.lanes.length)) g.lanes = passOptions(g, g.human);
  if (g.humanHasBall) {
    const st = stickVector();
    g.pick = pickInDirection(g.lanes, g.human, st.x || st.y ? st.x : Math.cos(g.human.face), st.x || st.y ? st.y : Math.sin(g.human.face));
  } else {
    g.lanes = [];
    g.pick = null;
  }
  followBall(g.cam, b, dt);
  crowdFollows(g.crowd, g, dt);
}

// Menu backdrop: the two teams warm up on the pitch.
function idleShape(g) {
  for (const p of g.players) {
    const s = toPitch(g.teams[p.team], Math.min(p.home.u, 0.45), p.home.v);
    p.x = s.x;
    p.y = s.y;
  }
  placeBall(g.ball, PITCH.L / 2, PITCH.W / 2);
}

function idleRun(g, dt) {
  for (const p of g.players) {
    const s = toPitch(g.teams[p.team], Math.min(p.home.u, 0.45) + Math.sin(g.time * 0.3 + p.num) * 0.04, p.home.v + Math.cos(g.time * 0.25 + p.num * 2) * 0.05);
    runTo(p, s.x, s.y, false, dt, 0.5);
  }
  g.cam.x = 52.5 + Math.sin(g.time * 0.12) * 18;
}

export { step, idleShape, idleRun };
