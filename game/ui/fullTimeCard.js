// The full-time card (final score, scorers and the match in numbers: possession, passes, longest
// move, shots, expected goals, presses won, distance run, legs left) and the half-time card.

import { CLUBS } from '../look/clubsAndKits.js';
import { drawCrest } from '../look/clubCrests.js';
import { roundRect } from '../look/drawFootballer.js';
import { teamStamina } from '../play/staminaDrain.js';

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

// The numbers both cards show, home and away side by side.
export function matchNumbers(game) {
  const [a, b] = game.stats;
  const pos = a.possession + b.possession || 1;
  const run = (t) => game.players.filter((p) => p.team === t).reduce((s, p) => s + p.distance, 0) / 1000;
  return [
    ['POSSESSION', `${Math.round((a.possession / pos) * 100)}%`, `${Math.round((b.possession / pos) * 100)}%`, a.possession / pos],
    ['PASSES COMPLETED', `${a.passes}/${a.passTries}`, `${b.passes}/${b.passTries}`, ratio(a.passes, b.passes)],
    ['LONGEST MOVE', `${a.longestMove} passes`, `${b.longestMove} passes`, ratio(a.longestMove, b.longestMove)],
    ['SHOTS (ON TARGET)', `${a.shots} (${a.onTarget})`, `${b.shots} (${b.onTarget})`, ratio(a.shots, b.shots)],
    ['EXPECTED GOALS', a.xg.toFixed(2), b.xg.toFixed(2), ratio(a.xg, b.xg)],
    ['PRESSES WON', `${a.pressesWon}`, `${b.pressesWon}`, ratio(a.pressesWon, b.pressesWon)],
    ['DISTANCE RUN', `${run(0).toFixed(1)} km`, `${run(1).toFixed(1)} km`, ratio(run(0), run(1))],
    ['LEGS LEFT', `${Math.round(teamStamina(game.players, 0) * 100)}%`, `${Math.round(teamStamina(game.players, 1) * 100)}%`, ratio(teamStamina(game.players, 0), teamStamina(game.players, 1))],
  ];
}

function ratio(a, b) {
  return a + b > 0 ? a / (a + b) : 0.5;
}

// The four numbers the full-time card shows large, one for each part of the game: the passing
// move, the shooting, the press and the legs. The card is read across a room (or as a thumbnail),
// so these get big type and a club-coloured bar; the other four sit in one small line under them.
const HEADLINE = [
  ['LONGEST MOVE', 'LONGEST PASSING MOVE', (v) => v.replace(' passes', '')],
  ['EXPECTED GOALS', 'EXPECTED GOALS (xG)', (v) => v],
  ['PRESSES WON', 'PRESSES WON', (v) => v],
  ['LEGS LEFT', 'LEGS LEFT · STAMINA', (v) => v],
];

