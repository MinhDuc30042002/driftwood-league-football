// The matchday menu: pick your club and the opponent (their kits shown on a player), the ground and
// its weather, the match length and your press, then kick off.

import { CLUBS, GROUNDS, pickKits } from '../look/clubsAndKits.js';
import { drawCrest } from '../look/clubCrests.js';
import { drawPlayer, roundRect } from '../look/drawFootballer.js';
import { LENGTHS } from '../match/matchClock.js';
import { PRESS_MODES } from '../play/pressingTrap.js';
import { live, sel, newMatch } from '../match/matchState.js';
import { setKickoff } from '../match/kickoffAndRestarts.js';
import { idleShape } from '../match/matchStep.js';
import { FORMATIONS } from '../team/teamShape.js';
import { LEAGUE_COUNTS } from './scoreboard.js';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function text(ctx, s, x, y, size, colour = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function card(ctx, x, y, w, h, a = 0.9) {
  ctx.fillStyle = `rgba(9,14,30,${a})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export const MENU_ROWS = ['home', 'away', 'ground', 'length', 'press', 'formation'];

// Matchday: two club cards with their kits on a player, then the ground, length and press rows.
export function drawMenu(ctx, game, sel) {
  const ui = [];
  ctx.fillStyle = 'rgba(4,8,20,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  text(ctx, 'DRIFTWOOD LEAGUE FOOTBALL', 640, 62, 46, '#ffd34a', 'center', 900);
  text(ctx, LEAGUE_COUNTS, 640, 104, 17, '#cfe0ff', 'center', 800);
  const sides = [
    { key: 'home', club: sel.home, label: 'YOU (HOME)', x: 150 },
    { key: 'away', club: sel.away, label: 'OPPONENT (AWAY)', x: 700 },
  ];
  sides.forEach((s, i) => {
    const on = sel.row === i;
    card(ctx, s.x, 140, 430, 290, on ? 0.95 : 0.82);
    if (on) {
      ctx.strokeStyle = '#ffd34a';
      ctx.lineWidth = 4;
      roundRect(ctx, s.x, 140, 430, 290, 16);
      ctx.stroke();
    }
    text(ctx, s.label, s.x + 215, 168, 18, '#9fb3da', 'center');
    drawCrest(ctx, s.club, s.x + 92, 270, 110);
    const c = CLUBS[s.club];
    text(ctx, c.name.split(' ')[0].toUpperCase(), s.x + 290, 212, 26, '#fff', 'center', 900);
    text(ctx, c.name.split(' ').slice(1).join(' ').toUpperCase(), s.x + 290, 244, 26, c.shirt, 'center', 900);
    const kit = game.menuKits[i];
    const cam = { w: 1280, h: 800, x: 0, F: 1, D: 1, H: 0, horizon: 0, sx: 0, sy: 0 };
    const fake = { x: 0, y: 0, num: [9, 10][i], role: 'MF', face: 0, speed: 3, run: game.time * 6, kickAnim: 0, stumble: 0, team: i, dive: null };
    const projectAt = (px, py, scale) => ({ ...cam, horizon: py, x: -((px - 640) / scale), F: scale * 4, D: 4, H: 0 });
    drawPlayer(ctx, projectAt(s.x + 300, 400, 34), fake, kit);
    text(ctx, kit.change ? 'CHANGE KIT' : 'HOME KIT', s.x + 290, 412, 14, '#9fb3da', 'center');
    arrows(ctx, ui, s.key, s.x + 24, s.x + 406, 300);
  });
  const rows = [
    { key: 'ground', label: 'GROUND', value: `${GROUNDS[sel.ground].name.toUpperCase()} — ${GROUNDS[sel.ground].weather}` },
    { key: 'length', label: 'MATCH', value: `${LENGTHS[sel.length].name} REAL TIME = 90 MINUTES` },
    { key: 'press', label: 'YOUR PRESS', value: `${PRESS_MODES[sel.press].name} — ${PRESS_MODES[sel.press].note}` },
    { key: 'formation', label: 'FORMATION', value: `${FORMATIONS[sel.formation].name} — ${['three up top, wide wingers', 'two banks of four, two strikers', 'three centre-backs, wing-backs'][sel.formation]}` },
  ];
  rows.forEach((r, i) => {
    const y = 446 + i * 54;
    const on = sel.row === i + 2;
    card(ctx, 150, y, 980, 46, on ? 0.95 : 0.8);
    if (on) {
      ctx.strokeStyle = '#ffd34a';
      ctx.lineWidth = 3;
      roundRect(ctx, 150, y, 980, 46, 16);
      ctx.stroke();
    }
    text(ctx, r.label, 180, y + 23, 20, '#9fb3da');
    text(ctx, r.value, 660, y + 23, 21, '#fff', 'center', 900);
    arrows(ctx, ui, r.key, 380, 1100, y + 23);
  });
  ctx.fillStyle = '#ffd34a';
  roundRect(ctx, 490, 672, 300, 56, 14);
  ctx.fill();
  text(ctx, 'KICK OFF  ⏎', 640, 701, 28, '#101522', 'center', 900);
  ui.push({ key: 'go', x: 490, y: 672, w: 300, h: 56 });
  text(ctx, '↑ ↓ choose · ← → change · ENTER or click to kick off · M mutes the stadium', 640, 756, 16, '#b9c6e4', 'center', 700);
  return ui;
}

function arrows(ctx, ui, key, xl, xr, y) {
  for (const [x, d, g] of [[xl, -1, '◀'], [xr, 1, '▶']]) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, x - 18, y - 18, 36, 36, 8);
    ctx.fill();
    text(ctx, g, x, y + 1, 18, '#ffd34a', 'center');
    ui.push({ key, d, x: x - 18, y: y - 18, w: 36, h: 36 });
  }
}

function menuKey(code) {
  if (code === 'ArrowUp' || code === 'KeyW') sel.row = (sel.row + MENU_ROWS.length - 1) % MENU_ROWS.length;
  if (code === 'ArrowDown' || code === 'KeyS') sel.row = (sel.row + 1) % MENU_ROWS.length;
  if (code === 'ArrowLeft' || code === 'KeyA') changeMenu(-1);
  if (code === 'ArrowRight' || code === 'KeyD') changeMenu(1);
  if (code === 'Enter' || code === 'Space') startMatch();
}

function changeMenu(d) {
  const key = MENU_ROWS[sel.row];
  const n = { home: CLUBS.length, away: CLUBS.length, ground: GROUNDS.length, length: 3, press: 3, formation: FORMATIONS.length }[key];
  sel[key] = (sel[key] + d + n) % n;
  if (sel.home === sel.away) sel[key] = (sel[key] + d + n) % n;
  live.game.menuKits = pickKits(sel.home, sel.away);
  live.game.ground = GROUNDS[sel.ground];
  live.game.teams[0].club = sel.home;
  live.game.teams[1].club = sel.away;
  live.game.kits = live.game.menuKits;
}

function toMenu() {
  live.game = newMatch(sel);
  live.game.mode = 'menu';
  idleShape(live.game);
}

function startMatch() {
  live.game = newMatch(sel);
  live.game.clock.running = true;
  setKickoff(live.game, 0);
}

export { menuKey, changeMenu, toMenu, startMatch };
