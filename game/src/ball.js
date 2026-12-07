// Kampung Kickoff — ball physics: friction, height, trails, post bounces.
// One job: make the ball move, rise, land and bounce like a ball.
import {
  BALL_R, GOAL_DEPTH, GOAL_HALF, PITCH, PITCH_BOTTOM, PITCH_CX, PITCH_CY,
  PITCH_RIGHT, SPEED, clamp,
} from './config.js';

export function makeBall() {
  return {
    x: PITCH_CX,
    y: PITCH_CY,
    z: 0,          // height above the pitch; shots rise, passes stay low
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null,   // player id holding it, or null while it travels
    passTarget: null,
    isShot: false,
    shotTeam: null,
    kickerId: null, // who last kicked it; they cannot instantly re-trap it
    kickAge: 99,    // ticks since the last kick
    keeperDiveY: null, // where the keeper committed to dive on a shot
    trail: [],     // recent ground positions, for the motion trail
    spin: 0,
  };
}

export function resetBall(ball) {
  ball.x = PITCH_CX;
  ball.y = PITCH_CY;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.passTarget = null;
  ball.isShot = false;
  ball.shotTeam = null;
  ball.kickerId = null;
  ball.kickAge = 99;
  ball.keeperDiveY = null;
  ball.trail.length = 0;
}

const GRAVITY = 520;   // px/s^2 pulling a rising ball back down

// Advance the ball one tick. Returns 'goal-home' | 'goal-away' | 'post' | null.
export function stepBall(ball, dt) {
  if (ball.owner) {
    ball.trail.length = 0;
    return null;
  }
  ball.kickAge++;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Height: a shot rises on vz and falls back under gravity.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      ball.isShot = false;
    }
  }
  // Ground friction, gentler while airborne.
  const drag = ball.z > 0 ? 0.995 : 0.94;
  const keep = Math.pow(drag, dt * 60);
  ball.vx *= keep;
  ball.vy *= keep;
  if (Math.hypot(ball.vx, ball.vy) < 6) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 18) ball.trail.shift(); // a longer trail so the ball reads at speed

  // Goal posts: two hard points at each end. A ball near one bounces off.
  const posts = [
    { x: PITCH.x, y: PITCH_CY - GOAL_HALF },
    { x: PITCH.x, y: PITCH_CY + GOAL_HALF },
    { x: PITCH_RIGHT, y: PITCH_CY - GOAL_HALF },
    { x: PITCH_RIGHT, y: PITCH_CY + GOAL_HALF },
  ];
  for (const post of posts) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const d = Math.hypot(dx, dy);
    if (d < BALL_R + 3 && d > 0.01 && ball.z < 26) {
      const nx = dx / d;
      const ny = dy / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * nx;
        ball.vy -= 2 * dot * ny;
        ball.vx *= 0.7;
        ball.vy *= 0.7;
        ball.x = post.x + nx * (BALL_R + 3);
        ball.y = post.y + ny * (BALL_R + 3);
        return 'post';
      }
    }
  }

  // Goal detection: the ball fully crosses the line inside the posts, under
  // the crossbar's height.
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_HALF - 2;
  if (ball.x - BALL_R > PITCH_RIGHT && inMouth && ball.z < 60) return 'goal-home';
  if (ball.x + BALL_R < PITCH.x && inMouth && ball.z < 60) return 'goal-away';

  // Out of bounds anywhere else: the ball bounces back in and play flows on.
  // Inside the goal mouth there is no wall — the ball runs into the net, and
  // the net's back stops it from travelling through.
  if (ball.x < PITCH.x + BALL_R && !inMouth) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.55; }
  if (ball.x > PITCH_RIGHT - BALL_R && !inMouth) { ball.x = PITCH_RIGHT - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.55; }
  if (inMouth) {
    if (ball.x < PITCH.x - GOAL_DEPTH) { ball.x = PITCH.x - GOAL_DEPTH; ball.vx = 0; }
    if (ball.x > PITCH_RIGHT + GOAL_DEPTH) { ball.x = PITCH_RIGHT + GOAL_DEPTH; ball.vx = 0; }
  }
  if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH_BOTTOM - BALL_R) { ball.y = PITCH_BOTTOM - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.55; }
  return null;
}

// Launch the ball toward a point at a speed, optionally rising into the air.
export function kickBall(ball, tx, ty, speed, rise) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.kickerId = ball.owner;
  ball.kickAge = 0;
  ball.keeperDiveY = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = rise || 0;
  ball.owner = null;
  ball.trail.length = 0;
}

// The ball a carrier dribbles: it sits just ahead of the carrier's feet.
export function carryBall(ball, player) {
  ball.x = player.x + player.faceX * 15;
  ball.y = player.y + player.faceY * 15;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }
export function shotPower(player) {
  return player.stamina < 25 ? 0.72 : 1;
}
export { SPEED };
