// Kampung Kickoff — tuning, pitch geometry, team rosters and palette.
// One job: every number the rest of the game reads, in one place.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const HUD_H = 54;            // scoreboard bar at the top
export const STAND_TOP_H = 50;      // crowd stands above the pitch
export const STAND_BOT_H = 52;      // crowd stands below the pitch
export const HINT_H = 52;           // hint line at the very bottom

// The pitch rectangle, inside the stands.
export const PITCH = {
  x: 36,
  y: HUD_H + STAND_TOP_H,           // 104
  w: 1208,
  h: 512,
};
export const PITCH_RIGHT = PITCH.x + PITCH.w;   // 1244
export const PITCH_BOTTOM = PITCH.y + PITCH.h;  // 616
export const PITCH_CX = PITCH.x + PITCH.w / 2;  // 640
export const PITCH_CY = PITCH.y + PITCH.h / 2;  // 360

export const GOAL_HALF = 70;        // half-height of the goal mouth
export const GOAL_DEPTH = 20;       // net depth drawn outside the line
export const BOX_W = 150;           // penalty box depth
export const BOX_H = 280;           // penalty box height
export const SIX_W = 70;            // goal-area depth
export const SIX_H = 180;           // goal-area height
export const SPOT_DIST = 108;       // penalty spot distance from the line
export const CENTRE_R = 80;         // centre circle radius
export const CORNER_R = 20;         // corner arc radius

export const PLAYER_R = 13;
export const BALL_R = 8;

export const MATCH_SECONDS = 120;   // two minutes on the clock
export const GOAL_PAUSE = 3.2;      // seconds the GOAL banner stays up
export const TITLE_SECONDS = 2.5;   // title overlay before auto kickoff
export const IDLE_AUTOPILOT = 5;    // seconds without input before the bot plays

// Speeds are pixels per second.
export const SPEED = {
  walk: 150,
  sprint: 235,
  tired: 105,
  keeper: 165,
  pass: 540,
  shot: 720,
  dribble: 195,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 15,   // per second while sprinting
  pressDrain: 8,     // per second while pressing the carrier
  regen: 13,         // per second while jogging
  tiredBelow: 25,    // below this a player is slow and shoots weak
};

export const PALETTE = {
  skyTop: '#2b2a55',
  skyMid: '#7a4a63',
  skyLow: '#e08a4e',
  standBack: '#241d33',
  standFront: '#1a1426',
  pitchA: '#3f9e4d',
  pitchB: '#379245',
  line: 'rgba(255,255,255,0.92)',
  net: 'rgba(255,255,255,0.85)',
  home: '#ff7a1a',      // Kampung Kucing orange
  homeDark: '#c85a08',
  away: '#2f7fe0',      // Pelabuhan Biru blue
  awayDark: '#1d5cb0',
  ball: '#f7f7f2',
  hud: '#14101f',
  hudEdge: '#3a2f52',
  gold: '#ffd23e',
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Kampung Kucing',
    short: 'KUC',
    colour: PALETTE.home,
    dark: PALETTE.homeDark,
    attackX: PITCH_RIGHT,   // orange attacks the right-hand goal
    players: [
      { num: 1, name: 'Joko', role: 'gk' },
      { num: 4, name: 'Rina', role: 'df' },
      { num: 8, name: 'Agus', role: 'mf' },
      { num: 9, name: 'Siti', role: 'fw' },
      { num: 10, name: 'Budi', role: 'fw', captain: true },
    ],
  },
  away: {
    key: 'away',
    name: 'Pelabuhan Biru',
    short: 'PEL',
    colour: PALETTE.away,
    dark: PALETTE.awayDark,
    attackX: PITCH.x,       // blue attacks the left-hand goal
    players: [
      { num: 1, name: 'Bima', role: 'gk' },
      { num: 5, name: 'Lina', role: 'df' },
      { num: 7, name: 'Rudi', role: 'mf' },
      { num: 9, name: 'Maya', role: 'fw' },
      { num: 10, name: 'Dedi', role: 'fw', captain: true },
    ],
  },
};

// Kickoff formation spots, in pitch coordinates. The home side lines up on the
// left of centre and attacks right; the away side mirrors it.
export const FORMATION = {
  home: [
    { x: 96, y: PITCH_CY },            // Joko, keeper
    { x: 330, y: PITCH_CY + 110 },     // Rina, defender
    { x: 330, y: PITCH_CY - 110 },     // Agus, midfielder
    { x: 560, y: PITCH_CY - 62 },      // Siti, striker
    { x: 596, y: PITCH_CY + 8 },       // Budi, captain, beside the ball
  ],
  away: [
    { x: PITCH_RIGHT - 60, y: PITCH_CY },        // Bima, keeper
    { x: PITCH_RIGHT - 294, y: PITCH_CY - 110 }, // Lina, defender
    { x: PITCH_RIGHT - 294, y: PITCH_CY + 110 }, // Rudi, midfielder
    { x: PITCH_RIGHT - 524, y: PITCH_CY + 62 },  // Maya, striker
    { x: PITCH_RIGHT - 560, y: PITCH_CY - 8 },   // Dedi, captain
  ],
};

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
