// Driftwood League Football: the match loop. Keyboard and mouse in, 22 players and a ball
// stepped 60 times a second, the broadcast painted about 30 times a second.

import { passOptions, pickInDirection, playPass, passCompleted, resetMove } from './passingLanes.js';
import { assignPressers, aiTackles, tackle, trapCount } from './pressingTrap.js';
import { shoot, resolveSave, expectedGoal, aimSpot } from './shotThatRises.js';
import { drainStamina, halfTimeRest, topSpeed } from './staminaDrain.js';
import { makeCrowd, crowdFollows, crowdErupts, gasp, drawStand, makeStadiumSound } from './crowdReacts.js';
import { makeClock, tickClock, minute } from './matchClock.js';
import { makeSquad, shapeSpot, runTo, steer, aiOnBall, keeperSpot, toPitch } from './teamShape.js';
import { makeBall, placeBall, stepBall, settleInNet, dribble } from './ballPhysics.js';
import { makeCamera, setLens, followBall, screenToPitch, PITCH } from './broadcastCamera.js';
import { drawSky, drawFloodlights, drawBoards, drawGrass, drawMarkings, drawGoal, drawFlags, drawWeather } from './pitchMarkings.js';
import { CLUBS, GROUNDS, pickKits, squadNames, drawPlayer, drawBall, drawTrail } from './kitsAndPlayers.js';
import { drawScoreboard, drawMoveMeter, drawPlayerCard, drawRadar, drawLanes, drawShotMeter, drawControlTag, drawTrapTag, drawFeed, drawGoalBanner, drawControls, drawTicker } from './scoreboard.js';
import { drawMenu, drawFullTime, drawHalfTime, MENU_ROWS } from './fullTimeCard.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const query = new URLSearchParams(location.search);
const STEP = 1 / 60;
const PAINT_GAP_MS = 30;

let game = null;
const sound = makeStadiumSound();
const keys = new Set();
const mouse = { x: 640, y: 400, pitch: null, moved: 0 };
const sel = { home: 0, away: 1, ground: 0, length: 1, press: 1, row: 0 };

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newStats() {
  return { finalThird: 0, possession: 0, passes: 0, passTries: 0, longestMove: 0, shots: 0, onTarget: 0, xg: 0, pressesWon: 0, saves: 0 };
}

function newMatch(s, seed = Date.now() % 100000) {
  const rand = mulberry32(seed);
  const g = {
    mode: 'menu', time: 0, tick: 0, rand, seed,
    teams: [
      { club: s.home, dir: 1, press: s.press, score: 0 },
      { club: s.away, dir: -1, press: 1, score: 0 },
    ],
    kits: pickKits(s.home, s.away),
    menuKits: pickKits(s.home, s.away),
    ground: GROUNDS[s.ground],
    clock: makeClock(s.length, rand),
    cam: makeCamera('match'),
    ball: makeBall(),
    stats: [newStats(), newStats()],
    move: { team: 0, passes: 0, metres: 0, switches: 0 },
    events: [],
    goals: [],
    lostAt: [-99, -99],
    human: null,
    humanHasBall: false,
    charge: null,
    save: null,
    lastShot: null,
    restart: null,
    netHit: null,
    modeT: 0,
    idleT: 0,
    lanes: [],
    pick: null,
    ui: [],
    sound,
  };
  g.players = [...makeSquad(0, squadNames(rand)), ...makeSquad(1, squadNames(rand))];
  g.crowd = makeCrowd(s.home, s.away, rand);
  g.crowd.gasp = (a) => gasp(g.crowd, a);
  g.feed = (title, team, detail) => g.events.push({ title, team, detail, t: g.time });
  return g;
}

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
  g.save = null;
  g.netHit = null;
  g.restart = null;
  g.charge = null;
  setHuman(g, kickTeam === 0 ? nine : nearestTo(g, 0, g.ball));
  g.sound.whistle(1);
}

