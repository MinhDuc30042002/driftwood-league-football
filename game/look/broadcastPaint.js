// Painting one frame of the broadcast, back to front: sky, pylons, the far stand and its crowd,
// boards, grass and markings, goals, every player and the ball by depth, then the graphics.

import { PITCH } from './broadcastCamera.js';
import { drawSky, drawFloodlights, drawBoards, drawFlags, drawWeather } from './stadiumAndWeather.js';
import { drawGrass, drawMarkings, drawGoal } from './pitchMarkings.js';
import { drawStand } from '../feel/crowdReacts.js';
import { CLUBS } from './clubsAndKits.js';
import { drawPlayer, drawBall, drawTrail } from './drawFootballer.js';
import { trapCount } from '../play/pressingTrap.js';
import { expectedGoal } from '../play/shotThatRises.js';
import { drawScoreboard, drawFeed, drawGoalBanner, drawTicker } from '../ui/scoreboard.js';
import { drawMoveMeter, drawPlayerCard } from '../ui/moveMeter.js';
import { drawRadar } from '../ui/radarMinimap.js';
import { drawLanes, drawShotMeter, drawControlTag, drawTrapTag, drawShotInFlight } from '../ui/passOdds.js';
import { drawControls } from '../ui/controlsStrip.js';
import { drawShotReplay } from '../ui/shotTelestrator.js';
import { drawMenu } from '../ui/matchdayMenu.js';
import { drawFullTime, drawHalfTime } from '../ui/fullTimeCard.js';
import { sel } from '../match/matchState.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');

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
  if (g.mode === 'goal') drawShotReplay(ctx, g);
  if (g.mode === 'play') drawShotInFlight(ctx, g);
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

export { paint };
