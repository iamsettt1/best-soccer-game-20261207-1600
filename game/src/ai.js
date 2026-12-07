// Kampung Kickoff — brains: teammate runs, opponent pressing, keeper dives.
// One job: decide where every player who is not user-controlled should go.
import {
  PITCH, PITCH_BOTTOM, PITCH_CX, PITCH_CY, PITCH_RIGHT, SPEED, TEAMS, clamp, dist,
} from './config.js';
import { stepToward, topSpeed, updateStamina } from './teams.js';
import { bestPassTarget, leadPoint, makePass } from './passing.js';
import { shootAtGoal } from './shooting.js';
import { carryBall, kickBall } from './ball.js';

function teamOf(players, side) { return players.filter((p) => p.team === side); }
function otherSide(side) { return side === 'home' ? 'away' : 'home'; }

// Where a player should stand when their team does not have the ball: between
// their home spot and the ball, shifted toward their own goal.
function defensiveSpot(player, ball) {
  const ownGoalX = TEAMS[player.team].attackX === PITCH_RIGHT ? PITCH.x : PITCH_RIGHT;
  const t = player.role === 'df' ? 0.42 : player.role === 'mf' ? 0.3 : 0.2;
  return {
    x: clamp(player.homeX + (ball.x - player.homeX) * t, PITCH.x + 30, PITCH_RIGHT - 30),
    y: clamp(player.homeY * 0.55 + ball.y * 0.45, PITCH.y + 30, PITCH_BOTTOM - 30),
  };
}

// Where a player should stand when their team has the ball: push up past the
// ball carrier, spread wide, and make a forward run into the space ahead.
function attackingSpot(player, ball, carrier) {
  const attackX = TEAMS[player.team].attackX;
  const dir = attackX > PITCH_CX ? 1 : -1;
  const ahead = clamp(ball.x + dir * 130, PITCH.x + 40, PITCH_RIGHT - 40);
  const spread = player.role === 'fw' ? 1 : 0.6;
  return {
    x: ahead + (ball.x - player.homeX) * 0.1,
    y: clamp(player.homeY + (ball.y - PITCH_CY) * 0.35 * spread, PITCH.y + 40, PITCH_BOTTOM - 40),
  };
}

// Keepers live on their line, shuffle with the ball, and lunge at shots.
export function updateKeeper(keeper, ball, dt) {
  const goalX = keeper.team === 'home' ? PITCH.x + 26 : PITCH_RIGHT - 26;
  const ballComing = ball.isShot && ball.shotTeam !== keeper.team;
  let targetY = PITCH_CY + (ball.y - PITCH_CY) * 0.15;
  if (ballComing) {
    // Dive: the keeper committed to a spot as the shot left the foot and
    // cannot chase the ball across the goal.
    targetY = clamp(ball.keeperDiveY ?? ball.y, PITCH_CY - 62, PITCH_CY + 62);
  }
  targetY = clamp(targetY, PITCH_CY - 66, PITCH_CY + 66);
  const speed = ballComing ? SPEED.keeper * 1.25 : SPEED.keeper;
  stepToward(keeper, goalX, targetY, topSpeed(keeper, speed), dt);
  keeper.pressing = false;
}