function setHuman(g, p) {
  if (g.human) g.human.human = false;
  if (g.autopilot) p = null;
  g.human = p;
  if (p) p.human = true;
}

function nearestTo(g, team, at, except = null) {
  let best = null;
  let bd = 1e9;
  for (const p of g.players) {
    if (p.team !== team || p === except || p.role === 'GK') continue;
    const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

// ---- input -------------------------------------------------------------------------------

function stickVector() {
  let x = 0;
  let y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  return { x, y };
}

addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  sound.start();
  if (e.repeat) return;
  keys.add(e.code);
  onKey(e.code);
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyF' && game?.charge) releaseShot(game);
});
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * 1280;
  mouse.y = ((e.clientY - r.top) / r.height) * 800;
  mouse.moved = performance.now();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  sound.start();
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * 1280;
  mouse.y = ((e.clientY - r.top) / r.height) * 800;
  onClick(e.button);
});

function onKey(code) {
  const g = game;
  if (code === 'KeyM' && g.mode !== 'fulltime') {
    sound.toggle();
    return;
  }
  if (g.mode === 'menu') return menuKey(code);
  if (g.mode === 'fulltime') {
    if (code === 'Enter') startMatch();
    if (code === 'KeyM') toMenu();
    return;
  }
  if (g.mode === 'halftime') {
    if (code === 'Enter') secondHalf(g);
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    g.paused = !g.paused;
    return;
  }
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    g.teams[0].press = Number(code.slice(-1)) - 1;
    g.feed(`PRESS: ${['HOLD', 'PRESS', 'TRAP'][g.teams[0].press]}`, 0, ['one man goes, the rest hold shape', 'two men: ball and cover shadow', 'three men and a high line: legs drain ×1.55'][g.teams[0].press]);
    return;
  }
  if (g.mode !== 'play') return;
  const h = g.human;
  if (!h) return;
  const mine = g.ball.owner === h;
  if (code === 'Space') {
    if (mine) humanPass(g, h, 'pass');
    else tackle(g, h, false);
  } else if (code === 'KeyE') {
    if (mine) humanPass(g, h, 'through');
    else switchMan(g);
  } else if (code === 'KeyR') {
    if (mine) humanPass(g, h, 'lob');
  } else if (code === 'KeyF') {
    if (mine) g.charge = { power: 0 };
    else slide(g, h);
  } else if (code === 'KeyQ') {
    switchMan(g);
  }
}

function onClick(button) {
  const g = game;
  if (g.mode === 'menu') {
    const hit = g.ui.find((u) => mouse.x >= u.x && mouse.x <= u.x + u.w && mouse.y >= u.y && mouse.y <= u.y + u.h);
    if (!hit) return;
    if (hit.key === 'go') return startMatch();
    sel.row = MENU_ROWS.indexOf(hit.key);
    changeMenu(hit.d);
    return;
  }
  if (g.mode === 'fulltime') return startMatch();
  if (g.mode === 'halftime') return secondHalf(g);
  if (g.mode !== 'play' || !g.human) return;
  const spot = screenToPitch(g.cam, mouse.x, mouse.y);
  if (!spot) return;
  const h = g.human;
  if (g.ball.owner === h) {
    if (button === 2) {
      const d = Math.hypot(spot.x - h.x, spot.y - h.y);
      shoot(g, h, Math.max(0.3, Math.min(0.88, d / 34)), aimSpot(g, h, spot.y));
      return;
    }
    // A teammate near the click gets it into his run; otherwise the ball goes into that space.
    const mate = g.players.filter((p) => p.team === 0 && p !== h).sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y))[0];
    if (mate && Math.hypot(mate.x - spot.x, mate.y - spot.y) < 6) {
      const opt = passOptions(g, h).find((o) => o.m === mate);
      playPass(g, h, opt ? opt.spot : { x: mate.x, y: mate.y }, opt ? opt.kind : 'pass');
      g.ball.flight.receiver = mate;
      setHuman(g, mate);
    } else {
      playPass(g, h, spot, Math.hypot(spot.x - h.x, spot.y - h.y) > 34 ? 'lob' : 'through');
      const runner = nearestTo(g, 0, spot, h);
      if (runner) {
        g.ball.flight.receiver = runner;
        setHuman(g, runner);
      }
    }
  } else {
    const man = nearestTo(g, 0, spot);
    if (man) setHuman(g, man);
  }
}

