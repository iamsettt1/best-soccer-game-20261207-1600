// Kampung Kickoff — shooting: placed shots that rise, keeper saves, rebounds.
// One job: turn a shoot command into a ball on its way to goal, or a save.
import { GOAL_HALF, PITCH_CY, SPEED, TEAMS, clamp, dist } from './config.js';
import { kickBall, shotPower } from './ball.js';

// Aim a shot at the goal the shooter attacks, picking a corner away from the
// keeper. A tired shooter loses power and the ball rises less. The keeper
// commits to a dive spot as the shot leaves the foot — a well-placed corner
// beats a keeper who guessed the other way.
export function shootAtGoal(ball, shooter, keeper, rng) {
  const attackX = TEAMS[shooter.team].attackX;
  const nearPost = keeper.y > PITCH_CY ? PITCH_CY - GOAL_HALF + 16 : PITCH_CY + GOAL_HALF - 16;
  const farPost = keeper.y > PITCH_CY ? PITCH_CY + GOAL_HALF - 16 : PITCH_CY - GOAL_HALF + 16;
  const aimY = rng() < 0.62 ? farPost : nearPost;
  const aimX = attackX + (attackX > PITCH_CY * 2 ? 30 : -30);
  const power = shotPower(shooter);
  const distance = dist(shooter.x, shooter.y, attackX, aimY);
  const speed = clamp(SPEED.shot * power * (0.82 + 260 / Math.max(260, distance)), 480, SPEED.shot);
  kickBall(ball, aimX, aimY, speed, 150 + rng() * 70);
  ball.isShot = true;
  ball.shotTeam = shooter.team;
  ball.passTarget = null;
  ball.keeperDiveY = keeper.y + (rng() * 2 - 1) * 22;
  return { speed, aimY };
}

// A shot crossing the line: does the keeper get there? The keeper dives when
// the ball is close and on target; a well-placed shot beats a slow dive.
export function keeperSaveCheck(ball, keeper, dt) {
  if (!ball.isShot || ball.owner) return false;
  const goalX = keeper.team === 'home' ? 36 : 1244;
  const closing = Math.abs(ball.x - goalX);
  // Only as the ball arrives at the line can the keeper stop it: checked
  // early, the ball is still travelling toward its corner and any keeper
  // near its line would "save" everything.
  if (closing > 50 || ball.z > 34) return false;
  const reach = 64;
  const gap = Math.abs(ball.y - keeper.y);
  if (gap < reach) {
    // The keeper gets a glove to it: the shot dies and the keeper holds it.
    ball.owner = keeper.id;
    ball.isShot = false;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    ball.x = keeper.x;
    ball.y = keeper.y;
    keeper.holdTimer = 0.9;
    return true;
  }
  return false;
}

// A shot that misses the posts entirely still counts as a near miss for the crowd.
export function isNearMiss(ball, attackX) {
  if (!ball.isShot) return false;
  const closing = Math.abs(ball.x - attackX);
  if (closing > 60) return false;
  return Math.abs(ball.y - PITCH_CY) > GOAL_HALF + 4;
}

export { SPEED };
