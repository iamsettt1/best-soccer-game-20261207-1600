// Kampung Kickoff — the HUD: scoreboard, clock, banners, hints, full time.
// One job: everything the eye reads at a glance, always on top of the pitch.
import {
  CANVAS_H, CANVAS_W, HUD_H, PALETTE, STAND_BOT_H, fmtClock,
} from './config.js';
import { teamColour, teamDark, teamName, teamShort } from './teams.js';
import { resultLine } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScoreboard(ctx, match) {
  // Top bar, always visible.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Title on the left.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KAMPUNG KICKOFF', 18, HUD_H / 2 - 1);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('DUSK DERBY', 18, HUD_H / 2 + 15);

  // The scoreboard in the middle: KUC 0 — 0 PEL, with the clock.
  const cx = CANVAS_W / 2;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  drawChip(ctx, cx - 168, 9, 64, 36, teamColour('home'), teamShort('home'));
  drawChip(ctx, cx + 104, 9, 64, 36, teamColour('away'), teamShort('away'));
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(match.score.home), cx - 78, HUD_H / 2 + 1);
  ctx.fillText('—', cx, HUD_H / 2 + 1);
  ctx.fillText(String(match.score.away), cx + 78, HUD_H / 2 + 1);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px system-ui, monospace';
  ctx.fillText(fmtClock(match.clock), cx + 218, HUD_H / 2 + 1);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(match.clock > 60 ? '1ST HALF' : '2ND HALF', cx + 218, HUD_H / 2 + 17);

  // Mute state on the right.
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('M mute', CANVAS_W - 18, HUD_H / 2 + 1);
  ctx.textAlign = 'center';
}

function drawChip(ctx, x, y, w, h, colour, label) {
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

// Stamina bar for the controlled player, under the scoreboard.
export function drawStamina(ctx, player) {
  if (!player) return;
  const w = 190;
  const x = CANVAS_W / 2 - w / 2;
  const y = HUD_H + 6;
  ctx.fillStyle = 'rgba(10,8,18,0.72)';
  roundRect(ctx, x - 8, y - 5, w + 16, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x, y, w, 12, 6);
  ctx.fill();
  const frac = player.stamina / 100;
  ctx.fillStyle = frac > 0.5 ? '#7ee081' : frac > 0.25 ? '#ffd23e' : '#ff6b6b';
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(10, w * frac), 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('#' + player.num + ' ' + player.name.toUpperCase(), x + w + 12, y + 6);
  ctx.textAlign = 'center';
}

export function drawHint(ctx, showHint) {
  if (!showHint) return;
  ctx.fillStyle = 'rgba(10,8,18,0.8)';
  ctx.fillRect(0, CANVAS_H - 34, CANVAS_W, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows move · Shift sprint · Space pass · X shoot · Click to pass · R restart', CANVAS_W / 2, CANVAS_H - 17);
}

// Big centre banner: GOAL!, kickoff whistle, title. A dark panel with a
// thick team-colour border and accent bar, so the moment reads at a glance.
export function drawBanner(ctx, text, sub, colour) {
  ctx.save();
  // Backing panel, centred on the banner text.
  const panelW = 560;
  const panelH = 200;
  const px = CANVAS_W / 2 - panelW / 2;
  const py = 240;
  ctx.fillStyle = 'rgba(12,8,22,0.78)';
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  roundRect(ctx, px, py, panelW, panelH, 18);
  ctx.stroke();
  // Team-colour accent bar along the top of the panel.
  ctx.fillStyle = colour;
  roundRect(ctx, px + 14, py + 12, panelW - 28, 8, 4);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = colour;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(text, CANVAS_W / 2, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(sub, CANVAS_W / 2, 392);
  ctx.restore();
}

export function drawTitle(ctx, secondsLeft) {
  ctx.fillStyle = 'rgba(12,8,22,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('KAMPUNG KICKOFF', CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('— the dusk derby —', CANVAS_W / 2, 356);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Kampung Kucing  vs  Pelabuhan Biru', CANVAS_W / 2, 402);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Kick-off in ' + Math.ceil(secondsLeft) + '…', CANVAS_W / 2, 448);
  ctx.restore();
}

// The full-time panel: final score, scorers with minute marks, result line.
export function drawFullTime(ctx, match, players) {
  ctx.fillStyle = 'rgba(12,8,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const panelW = 620;
  const panelH = 380;
  const px = CANVAS_W / 2 - panelW / 2;
  const py = 150;
  ctx.fillStyle = '#171226';
  roundRect(ctx, px, py, panelW, panelH, 16);
  ctx.fill();
  // Thick gold border, a winner-colour accent bar across the top, and a
  // thin inner frame in the winner's colour.
  const winner = match.score.home === match.score.away
    ? PALETTE.gold
    : teamColour(match.score.home > match.score.away ? 'home' : 'away');
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 6;
  roundRect(ctx, px, py, panelW, panelH, 16);
  ctx.stroke();
  ctx.fillStyle = winner;
  roundRect(ctx, px + 16, py + 12, panelW - 32, 8, 4);
  ctx.fill();
  ctx.strokeStyle = winner;
  ctx.lineWidth = 2;
  roundRect(ctx, px + 8, py + 8, panelW - 16, panelH - 16, 12);
  ctx.stroke();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, py + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(
    teamShort('home') + ' ' + match.score.home + ' — ' + match.score.away + ' ' + teamShort('away'),
    CANVAS_W / 2, py + 108,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(teamName('home') + '  vs  ' + teamName('away'), CANVAS_W / 2, py + 148);
  // Scorers.
  ctx.font = '19px system-ui, sans-serif';
  let y = py + 196;
  if (match.scorers.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('No goals — a goalless derby under the lights.', CANVAS_W / 2, y);
  } else {
    for (const s of match.scorers) {
      ctx.fillStyle = teamColour(s.team);
      ctx.fillText('⚽  ' + s.name + "  " + s.minute + "'", CANVAS_W / 2, y);
      y += 30;
    }
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(resultLine(match), CANVAS_W / 2, py + 318);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press Enter or R to play again', CANVAS_W / 2, py + 352);
  ctx.restore();
}

export { STAND_BOT_H };