function humanPass(g, h, kind) {
  const st = stickVector();
  const ax = st.x || st.y ? st.x : Math.cos(h.face);
  const ay = st.x || st.y ? st.y : Math.sin(h.face);
  const opts = passOptions(g, h);
  let pick = pickInDirection(opts, h, ax, ay);
  if (kind === 'through') {
    const runners = opts.filter((o) => (o.m.x - h.x) * g.teams[0].dir > 0);
    pick = pickInDirection(runners, h, ax, ay) ?? pick;
  }
  if (!pick) {
    const spot = { x: h.x + ax * 16, y: h.y + ay * 16 };
    playPass(g, h, spot, kind === 'lob' ? 'lob' : 'pass');
    return;
  }
  const spot = kind === 'through' ? { x: pick.spot.x + g.teams[0].dir * 5.5, y: pick.spot.y } : pick.spot;
  playPass(g, h, spot, kind === 'pass' ? pick.kind : kind);
  g.ball.flight.receiver = pick.m;
  setHuman(g, pick.m);
}

function releaseShot(g) {
  const h = g.human;
  const power = g.charge.power;
  g.charge = null;
  if (!h || g.ball.owner !== h) return;
  const aimY = performance.now() - mouse.moved < 1500 ? screenToPitch(g.cam, mouse.x, mouse.y)?.y : null;
  shoot(g, h, Math.max(0.15, power), aimSpot(g, h, aimY));
}

function slide(g, h) {
  h.speed = Math.max(h.speed, 6.5);
  if (!tackle(g, h, true)) h.stumble = 1.0;
}

function switchMan(g) {
  const next = nearestTo(g, 0, g.ball, g.human);
  if (next) setHuman(g, next);
}

// ---- menu ------------------------------------------------------------------------------

function menuKey(code) {
  if (code === 'ArrowUp' || code === 'KeyW') sel.row = (sel.row + MENU_ROWS.length - 1) % MENU_ROWS.length;
  if (code === 'ArrowDown' || code === 'KeyS') sel.row = (sel.row + 1) % MENU_ROWS.length;
  if (code === 'ArrowLeft' || code === 'KeyA') changeMenu(-1);
  if (code === 'ArrowRight' || code === 'KeyD') changeMenu(1);
  if (code === 'Enter' || code === 'Space') startMatch();
}

function changeMenu(d) {
  const key = MENU_ROWS[sel.row];
  const n = { home: CLUBS.length, away: CLUBS.length, ground: GROUNDS.length, length: 3, press: 3 }[key];
  sel[key] = (sel[key] + d + n) % n;
  if (sel.home === sel.away) sel[key] = (sel[key] + d + n) % n;
  game.menuKits = pickKits(sel.home, sel.away);
  game.ground = GROUNDS[sel.ground];
  game.teams[0].club = sel.home;
  game.teams[1].club = sel.away;
  game.kits = game.menuKits;
}

function toMenu() {
  game = newMatch(sel);
  game.mode = 'menu';
  idleShape(game);
}

function startMatch() {
  game = newMatch(sel);
  game.clock.running = true;
  setKickoff(game, 0);
}

function secondHalf(g) {
  for (const t of g.teams) t.dir *= -1;
  halfTimeRest(g.players);
  g.clock.running = true;
  setKickoff(g, 1);
}

