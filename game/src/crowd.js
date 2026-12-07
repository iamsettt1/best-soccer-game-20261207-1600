// Kampung Kickoff — the crowd: stands full of neighbours, confetti, eruptions.
// One job: draw the crowd and make it react when the ball crosses the line.
import { CANVAS_W, HUD_H, PITCH, PITCH_BOTTOM, STAND_BOT_H, STAND_TOP_H, clamp } from './config.js';
import { makeRng, range } from './random.js';

const CROWD_COLOURS = [
  '#ffd23e', '#ff8fa3', '#7ee081', '#7ec8ff', '#ff9f43', '#e08cff',
  '#ffffff', '#ff6b6b', '#4ecdc4', '#f7b731', '#a3e635', '#f472b6',
];

// Handheld flags and stand banners — original text only, no real clubs.
const FLAG_COLOURS = ['#ff7a1a', '#2f7fe0', '#ffd23e', '#ff8fa3', '#7ee081'];
const BANNERS = [
  { x: 150, top: true, text: 'GO KUC!', bg: '#ff7a1a' },
  { x: 1060, top: true, text: 'BIRU!', bg: '#2f7fe0' },
  { x: 480, top: false, text: 'KAMPUNG!', bg: '#ffd23e' },
  { x: 830, top: false, text: 'DERBY!', bg: '#ff8fa3' },
];

export function makeCrowd(seed) {
  const rng = makeRng(seed);
  const fans = [];
  const rows = [0, 1, 2];
  for (const row of rows) {
    const yTop = HUD_H + 8 + row * 15;
    const yBot = PITCH_BOTTOM + 8 + row * 15;
    for (let x = 24; x < CANVAS_W - 20; x += 17) {
      fans.push({
        x: x + range(rng, -4, 4),
        yTop,
        yBot,
        colour: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)],
        phase: rng() * Math.PI * 2,
        speed: range(rng, 5, 9),
        // Varied figure heights, so the stands read as people, not dots.
        height: range(rng, 0.85, 1.3),
        // A few fans wave little flags above the crowd.
        flag: rng() < 0.09 ? FLAG_COLOURS[Math.floor(rng() * FLAG_COLOURS.length)] : null,
        flagWave: rng() * Math.PI * 2,
      });
    }
  }
  return {
    fans,
    excitement: 0,   // 0 calm .. 1 erupting
    confetti: [],     // {x, y, vx, vy, colour, size, rot, vr}
    oooh: 0,         // near-miss ripple timer
  };
}

// The stands erupt: confetti bursts from both stands and the crowd jumps.
export function erupt(crowd, rng) {
  crowd.excitement = 1;
  for (let i = 0; i < 160; i++) {
    const fromTop = rng() < 0.5;
    crowd.confetti.push({
      x: range(rng, 60, CANVAS_W - 60),
      y: fromTop ? HUD_H + STAND_TOP_H - 4 : PITCH_BOTTOM + 4,
      vx: range(rng, -40, 40),
      vy: fromTop ? range(rng, 40, 160) : range(rng, -160, -40),
      colour: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)],
      size: range(rng, 3, 7),
      rot: rng() * Math.PI,
      vr: range(rng, -6, 6),
    });
  }
}

export function nearMissRipple(crowd) {
  crowd.oooh = 1.2;
}

export function stepCrowd(crowd, dt, time) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
  if (crowd.oooh > 0) crowd.oooh -= dt;
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 260 * dt;
    c.vx *= 0.995;
    c.rot += c.vr * dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.y < 730 && c.y > -20);
}

// One fan: a head and a little body, scaled by their height, with an
// optional waving flag on a stick above them.
function drawFan(ctx, fan, x, y, lift, time) {
  const h = fan.height;
  ctx.fillStyle = fan.colour;
  ctx.beginPath();
  ctx.arc(x, y - lift, 4.5 * h, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(x, y - lift + 5.5 * h, 4.5 * h, 0, Math.PI);
  ctx.fill();
  if (fan.flag) {
    const wave = Math.sin(time * 5 + fan.flagWave) * 3;
    const topY = y - lift - 11 * h;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y - lift - 4 * h);
    ctx.lineTo(x, topY);
    ctx.stroke();
    ctx.fillStyle = fan.flag;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + 11 + wave, topY + 3.5);
    ctx.lineTo(x, topY + 7);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBanners(ctx, time) {
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of BANNERS) {
    const bob = Math.sin(time * 2 + b.x) * 1.5;
    const y = b.top ? HUD_H + STAND_TOP_H - 12 + bob : PITCH_BOTTOM + STAND_BOT_H - 12 + bob;
    ctx.fillStyle = b.bg;
    ctx.beginPath();
    ctx.roundRect(b.x - 42, y - 9, 84, 18, 5);
    ctx.fill();
    ctx.fillStyle = b.bg === '#ffd23e' ? '#3a2a00' : '#ffffff';
    ctx.fillText(b.text, b.x, y + 0.5);
  }
  ctx.textAlign = 'left';
}

export function drawCrowd(ctx, crowd, time) {
  const exc = crowd.excitement;
  for (const fan of crowd.fans) {
    const jump = exc > 0.05 ? Math.abs(Math.sin(time * fan.speed + fan.phase)) * 9 * exc : 0;
    const sway = crowd.oooh > 0 ? Math.sin(time * 6 + fan.phase) * 3 * crowd.oooh : 0;
    drawFan(ctx, fan, fan.x + sway, fan.yTop, jump, time);
    drawFan(ctx, fan, fan.x + sway, fan.yBot, jump * 0.8, time);
  }
  drawBanners(ctx, time);
  // Confetti drifting down over the pitch.
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  if (crowd.oooh > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(crowd.oooh, 0, 1) * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('oooh!', CANVAS_W / 2, PITCH_BOTTOM + STAND_BOT_H + 34);
    ctx.restore();
  }
}
