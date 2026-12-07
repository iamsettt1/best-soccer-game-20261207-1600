// Kampung Kickoff — draw order: pitch, players, ball, crowd, HUD.
// One job: turn the whole game state into one readable frame.
import { BALL_R, CANVAS_W, GOAL_HALF, PALETTE, PITCH_CY } from './config.js';
import { drawPitch } from './pitch.js';
import { drawCrowd } from './crowd.js';
import { drawBanner, drawFullTime, drawHint, drawScoreboard, drawStamina, drawTitle } from './hud.js';
import { teamColour, teamDark, isTired } from './teams.js';

// Skin tones and hair colours, picked deterministically from the player id
// so the same player always looks the same in every frame and every run.
const SKINS = ['#e8b98a', '#c98d5f', '#8d5a3b', '#f0c8a0', '#a06a42'];
const HAIRS = ['#1c1c22', '#3a2a1a', '#6b4a2a', '#101010', '#4a2c14'];

function hashId(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function drawPlayer(ctx, p, controlled, time) {
  const colour = teamColour(p.team);
  const dark = teamDark(p.team);
  const h = hashId(p.id);
  const skin = SKINS[h % SKINS.length];
  const hair = HAIRS[(h >> 3) % HAIRS.length];
  const r = p.r;
  // Facing frame: forward and sideways unit vectors.
  const fx = p.faceX;
  const fy = p.faceY;
  const px = -fy;
  const py = fx;
  // Run cycle: the legs swing with speed, so a sprinting player reads as
  // running and a standing one as planted. Phase is per-player so the
  // squad never marches in lockstep.
  const speed = Math.hypot(p.vx, p.vy);
  const phase = time * (5 + speed / 22) + (h % 100) / 100 * Math.PI * 2;
  const swing = Math.sin(phase) * r * 0.5 * Math.min(1, 0.15 + speed / 130);

  // Soft shadow ellipse on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.95, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Controlled player: white ring, arrow above, stamina ring below.
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 16 + bob);
    ctx.lineTo(p.x - 7, p.y - r - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - r - 26 + bob);
    ctx.closePath();
    ctx.fill();
    // Stamina ring under the controlled player.
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.stamina > 25 ? '#7ee081' : '#ff6b6b';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 9, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
    ctx.stroke();
  }

  // Boots: two dark boots trailing behind the torso, swinging in opposite
  // phases of the run cycle, with a pale sole line so they read as feet.
  for (const side of [-1, 1]) {
    const legSwing = side < 0 ? swing : -swing;
    const bx = p.x - fx * r * 0.45 + px * side * r * 0.62 + fx * legSwing;
    const by = p.y - fy * r * 0.45 + py * side * r * 0.62 + fy * legSwing;
    const ang = Math.atan2(fy, fx);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.fillStyle = '#20222c';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.48, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.22);
    ctx.lineTo(r * 0.3, r * 0.22);
    ctx.stroke();
    ctx.restore();
  }

  // Torso: the kit shirt, a circle with a darker rim and a white chest band,
  // with the shirt number readable in the middle.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isTired(p) ? shade(colour) : colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Chest band: a pale stripe across the shirt, above the number.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x - px * r - fx * r * 0.45, p.y - py * r - fy * r * 0.45);
  ctx.lineTo(p.x + px * r - fx * r * 0.45, p.y + py * r - fy * r * 0.45);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x + fx * r * 0.12, p.y + fy * r * 0.12 + 1);

  // Head: a skin-tone circle just ahead of the torso, with hair on the far
  // side and a direction tick past it, so the figure reads as a little
  // footballer facing the way it runs.
  const hx = p.x + fx * r * 0.92;
  const hy = p.y + fy * r * 0.92;
  const hr = r * 0.52;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.fill();
  // Hair: a cap on the back half of the head, away from the facing side.
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(hx - fx * hr * 0.25, hy - fy * hr * 0.25, hr * 0.92, Math.atan2(fy, fx) + Math.PI * 0.55, Math.atan2(fy, fx) + Math.PI * 1.45);
  ctx.lineTo(hx, hy);
  ctx.closePath();
  ctx.fill();
  // Direction tick from the head outward.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hx + fx * hr * 0.7, hy + fy * hr * 0.7);
  ctx.lineTo(hx + fx * (hr + 7), hy + fy * (hr + 7));
  ctx.stroke();
  if (p.captain) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('C', p.x, p.y + r + 11);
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

// One pentagon patch of the classic ball, centred at (cx, cy) with radius pr
// and rotated by `rot` so the pattern turns as the ball rolls.
function pentagon(ctx, cx, cy, pr, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * pr;
    const y = cy + Math.sin(a) * pr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawBall(ctx, ball) {
  // The trail: a fading comet of white dots behind a travelling ball, so
  // speed reads at a glance even in a still frame.
  const n = ball.trail.length;
  if (n > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
    for (let i = 1; i < n; i++) ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const t = ball.trail[i];
    const f = i / n;
    ctx.fillStyle = 'rgba(255,255,255,' + (f * 0.5).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL_R * 0.7 * f + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the ground and shrinks as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_R * shadowScale, BALL_R * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself grows as it rises: white with black pentagon patches,
  // the centre patch turning with the ball's spin so it reads as rolling.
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
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#1c1c22';
  const rot = ball.spin || 0;
  pentagon(ctx, bx, by, r * 0.46, rot);
  // Rim patches, half-clipped by the ball's edge so the pattern wraps.
  for (let k = 0; k < 5; k++) {
    const a = rot * 0.6 + (k / 5) * Math.PI * 2;
    pentagon(ctx, bx + Math.cos(a) * r * 1.05, by + Math.sin(a) * r * 1.05, r * 0.36, rot + k);
  }
  ctx.restore();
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
