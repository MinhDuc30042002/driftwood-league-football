// Keyboard and mouse. WASD or arrows run, SHIFT sprints, SPACE passes or tackles, E plays a
// through ball, R a lob, F held and released shoots; a click passes to a teammate or into space,
// a right-click shoots at the spot; 1 2 3 set the press, Q switches man, P pauses, M mutes.

import { live, sel, sound, setHuman, nearestTo } from '../match/matchState.js';
import { secondHalf } from '../match/kickoffAndRestarts.js';
import { screenToPitch } from '../look/broadcastCamera.js';
import { passOptions, pickInDirection, playPass } from '../play/passingLanes.js';
import { tackle } from '../play/pressingTrap.js';
import { shoot, aimSpot } from '../play/shotThatRises.js';
import { MENU_ROWS, menuKey, changeMenu, startMatch, toMenu } from '../ui/matchdayMenu.js';

const canvas = document.getElementById('pitch');
export const keys = new Set();
export const mouse = { x: 640, y: 400, pitch: null, moved: 0 };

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
  if (e.code === 'KeyF' && live.game?.charge) releaseShot(live.game);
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
  const g = live.game;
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
  const g = live.game;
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

export { stickVector };
