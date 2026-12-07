// Kampung Kickoff — draw order: pitch, players, ball, crowd, HUD.
// One job: turn the whole game state into one readable frame.
import { BALL_R, CANVAS_W, GOAL_HALF, PALETTE, PITCH_CY } from './config.js';
import { drawPitch } from './pitch.js';
import { drawCrowd } from './crowd.js';
import { drawBanner, drawFullTime, drawHint, drawScoreboard, drawStamina, drawTitle } from './hud.js';
import { teamColour, teamDark, isTired } from './teams.js';

function drawPlayer(ctx, p, controlled, time) {
  const colour = teamColour(p.team);
  const dark = teamDark(p.team);
  // Shadow on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + p.r * 0.85, p.r * 0.95, p.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled player: white ring, arrow above, stamina ring below.
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.r - 16 + bob);
    ctx.lineTo(p.x - 7, p.y - p.r - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - p.r - 26 + bob);
    ctx.closePath();
    ctx.fill();
    // Stamina ring under the controlled player.
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.stamina > 25 ? '#7ee081' : '#ff6b6b';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
    ctx.stroke();
  }
  // Shirt circle with a darker rim, number, and a direction tick.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isTired(p) ? shade(colour) : colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * (p.r + 5), p.y + p.faceY * (p.r + 5));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  if (p.captain) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('C', p.x, p.y + p.r + 10);
  }
}

// A tired shirt reads dimmer so the eye can see stamina at a glance.
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.floor(((n >> 16) & 255) * 0.6);
  const g = Math.floor(((n >> 8) & 255) * 0.6);
  const b = Math.floor((n & 255) * 0.6);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawBall(ctx, ball) {
  // The trail: fading white dashes behind a travelling ball.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = (i / ball.trail.length) * 0.4;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_R * 0.45 * (i / ball.trail.length), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the ground and shrinks as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_R * shadowScale, BALL_R * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself grows as it rises, white with black patches.
  const lift = ball.z * 0.9;
  const r = BALL_R * (1 + ball.z / 260);
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(bx - r * 0.35, by - r * 0.3, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + r * 0.4, by + r * 0.35, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + r * 0.45, by - r * 0.45, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function renderFrame(ctx, game, time) {
  const { match, ball, players, crowd, controlled } = game;
  drawPitch(ctx);
  // Players, sorted so the lower ones draw over the higher ones.
  const sorted = [...players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, controlled && p.id === controlled.id, time);
  drawBall(ctx, ball);
  drawCrowd(ctx, crowd, time);
  drawScoreboard(ctx, match);
  drawStamina(ctx, controlled);
  drawHint(ctx, game.showHint);

  if (match.phase === 'title') {
    drawTitle(ctx, match.titleTimer);
  } else if (match.phase === 'goal') {
    const scorer = match.goalScorer;
    drawBanner(ctx, 'GOAL!', scorer ? scorer.name + ' scores for ' + (match.goalTeam === 'home' ? 'Kampung Kucing' : 'Pelabuhan Biru') : '', match.goalTeam === 'home' ? PALETTE.home : PALETTE.away);
  } else if (match.phase === 'end') {
    drawFullTime(ctx, match, players);
  }
  // A tiny "shot" tag never appears in normal play; shot modes set it for
  // their own frames through the banner text above.
}

export { CANVAS_W, GOAL_HALF, PITCH_CY };
