// The scoreboard and clock, the event feed, the GOAL banner, and the league ticker along the foot of
// the broadcast.

import { CLUBS } from '../look/clubsAndKits.js';
import { drawCrest } from '../look/clubCrests.js';
import { roundRect } from '../look/drawFootballer.js';
import { clockText, stoppageText, halfText } from '../match/matchClock.js';
import { FONT, panel, text } from './hudText.js';

// Top left: crests, short names, the score, the clock and the half.
export function drawScoreboard(ctx, game) {
  const [h, a] = game.teams;
  const x = 22;
  const y = 18;
  panel(ctx, x, y, 500, 84);
  drawCrest(ctx, h.club, x + 34, y + 30, 38);
  text(ctx, CLUBS[h.club].short, x + 62, y + 31, 30);
  ctx.fillStyle = '#f4f1e8';
  roundRect(ctx, x + 136, y + 9, 108, 44, 8);
  ctx.fill();
  text(ctx, `${h.score} – ${a.score}`, x + 190, y + 32, 34, '#0b1430', 'center', 900);
  text(ctx, CLUBS[a.club].short, x + 258, y + 31, 30);
  drawCrest(ctx, a.club, x + 346, y + 30, 38);
  ctx.fillStyle = '#ffd34a';
  roundRect(ctx, x + 378, y + 9, 112, 44, 8);
  ctx.fill();
  text(ctx, clockText(game.clock), x + 434, y + 32, 30, '#0b1430', 'center', 900);
  const st = stoppageText(game.clock);
  if (st) {
    ctx.fillStyle = '#e0303f';
    roundRect(ctx, x + 446, y + 52, 44, 26, 6);
    ctx.fill();
    text(ctx, st, x + 468, y + 66, 18, '#fff', 'center');
  }
  text(ctx, `${halfText(game.clock)} · ${game.ground.name.toUpperCase()} · ${game.ground.weather}`, x + 16, y + 68, 15, '#b9c6e4', 'left', 700);
}

// The feed under the scoreboard: presses won, saves, the woodwork, half time.
export function drawFeed(ctx, game) {
  const now = game.time;
  const items = game.events.filter((e) => now - e.t < 4.5).slice(-2);
  items.forEach((e, i) => {
    const y = 116 + i * 40;
    const club = CLUBS[game.teams[e.team].club];
    const msg = `${e.title}  ${e.detail}`;
    ctx.font = `800 18px ${FONT}`;
    const tw = ctx.measureText(msg).width + 40;
    panel(ctx, 22, y, tw, 34, 0.85);
    ctx.fillStyle = club.shirt;
    ctx.fillRect(22, y, 8, 34);
    text(ctx, e.title, 40, y + 17, 18, '#ffd34a');
    ctx.font = `800 18px ${FONT}`;
    const t1 = ctx.measureText(`${e.title}  `).width;
    text(ctx, e.detail, 40 + t1, y + 17, 18, '#fff', 'left', 700);
  });
}

// GOAL: a band across the screen in the scorer's colours, with how it was made.
export function drawGoalBanner(ctx, game, g) {
  const club = CLUBS[game.teams[g.team].club];
  const k = Math.min(1, (game.time - g.t) * 3);
  const y = 520;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = club.shirt;
  ctx.fillRect(0, y, 1280, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, y + 104, 1280, 46);
  ctx.fillStyle = club.sleeve === club.shirt ? '#ffffff' : club.sleeve;
  ctx.fillRect(0, y - 8, 1280, 8);
  ctx.fillRect(0, y + 150, 1280, 8);
  const ink = club.num;
  ctx.font = `italic 900 96px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillText('GOAL!', 646 - (1 - k) * 200, y + 58);
  ctx.fillStyle = ink;
  ctx.fillText('GOAL!', 640 - (1 - k) * 200, y + 52);
  drawCrest(ctx, game.teams[g.team].club, 300, y + 52, 70);
  drawCrest(ctx, game.teams[g.team].club, 980, y + 52, 70);
  text(ctx, `${g.minute}'  ${g.scorer.toUpperCase()}  ·  ${g.how}`, 640, y + 127, 24, '#fff', 'center', 900);
  ctx.restore();
}

// The league ticker along the foot of the broadcast: what this game holds, in one line.
export const LEAGUE_COUNTS = '6 CLUBS · 12 KITS · 3 GROUNDS · 3 WEATHERS · 11 v 11 · 3 PASS TYPES · 3 PRESS SETTINGS · STAMINA FOR ALL 22 · FULL-TIME STATS';

export function drawTicker(ctx, game) {
  const y = 764;
  ctx.fillStyle = 'rgba(6,10,24,0.92)';
  ctx.fillRect(0, y, 1280, 36);
  ctx.fillStyle = CLUBS[game.teams[0].club].shirt;
  ctx.fillRect(0, y, 1280, 3);
  ctx.fillStyle = '#ffd34a';
  ctx.fillRect(0, y + 3, 238, 33);
  text(ctx, 'DRIFTWOOD LEAGUE', 119, y + 20, 19, '#0b1430', 'center', 900);
  text(ctx, LEAGUE_COUNTS, 254, y + 20, 18, '#ffffff', 'left', 800);
}
