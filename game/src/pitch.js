// Kampung Kickoff — the dusk kampung court: sky, floodlights, pitch, goals.
// One job: paint everything that never moves — the stage the match plays on.
import {
  BOX_H, BOX_W, CANVAS_H, CANVAS_W, CENTRE_R, CORNER_R, GOAL_DEPTH, GOAL_HALF,
  HUD_H, PALETTE, PITCH, PITCH_BOTTOM, PITCH_CX, PITCH_CY, PITCH_RIGHT,
  SIX_H, SIX_W, SPOT_DIST, STAND_BOT_H, STAND_TOP_H,
} from './config.js';

// Deterministic speckles: a hash of grid coordinates, so the grass texture
// is identical in every frame and every run — never Math.random here.
function hash2(i, j) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Original kampung shop names for the touchline boards — no real brands.
const BOARD_TEXTS = [
  'KOPI KUCING', 'WARUNG BOLA', 'SATE AYAM', 'ES TEH MANIS',
  'TOKO SEPATU BOLA', 'NASI GORENG', 'BAKSO MAS BRO', 'JUS ALPUKAT',
];
const BOARD_COLOURS = ['#fff6e0', '#ffe3c2', '#e0f2ff', '#ffe0e8'];

function drawSkyAndStands(ctx) {
  // The dusk sky lives in the stand bands themselves: a warm horizon glow
  // fading down into the dark stands, so the whole street glows at dusk.
  const dusk = ctx.createLinearGradient(0, HUD_H, 0, HUD_H + STAND_TOP_H);
  dusk.addColorStop(0, '#c96a4e');
  dusk.addColorStop(0.55, '#5a3455');
  dusk.addColorStop(1, PALETTE.standBack);
  ctx.fillStyle = dusk;
  ctx.fillRect(0, HUD_H, CANVAS_W, STAND_TOP_H);
  // A low setting sun sinking behind the top stand, and a few early stars
  // already out above it.
  const sun = ctx.createRadialGradient(1050, HUD_H + 16, 2, 1050, HUD_H + 16, 42);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 170, 90, 0.55)');
  sun.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(1000, HUD_H - 30, 100, 100);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(1050, HUD_H + 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [sx, sy, sr] of [[180, HUD_H + 8, 1.6], [420, HUD_H + 5, 1.2], [700, HUD_H + 10, 1.5], [1180, HUD_H + 6, 1.3], [90, HUD_H + 12, 1.1]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bottom stand: dark, with a warm edge where the floodlights catch it.
  ctx.fillStyle = PALETTE.standBack;
  ctx.fillRect(0, PITCH_BOTTOM, CANVAS_W, STAND_BOT_H);
  ctx.fillStyle = 'rgba(224, 138, 78, 0.18)';
  ctx.fillRect(0, PITCH_BOTTOM, CANVAS_W, 6);
  ctx.fillStyle = PALETTE.standFront;
  ctx.fillRect(0, HUD_H + STAND_TOP_H - 8, CANVAS_W, 8);
  ctx.fillRect(0, PITCH_BOTTOM, CANVAS_W, 8);
  // String lights sagging across the top stand.
  ctx.strokeStyle = 'rgba(255, 220, 130, 0.85)';
  ctx.lineWidth = 1.5;
  for (const [x0, x1] of [[60, 620], [660, 1220]]) {
    ctx.beginPath();
    ctx.moveTo(x0, HUD_H + 6);
    ctx.quadraticCurveTo((x0 + x1) / 2, HUD_H + 26, x1, HUD_H + 6);
    ctx.stroke();
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const x = x0 + (x1 - x0) * t;
      const y = HUD_H + 6 + Math.sin(t * Math.PI) * 18 - 4;
      ctx.fillStyle = ['#ffd23e', '#ff8fa3', '#7ee081'][i % 3];
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // String lights sagging across the bottom stand too.
  for (const [x0, x1] of [[80, 600], [680, 1200]]) {
    ctx.beginPath();
    ctx.moveTo(x0, PITCH_BOTTOM + STAND_BOT_H - 8);
    ctx.quadraticCurveTo((x0 + x1) / 2, PITCH_BOTTOM + STAND_BOT_H - 28, x1, PITCH_BOTTOM + STAND_BOT_H - 8);
    ctx.stroke();
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const x = x0 + (x1 - x0) * t;
      const y = PITCH_BOTTOM + STAND_BOT_H - 8 - Math.sin(t * Math.PI) * 18 + 4;
      ctx.fillStyle = ['#ffd23e', '#7ec8ff', '#ff9f43'][(i + 1) % 3];
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Floodlight poles at the corners of the top stand, with their glow.
  for (const x of [70, 1210]) {
    const glow = ctx.createRadialGradient(x, HUD_H + 8, 4, x, HUD_H + 8, 70);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.45)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 70, HUD_H - 46, 140, 140);
    ctx.strokeStyle = '#0f0c1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, HUD_H + STAND_TOP_H - 8);
    ctx.lineTo(x, HUD_H + 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 244, 200, 0.95)';
    ctx.fillRect(x - 16, HUD_H, 32, 10);
  }
}

// Floodlight cones: soft shafts of light fanning from the corner lamps
// down across the pitch, so the dusk court reads as floodlit.
function drawFloodlightCones(ctx) {
  for (const [lx, dir] of [[70, 1], [1210, -1]]) {
    const grad = ctx.createLinearGradient(lx, HUD_H + 10, lx + dir * 320, PITCH.y + 260);
    grad.addColorStop(0, 'rgba(255, 244, 200, 0.18)');
    grad.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx, HUD_H + 10);
    ctx.lineTo(lx + dir * 140, PITCH.y + 300);
    ctx.lineTo(lx + dir * 480, PITCH.y + 300);
    ctx.closePath();
    ctx.fill();
  }
}

