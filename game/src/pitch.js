// Kampung Kickoff — the dusk kampung court: sky, floodlights, pitch, goals.
// One job: paint everything that never moves — the stage the match plays on.
import {
  BOX_H, BOX_W, CANVAS_H, CANVAS_W, CENTRE_R, CORNER_R, GOAL_DEPTH, GOAL_HALF,
  HUD_H, PALETTE, PITCH, PITCH_BOTTOM, PITCH_CX, PITCH_CY, PITCH_RIGHT,
  SIX_H, SIX_W, SPOT_DIST, STAND_BOT_H, STAND_TOP_H,
} from './config.js';

function drawSkyAndStands(ctx) {
  // The dusk sky lives in the stand bands themselves: a warm horizon glow
  // fading down into the dark stands, so the whole street glows at dusk.
  const dusk = ctx.createLinearGradient(0, HUD_H, 0, HUD_H + STAND_TOP_H);
  dusk.addColorStop(0, '#c96a4e');
  dusk.addColorStop(0.55, '#5a3455');
  dusk.addColorStop(1, PALETTE.standBack);
  ctx.fillStyle = dusk;
  ctx.fillRect(0, HUD_H, CANVAS_W, STAND_TOP_H);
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

function drawPitchMarkings(ctx) {
  // Mown stripes.
  ctx.fillStyle = PALETTE.pitchA;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.fillStyle = PALETTE.pitchB;
  const stripes = 12;
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes, PITCH.h);
  }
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
  drawPitchMarkings(ctx);
  drawGoals(ctx);
}
