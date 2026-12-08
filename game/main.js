// Driftwood League Football: an 11-a-side soccer match on a TV broadcast. This file runs the
// loop: the match stepped 60 times a second, the broadcast painted about 30 times a second.

import './play/passingLanes.js';
import './play/pressingTrap.js';
import './play/shotThatRises.js';
import './play/staminaDrain.js';
import './feel/crowdReacts.js';
import './match/matchClock.js';
import { live, sel, STEP, newMatch, setHuman } from './match/matchState.js';
import { step, idleRun } from './match/matchStep.js';
import { setKickoff } from './match/kickoffAndRestarts.js';
import { paint } from './look/broadcastPaint.js';
import { toMenu } from './ui/matchdayMenu.js';
import './input/keyboardAndMouse.js';

const canvas = document.getElementById('pitch');
const query = new URLSearchParams(location.search);
const PAINT_GAP_MS = 30;

let last = performance.now();
let acc = 0;
let lastPaint = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    step(live.game, STEP);
    acc -= STEP;
  }
  if (now - lastPaint >= PAINT_GAP_MS) {
    lastPaint = now;
    const t0 = performance.now();
    paint(live.game);
    window.__paintMs = (window.__paintMs ?? 0) * 0.9 + (performance.now() - t0) * 0.1;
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

window.__game = () => live.game;
const shot = query.get('shot');
if (shot) {
  import('./photoMode.js').then((m) => {
    live.game = m.stageShot(shot, { newMatch, sel, setHuman, setKickoff, step, idle: idleRun, STEP, seed: Number(query.get('seed') ?? 1) });
    paint(live.game);
    window.__shotReady = true;
  });
} else {
  toMenu();
  requestAnimationFrame(frame);
}