// ---- the match step ------------------------------------------------------------------------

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
  if (b.owner) {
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

// ---- painting -----------------------------------------------------------------------------

function paint(g) {
  const cam = g.cam;
  const ground = g.ground;
  ctx.clearRect(0, 0, 1280, 800);
  drawSky(ctx, cam, ground);
  drawFloodlights(ctx, cam, ground);
  drawStand(ctx, cam, g.crowd, ground, g);
  drawBoards(ctx, cam, ground);
  drawGrass(ctx, cam, ground);
  drawMarkings(ctx, cam, ground);
  drawFlags(ctx, cam, CLUBS[g.teams[0].club].shirt, g.time);
  const bulge = (gx) => (g.netHit && g.netHit.gx === gx ? Math.max(0, 1 - (g.time - g.netHit.t) / 2.5) * Math.abs(Math.cos((g.time - g.netHit.t) * 5)) + (g.mode === 'goal' ? 0.25 : 0) : 0);
  for (const gx of [0, PITCH.L]) drawGoal(ctx, cam, gx, bulge(gx), g.netHit?.y, g.netHit?.z);
  const sprites = g.players.map((p) => ({ y: p.y, p }));
  sprites.push({ y: g.ball.y - 0.05, ball: true });
  sprites.sort((a, b) => b.y - a.y);
  const night = ground.night;
  for (const s of sprites) {
    if (s.ball) {
      drawTrail(ctx, cam, g.ball);
      drawBall(ctx, cam, g.ball, { night });
    } else {
      const p = s.p;
      const ring = p.human ? '#ffe34d' : p.pressing && p.team === 1 && g.mode === 'play' ? 'rgba(255,90,90,0.8)' : null;
      drawPlayer(ctx, cam, p, g.kits[p.team], { ring, night });
    }
  }
  if (g.mode === 'menu') {
    g.ui = drawMenu(ctx, g, sel);
    return;
  }
  const h = g.human;
  if (g.humanHasBall && g.mode === 'play') drawLanes(ctx, g, h, g.lanes, g.pick);
  if (h && g.mode !== 'goal') drawControlTag(ctx, g, h);
  const carrier = g.ball.owner;
  if (carrier && g.mode === 'play') drawTrapTag(ctx, g, carrier, trapCount(g, carrier));
  if (g.charge && h) drawShotMeter(ctx, g, h, g.charge.power, expectedGoal(g, h));
  drawWeather(ctx, cam, ground, g.time);
  drawScoreboard(ctx, g);
  drawMoveMeter(ctx, g);
  if (g.mode === 'goal' && g.lastGoal) drawGoalBanner(ctx, g, g.lastGoal);
  else {
    drawPlayerCard(ctx, g, h);
    drawRadar(ctx, g);
    drawControls(ctx, g);
  }
  drawFeed(ctx, g);
  drawTicker(ctx, g);
  if (g.mode === 'halftime') drawHalfTime(ctx, g);
  if (g.mode === 'fulltime') g.ui = drawFullTime(ctx, g);
  if (g.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#fff';
    ctx.font = '900 48px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED · P to play on', 640, 400);
  }
}

// ---- loop ---------------------------------------------------------------------------------

let last = performance.now();
let acc = 0;
let lastPaint = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    step(game, STEP);
    acc -= STEP;
  }
  if (now - lastPaint >= PAINT_GAP_MS) {
    lastPaint = now;
    paint(game);
  }
  requestAnimationFrame(frame);
}

function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 800);
  canvas.style.width = `${1280 * k}px`;
  canvas.style.height = `${800 * k}px`;
}
addEventListener('resize', fit);
fit();

window.__game = () => game;
const shot = query.get('shot');
if (shot) {
  import('./photoMode.js').then((m) => {
    game = m.stageShot(shot, { newMatch, sel, setHuman, setKickoff, step, idle: idleRun, STEP, seed: Number(query.get('seed') ?? 1) });
    paint(game);
    window.__shotReady = true;
  });
} else {
  toMenu();
  requestAnimationFrame(frame);
}