// Full time: the final score, who scored when, and the match in numbers.
export function drawFullTime(ctx, game) {
  const ui = [];
  ctx.fillStyle = 'rgba(4,8,20,0.58)';
  ctx.fillRect(0, 0, 1280, 800);
  card(ctx, 60, 26, 1160, 748, 0.95);
  const [h, a] = game.teams;
  const awayShirt = game.kits[1].shirt;
  text(ctx, 'FULL TIME', 640, 88, 74, '#ffd34a', 'center', 900);
  drawCrest(ctx, h.club, 250, 214, 140);
  drawCrest(ctx, a.club, 1030, 214, 140);
  text(ctx, CLUBS[h.club].name.toUpperCase(), 250, 312, 26, '#fff', 'center', 900);
  text(ctx, CLUBS[a.club].name.toUpperCase(), 1030, 312, 26, '#fff', 'center', 900);
  ctx.fillStyle = '#f4f1e8';
  roundRect(ctx, 468, 146, 344, 140, 18);
  ctx.fill();
  text(ctx, `${h.score} – ${a.score}`, 640, 220, 116, '#0b1430', 'center', 900);
  // Scorers under the score, home on the left of centre and away on the right, three a side.
  [0, 1].forEach((t) => {
    const goals = game.goals.filter((g) => g.team === t).slice(0, 3);
    goals.forEach((g, i) => text(ctx, `${g.scorer} ${g.minute}'`, t ? 656 : 624, 310 + i * 22, 17, '#dfe6f5', t ? 'left' : 'right', 700));
  });
  const all = matchNumbers(game);
  HEADLINE.forEach(([key, label, short], i) => {
    const [, l, r, share] = all.find((row) => row[0] === key);
    const y = 404 + i * 76;
    text(ctx, label, 640, y, 26, '#9fb3da', 'center', 900);
    text(ctx, short(l), 120, y + 12, 54, '#fff', 'left', 900);
    text(ctx, short(r), 1160, y + 12, 54, '#fff', 'right', 900);
    const bx = 380;
    const bw = 520;
    ctx.fillStyle = CLUBS[h.club].shirt;
    ctx.fillRect(bx, y + 22, bw * share, 16);
    ctx.fillStyle = awayShirt;
    ctx.fillRect(bx + bw * share, y + 22, bw * (1 - share), 16);
    // A dark notch where the two shares meet, so a white away kit never reads as an empty bar.
    ctx.fillStyle = '#09101f';
    ctx.fillRect(bx + bw * share - 2, y + 18, 4, 24);
  });
  const rest = all.filter((row) => !HEADLINE.some(([key]) => key === row[0]));
  text(ctx, rest.map(([label, l, r]) => `${label} ${l} – ${r}`).join('   ·   '), 640, 700, 17, '#b9c6e4', 'center', 700);
  const motm = playerOfTheMatch(game);
  if (motm) text(ctx, `PLAYER OF THE MATCH  ${motm.num} ${motm.name.toUpperCase()} (${CLUBS[game.teams[motm.team].club].short})`, 640, 732, 24, '#ffd34a', 'center', 900);
  text(ctx, `${game.ground.name.toUpperCase()} · ${game.ground.weather} · ENTER rematch · M new fixture`, 640, 760, 15, '#8ea0c8', 'center', 700);
  ui.push({ key: 'rematch', x: 60, y: 26, w: 1160, h: 748 });
  return ui;
}

function playerOfTheMatch(game) {
  let best = null;
  let score = -1;
  for (const p of game.players) {
    const s = (game.goals.filter((g) => g.by === p).length * 3 + (p.passesMade ?? 0) * 0.05 + (p.wins ?? 0) * 0.4 + p.distance / 3000) * (game.teams[p.team].score >= game.teams[1 - p.team].score ? 1.2 : 1);
    if (s > score) {
      score = s;
      best = p;
    }
  }
  return best;
}

// Half time: the score and three numbers, then the teams change ends.
export function drawHalfTime(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.4)';
  ctx.fillRect(0, 0, 1280, 800);
  card(ctx, 340, 210, 600, 330, 0.92);
  const [h, a] = game.teams;
  text(ctx, 'HALF TIME', 640, 252, 36, '#ffd34a', 'center', 900);
  drawCrest(ctx, h.club, 470, 318, 64);
  drawCrest(ctx, a.club, 810, 318, 64);
  text(ctx, `${h.score} – ${a.score}`, 640, 318, 50, '#fff', 'center', 900);
  matchNumbers(game).filter((r) => ['POSSESSION', 'SHOTS (ON TARGET)', 'LEGS LEFT'].includes(r[0])).forEach(([label, l, r], i) => {
    const y = 392 + i * 36;
    text(ctx, l, 420, y, 20, '#fff', 'left', 900);
    text(ctx, label, 640, y, 15, '#9fb3da', 'center');
    text(ctx, r, 860, y, 20, '#fff', 'right', 900);
  });
  text(ctx, 'Legs recover 28% · teams change ends · ENTER to restart', 640, 510, 15, '#b9c6e4', 'center', 700);
}