// One AI tick for a single outfield player.
export function updateOutfield(player, game, dt) {
  const { ball, players, rng } = game;
  const mates = teamOf(players, player.team);
  const foes = teamOf(players, otherSide(player.team));
  const hasBall = ball.owner === player.id;
  const teamHasBall = ball.owner ? players.find((p) => p.id === ball.owner).team === player.team : false;
  const carrier = ball.owner ? players.find((p) => p.id === ball.owner) : null;

  if (hasBall) {
    // With the ball: drive at goal, pass when pressed, shoot when in range.
    const attackX = TEAMS[player.team].attackX;
    const distGoal = dist(player.x, player.y, attackX, PITCH_CY);
    const nearestFoe = Math.min(...foes.map((f) => dist(player.x, player.y, f.x, f.y)));
    const pressured = nearestFoe < 38;
    if (player.kickCooldown <= 0) {
      if (distGoal < 300 && player.role !== 'df') {
        shootAtGoal(ball, player, teamOf(players, otherSide(player.team)).find((p) => p.role === 'gk'), rng);
        game.stats.shots++;
        player.kickCooldown = 0.8;
        game.onKick(player);
        return;
      }
      // Pressured: usually pass, but sometimes take the defender on — a
      // through dribble beats a chase, and the veer below opens the lane.
      if (pressured && rng() < 0.55) {
        const target = makePass(ball, player, mates, foes);
        if (target) {
          player.kickCooldown = 0.7;
          game.onKick(player);
          return;
        }
      }
      if (pressured && rng() < 0.012) {
        const target = makePass(ball, player, mates, foes);
        if (target) {
          player.kickCooldown = 0.7;
          game.onKick(player);
          return;
        }
      }
    }
    // Dribble toward goal, veering away from the nearest defender.
    let tx = attackX;
    let ty = PITCH_CY + (player.y > PITCH_CY ? -40 : 40);
    const close = foes.reduce((a, b) => (dist(player.x, player.y, a.x, a.y) < dist(player.x, player.y, b.x, b.y) ? a : b));
    if (dist(player.x, player.y, close.x, close.y) < 70) {
      ty = player.y + (player.y < close.y ? -70 : 70);
    }
    // Sprint into open space near goal, even with a defender close — a burst
    // past the presser is how a chance is made.
    player.sprinting = distGoal < 350 && player.stamina > 30;
    stepToward(player, tx, ty, topSpeed(player, player.sprinting ? SPEED.sprint : SPEED.dribble), dt);
    carryBall(ball, player);
    return;
  }

  if (teamHasBall) {
    // Off the ball, our team has it: make a run into space.
    const spot = attackingSpot(player, ball, carrier);
    const speed = player.role === 'fw' ? SPEED.walk * 1.15 : SPEED.walk;
    stepToward(player, spot.x, spot.y, topSpeed(player, speed), dt);
    player.sprinting = false;
    player.pressing = false;
    return;
  }

  // Defending: a loose ball is chased by the nearest outfield player of each
  // side, so play never stalls on a dead ball.
  if (!carrier) {
    const chasers = mates.filter((m) => m.role !== 'gk')
      .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
    if (chasers[0] === player) {
      player.sprinting = dist(player.x, player.y, ball.x, ball.y) > 120;
      stepToward(player, ball.x, ball.y, topSpeed(player, player.sprinting ? SPEED.sprint : SPEED.walk * 1.35), dt);
      return;
    }
    const spot = defensiveSpot(player, ball);
    stepToward(player, spot.x, spot.y, topSpeed(player, SPEED.walk), dt);
    player.sprinting = false;
    player.pressing = false;
    return;
  }
  if (carrier) {
    const dCarrier = dist(player.x, player.y, carrier.x, carrier.y);
    const matesSorted = mates.filter((m) => m.role !== 'gk' && m.stamina > 25)
      .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
    const isPresser = matesSorted[0] === player;
    if (isPresser) {
      player.pressing = true;
      player.sprinting = dCarrier > 120 && player.stamina > 30;
      stepToward(player, carrier.x, carrier.y, topSpeed(player, player.sprinting ? SPEED.sprint : SPEED.walk * 1.25), dt);
      return;
    }
  }
  const spot = defensiveSpot(player, ball);
  stepToward(player, spot.x, spot.y, topSpeed(player, SPEED.walk), dt);
  player.sprinting = false;
  player.pressing = false;
}

// Pick the controlled player: nearest home outfield player to the ball.
export function pickControlled(players, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== 'home' || p.role === 'gk') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export { kickBall, leadPoint, bestPassTarget };
