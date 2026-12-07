// Kampung Kickoff — passing: pick the best teammate, lead the run, intercept.
// One job: decide where a pass goes and who ends up with the ball.
import { PITCH_CX, SPEED, TEAMS, dist } from './config.js';
import { kickBall } from './ball.js';

// Score a teammate as a pass target: forward progress toward the goal we
// attack, openness from the nearest opponent, and a lead on their run.
export function bestPassTarget(passer, teammates, opponents) {
  const attackX = TEAMS[passer.team].attackX;
  const dir = attackX > PITCH_CX ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate.id === passer.id || mate.role === 'gk') continue;
    const forward = (mate.x - passer.x) * dir;
    let nearestOpp = Infinity;
    for (const opp of opponents) {
      nearestOpp = Math.min(nearestOpp, dist(mate.x, mate.y, opp.x, opp.y));
    }
    const openness = Math.min(nearestOpp, 220);
    const d = dist(passer.x, passer.y, mate.x, mate.y);
    const score = forward * 2.0 + openness * 1.1 - d * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Lead the receiver: aim where they will be, not where they stand.
export function leadPoint(target, passer) {
  const dx = target.x - passer.x;
  const dy = target.y - passer.y;
  const d = Math.hypot(dx, dy) || 1;
  const lead = Math.min(46, d * 0.16);
  return { x: target.x + (dx / d) * lead + target.faceX * 10, y: target.y + (dy / d) * lead + target.faceY * 10 };
}

// Kick a pass to a teammate. Returns the receiver, or null if nobody is open.
export function makePass(ball, passer, teammates, opponents) {
  const target = bestPassTarget(passer, teammates, opponents);
  if (!target) return null;
  const aim = leadPoint(target, passer);
  kickBall(ball, aim.x, aim.y, SPEED.pass, 0);
  ball.passTarget = target.id;
  ball.isShot = false;
  ball.shotTeam = null;
  return target;
}

// Kick the ball toward a clicked point on the pitch (mouse pass).
export function passTowardPoint(ball, passer, x, y) {
  kickBall(ball, x, y, SPEED.pass, 0);
  ball.passTarget = null;
  ball.isShot = false;
  ball.shotTeam = null;
}

// A loose ball is trapped by the first player close enough. A pass in flight
// can be cut out by an opponent stepping into its path; the intended receiver
// traps it cleanly. Returns the player who now owns the ball, or null.
export function tryTrap(ball, players) {
  if (ball.owner || ball.z > 24) return null;
  const moving = Math.hypot(ball.vx, ball.vy) > 40;
  // A freshly kicked ball is still leaving the foot: for its first few ticks
  // only the intended receiver may take it, so a defender standing on the
  // passer cannot swallow the pass at launch.
  const fresh = ball.kickAge < 12;
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.id === ball.kickerId && ball.kickAge < 20) continue; // the kicker cannot re-trap their own fresh kick
    if (p.role === 'gk' && ball.isShot) continue; // keepers handle shots separately
    if (fresh && ball.passTarget && p.id !== ball.passTarget) continue;
    if (fresh && !ball.passTarget) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    const reach = ball.passTarget === p.id ? 26 : 15;
    if (d < reach && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return null;
  if (moving && ball.passTarget && ball.passTarget !== best.id) {
    // Interception: only the player the ball is actually travelling past.
    const opp = best.team !== (players.find((q) => q.id === ball.passTarget) || {}).team;
    if (opp && bestD > 11) return null;
  }
  ball.owner = best.id;
  ball.passTarget = null;
  ball.kickerId = null;
  ball.isShot = false;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  return best;
}
