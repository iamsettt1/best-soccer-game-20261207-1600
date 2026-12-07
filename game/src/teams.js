// Kampung Kickoff — player definitions, kits, numbers and stamina.
// One job: build the two squads and keep each player's stamina honest.
import { FORMATION, PLAYER_R, STAMINA, TEAMS, clamp } from './config.js';

export function buildSquads() {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    team.players.forEach((def, i) => {
      const spot = FORMATION[side][i];
      players.push({
        id: side + '-' + def.num,
        team: side,
        num: def.num,
        name: def.name,
        role: def.role,
        captain: !!def.captain,
        x: spot.x,
        y: spot.y,
        homeX: spot.x,
        homeY: spot.y,
        vx: 0,
        vy: 0,
        faceX: side === 'home' ? 1 : -1,
        faceY: 0,
        stamina: STAMINA.max,
        r: PLAYER_R,
        sprinting: false,
        pressing: false,
        kickCooldown: 0,
        holdTimer: 0,
      });
    });
  }
  return players;
}

export function resetFormation(players) {
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    team.players.forEach((def, i) => {
      const p = players.find((q) => q.id === side + '-' + def.num);
      const spot = FORMATION[side][i];
      p.x = spot.x;
      p.y = spot.y;
      p.homeX = spot.x;
      p.homeY = spot.y;
      p.vx = 0;
      p.vy = 0;
      p.faceX = side === 'home' ? 1 : -1;
      p.faceY = 0;
      p.kickCooldown = 0;
      p.holdTimer = 0;
    });
  }
}

export function isTired(player) {
  return player.stamina < STAMINA.tiredBelow;
}

// Move a player toward a point at a given speed (px/s), facing the way it goes.
export function stepToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const s = Math.min(speed, d / dt);
  player.vx = (dx / d) * s;
  player.vy = (dy / d) * s;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.faceX = dx / d;
  player.faceY = dy / d;
}

// Drain or restore stamina for one tick. Sprinting and pressing cost energy;
// jogging restores it. A tired player is slower and shoots weaker.
export function updateStamina(player, dt) {
  if (player.sprinting) {
    player.stamina -= STAMINA.sprintDrain * dt;
  } else if (player.pressing) {
    player.stamina -= STAMINA.pressDrain * dt;
  } else {
    player.stamina += STAMINA.regen * dt;
  }
  player.stamina = clamp(player.stamina, 0, STAMINA.max);
  if (player.kickCooldown > 0) player.kickCooldown -= dt;
  if (player.holdTimer > 0) player.holdTimer -= dt;
}

export function topSpeed(player, base) {
  if (isTired(player)) return base * 0.62;
  return base;
}

export function teamColour(side) { return TEAMS[side].colour; }
export function teamDark(side) { return TEAMS[side].dark; }
export function teamShort(side) { return TEAMS[side].short; }
export function teamName(side) { return TEAMS[side].name; }
