// Kampung Kickoff — input: keyboard, mouse, and the idle autopilot bot.
// One job: turn keys and clicks into moves, and play itself when nobody does.
import { IDLE_AUTOPILOT, PITCH, PITCH_BOTTOM, PITCH_RIGHT, SPEED, TEAMS, dist } from './config.js';
import { stepToward, topSpeed } from './teams.js';
import { carryBall } from './ball.js';
import { makePass, passTowardPoint } from './passing.js';
import { shootAtGoal } from './shooting.js';

export function makeInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    lastInputAt: -999,
    autopilot: false,
  };
}

export function bindInput(input, canvas, onKey) {
  const stamp = () => { input.lastInputAt = performance.now() / 1000; };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    stamp();
    if (onKey) onKey(e.key);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
    stamp();
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
}

function keyDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

// Drive the controlled player from the keyboard. Returns true if any move key
// is held, so the autopilot knows the human is still playing.
export function driveControlled(input, player, ball, game, dt) {
  const up = keyDown(input, 'w', 'ArrowUp');
  const down = keyDown(input, 's', 'ArrowDown');
  const left = keyDown(input, 'a', 'ArrowLeft');
  const right = keyDown(input, 'd', 'ArrowRight');
  const sprint = keyDown(input, 'Shift');
  let mx = (right ? 1 : 0) - (left ? 1 : 0);
  let my = (down ? 1 : 0) - (up ? 1 : 0);
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
    player.sprinting = sprint && player.stamina > 1;
    const speed = topSpeed(player, sprint ? SPEED.sprint : SPEED.walk * 1.2);
    player.x += mx * speed * dt;
    player.y += my * speed * dt;
    player.faceX = mx;
    player.faceY = my;
    player.vx = mx * speed;
    player.vy = my * speed;
    player.x = Math.max(PITCH.x + 14, Math.min(PITCH_RIGHT - 14, player.x));
    player.y = Math.max(PITCH.y + 14, Math.min(PITCH_BOTTOM - 14, player.y));
    if (ball.owner === player.id) carryBall(ball, player);
  } else {
    player.vx = 0;
    player.vy = 0;
    player.sprinting = false;
  }
  player.pressing = false;

  // Space: pass to the best-placed teammate. X / K: shoot at goal.
  if (keyDown(input, ' ') && ball.owner === player.id && player.kickCooldown <= 0) {
    const mates = game.players.filter((p) => p.team === 'home');
    const foes = game.players.filter((p) => p.team === 'away');
    if (makePass(ball, player, mates, foes)) {
      player.kickCooldown = 0.7;
      game.onKick(player);
    }
    input.keys.delete(' ');
  }
  if (keyDown(input, 'x', 'k') && ball.owner === player.id && player.kickCooldown <= 0) {
    const keeper = game.players.find((p) => p.team === 'away' && p.role === 'gk');
    shootAtGoal(ball, player, keeper, game.rng);
    game.stats.shots++;
    player.kickCooldown = 0.8;
    game.onKick(player);
    input.keys.delete('x');
    input.keys.delete('k');
  }
  // Mouse click: pass toward the clicked point, or to the clicked teammate.
  if (input.mouse.clicked) {
    input.mouse.clicked = false;
    if (ball.owner === player.id && player.kickCooldown <= 0) {
      const mate = game.players.find(
        (p) => p.team === 'home' && p.id !== player.id && dist(p.x, p.y, input.mouse.clickX, input.mouse.clickY) < 26,
      );
      if (mate) {
        passTowardPoint(ball, player, mate.x, mate.y);
        ball.passTarget = mate.id;
      } else {
        passTowardPoint(ball, player, input.mouse.clickX, input.mouse.clickY);
      }
      player.kickCooldown = 0.7;
      game.onKick(player);
    }
  }
  return moving;
}

// The autopilot: when nobody has touched a control for a while, it plays the
// controlled player itself — chases the ball, passes into space, shoots in
// range — so a full match always finishes and goals happen on their own.
export function driveAutopilot(player, ball, game, dt) {
  const mates = game.players.filter((p) => p.team === 'home');
  const foes = game.players.filter((p) => p.team === 'away');
  const attackX = TEAMS.home.attackX;
  player.pressing = false; // the autopilot chases the ball; it never presses
  if (ball.owner === player.id) {
    const distGoal = dist(player.x, player.y, attackX, 360);
    const nearestFoe = Math.min(...foes.map((f) => dist(player.x, player.y, f.x, f.y)));
    if (player.kickCooldown <= 0) {
      if (distGoal < 300) {
        const keeper = foes.find((p) => p.role === 'gk');
        shootAtGoal(ball, player, keeper, game.rng);
        game.stats.shots++;
        player.kickCooldown = 0.8;
        game.onKick(player);
        return;
      }
      if (nearestFoe < 45 && game.rng() < 0.6) {
        if (makePass(ball, player, mates, foes)) {
          player.kickCooldown = 0.7;
          game.onKick(player);
          return;
        }
      }
    }
    player.sprinting = distGoal < 300 && nearestFoe > 70 && player.stamina > 30;
    stepToward(player, attackX, 360 + (player.y > 360 ? -30 : 30), topSpeed(player, player.sprinting ? SPEED.sprint : SPEED.dribble), dt);
    carryBall(ball, player);
    return;
  }
  // No ball: run at it, and meet a pass travelling our way.
  const target = ball.passTarget === player.id ? { x: ball.x, y: ball.y } : { x: ball.x, y: ball.y };
  player.sprinting = dist(player.x, player.y, ball.x, ball.y) > 200 && player.stamina > 30;
  stepToward(player, target.x, target.y, topSpeed(player, player.sprinting ? SPEED.sprint : SPEED.walk * 1.35), dt);
}

export function idleSeconds(input, now) {
  return now - input.lastInputAt;
}

export { IDLE_AUTOPILOT };