// Advertising boards along both touchlines, just inside the pitch edge:
// original kampung shop names on alternating pastel boards.
function drawBoards(ctx) {
  const boardH = 13;
  const panelW = 151;
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const top of [true, false]) {
    const y = top ? PITCH.y + 3 : PITCH_BOTTOM - 3 - boardH;
    for (let i = 0; i < 8; i++) {
      const x = PITCH.x + i * panelW;
      ctx.fillStyle = BOARD_COLOURS[i % BOARD_COLOURS.length];
      ctx.fillRect(x, y, panelW - 2, boardH);
      ctx.fillStyle = i % 2 === 0 ? '#8a3b12' : '#1d4a7a';
      ctx.fillText(BOARD_TEXTS[i], x + (panelW - 2) / 2, y + boardH / 2 + 0.5);
    }
  }
  ctx.textAlign = 'left';
}

function drawGrass(ctx) {
  // Mown stripes.
  ctx.fillStyle = PALETTE.pitchA;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.fillStyle = PALETTE.pitchB;
  const stripes = 12;
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes, PITCH.h);
  }
  // Subtle grass texture: tiny darker and lighter speckles scattered over
  // the stripes, deterministic so the frame never flickers between runs.
  for (let i = 0; i < 46; i++) {
    for (let j = 0; j < 20; j++) {
      const u = hash2(i, j);
      if (u < 0.45) continue;
      const x = PITCH.x + (i + u) * (PITCH.w / 46);
      const y = PITCH.y + (j + hash2(j, i)) * (PITCH.h / 20);
      ctx.fillStyle = u < 0.72 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

// The white lines, drawn after the boards so every marking stays crisp.
function drawPitchLines(ctx) {
  // Touchlines and halfway line.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH_BOTTOM);
  ctx.stroke();
  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, CENTRE_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas, spots and arcs, both ends.
  for (const left of [true, false]) {
    const x0 = left ? PITCH.x : PITCH_RIGHT;
    const s = left ? 1 : -1;
    ctx.strokeRect(left ? x0 : x0 - BOX_W, PITCH_CY - BOX_H / 2, BOX_W, BOX_H);
    ctx.strokeRect(left ? x0 : x0 - SIX_W, PITCH_CY - SIX_H / 2, SIX_W, SIX_H);
    const spotX = x0 + s * SPOT_DIST;
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CY, 62, left ? -0.9 : Math.PI - 0.9, left ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH_RIGHT, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH_RIGHT, PITCH_BOTTOM, Math.PI, Math.PI * 1.5],
    [PITCH.x, PITCH_BOTTOM, Math.PI * 1.5, Math.PI * 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, CORNER_R, a0, a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const left of [true, false]) {
    const lineX = left ? PITCH.x : PITCH_RIGHT;
    const dir = left ? -1 : 1;
    // Net: a white mesh box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(left ? lineX - GOAL_DEPTH : lineX, PITCH_CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const y = PITCH_CY - GOAL_HALF + (GOAL_HALF * 2 * i) / 5;
      ctx.beginPath();
      ctx.moveTo(lineX, y);
      ctx.lineTo(lineX + dir * GOAL_DEPTH, y);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      const x = lineX + dir * (GOAL_DEPTH * i) / 3;
      ctx.beginPath();
      ctx.moveTo(x, PITCH_CY - GOAL_HALF);
      ctx.lineTo(x, PITCH_CY + GOAL_HALF);
      ctx.stroke();
    }
    // Frame: posts and crossbar, thick white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, PITCH_CY - GOAL_HALF);
    ctx.lineTo(lineX + dir * GOAL_DEPTH, PITCH_CY - GOAL_HALF);
    ctx.lineTo(lineX + dir * GOAL_DEPTH, PITCH_CY + GOAL_HALF);
    ctx.lineTo(lineX, PITCH_CY + GOAL_HALF);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lineX, PITCH_CY - GOAL_HALF, 5, 0, Math.PI * 2);
    ctx.arc(lineX, PITCH_CY + GOAL_HALF, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  ctx.fillStyle = '#14101f';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawSkyAndStands(ctx);
  drawGrass(ctx);
  drawBoards(ctx);
  drawPitchLines(ctx);
  drawFloodlightCones(ctx);
  drawGoals(ctx);
}
