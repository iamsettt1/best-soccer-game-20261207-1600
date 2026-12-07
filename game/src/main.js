// Kampung Kickoff — game loop, state machine and the harness hook.
// One job: run the match, wire every module together, and expose window.__game.
import { CANVAS_H, CANVAS_W, IDLE_AUTOPILOT, MATCH_SECONDS, PITCH, PITCH_RIGHT } from './config.js';
import { makeRng } from './random.js';
import { buildSquads, updateStamina } from './teams.js';
import { makeBall, stepBall, carryBall, kickBall } from './ball.js';
import { tryTrap, makePass } from './passing.js';
import { keeperSaveCheck, isNearMiss } from './shooting.js';
import { pickControlled, updateKeeper, updateOutfield } from './ai.js';
import { makeMatch, kickoff, awardGoal, stepMatch } from './match.js';
import { makeCrowd, erupt, nearMissRipple, stepCrowd } from './crowd.js';
import { makeAudio, unlockAudio, playWhistle, playKick, playCheer, toggleMute } from './audio.js';
import { makeInput, bindInput, driveControlled, driveAutopilot, idleSeconds } from './input.js';
import { renderFrame } from './render.js';
import { applyShotMode } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotMode = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const game = {
  rng: makeRng(seed),
  players: buildSquads(),
  ball: makeBall(),
  match: makeMatch(),
  crowd: makeCrowd(seed),
  input: makeInput(),
  audio: makeAudio(),
  controlled: null,
  showHint: true,
  shotMode: null,
  lastShooter: null,
  missRippled: false,
  lastOwner: null,
  ownerSince: 0,
  stats: { shots: 0, saves: 0, closest: 9999 },
  time: 0,
};

game.onKick = (player) => {
  playKick(game.audio);
  game.lastShooter = player;
  game.missRippled = false;
};

function resetMatch() {
  game.match = makeMatch();
  game.ball = makeBall();
  game.players = buildSquads();
  game.crowd.excitement = 0;
  game.crowd.confetti.length = 0;
  game.showHint = true;
  kickoff(game.match, game.players, game.ball, 'home');
  playWhistle(game.audio, 1);
  game.updateGameState();
}

bindInput(game.input, canvas, (key) => {
  unlockAudio(game.audio);
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (k === 'm') toggleMute(game.audio);
  if (k === 'r') resetMatch();
  if (k === 'Enter' && game.match.phase === 'end') resetMatch();
  if (k === 'Enter' && game.match.phase === 'title') {
    game.match.titleTimer = 0;
  }
});

// Read the match into window.__game so a harness can watch it live.
game.updateGameState = () => {
  const m = game.match;
  const c = game.controlled;
  window.__game = {
    phase: m.phase,
    clockSeconds: Math.max(0, m.clock),
    score: { home: m.score.home, away: m.score.away },
    ball: { x: Math.round(game.ball.x), y: Math.round(game.ball.y), z: Math.round(game.ball.z), owner: game.ball.owner },
    controlledId: c ? c.id : null,
    stamina: c ? Math.round(c.stamina) : null,
    scorers: m.scorers.map((s) => ({ name: s.name, team: s.team, minute: s.minute })),
    goalScored: m.lastEvent === 'goal',
    fullTime: m.fullTime,
    goalTeam: m.goalTeam,
    players: game.players.length,
    shotMode: game.shotMode,
    stats: { shots: game.stats.shots, saves: game.stats.saves, closest: Math.round(game.stats.closest) },
  };
};

function handleGoal(scoringTeam) {
  const m = game.match;
  const scorer = game.lastShooter && game.lastShooter.team === scoringTeam
    ? game.lastShooter
    : game.players.filter((p) => p.team === scoringTeam).sort((a, b) => {
        const da = Math.hypot(a.x - game.ball.x, a.y - game.ball.y);
        const db = Math.hypot(b.x - game.ball.x, b.y - game.ball.y);
        return da - db;
      })[0];
  awardGoal(m, scoringTeam, scorer);
  erupt(game.crowd, game.rng);
  playCheer(game.audio);
  playWhistle(game.audio, 2);
  game.showHint = false;
  game.updateGameState();
}

function step(dt) {
  const m = game.match;
  const now = performance.now() / 1000;
  game.time += dt;

  const event = stepMatch(m, game.players, game.ball, dt);
  if (event === 'kickoff') playWhistle(game.audio, 1);
  if (event === 'fulltime') {
    playWhistle(game.audio, 3);
    game.crowd.excitement = 0.7;
  }
  if (event === 'resume') playWhistle(game.audio, 1);

  // Only the live play phase simulates players and the ball.
  if (m.phase === 'play') {
    // Controlled player: nearest home outfield player to the ball, or the
    // home carrier. Switches automatically on possession changes.
    const owner = m.phase === 'play' && game.ball.owner
      ? game.players.find((p) => p.id === game.ball.owner)
      : null;
    game.controlled = owner && owner.team === 'home'
      ? owner
      : pickControlled(game.players, game.ball);

    // The human plays; the autopilot takes over after a few idle seconds.
    const idle = idleSeconds(game.input, now);
    const autopilot = idle > IDLE_AUTOPILOT;
    game.input.autopilot = autopilot;
    if (game.controlled) {
      if (autopilot) driveAutopilot(game.controlled, game.ball, game, dt);
      else driveControlled(game.input, game.controlled, game.ball, game, dt);
    }

    // Everyone else thinks for themselves.
    for (const p of game.players) {
      if (game.controlled && p.id === game.controlled.id) continue;
      if (p.role === 'gk') updateKeeper(p, game.ball, dt);
      else updateOutfield(p, game, dt);
      updateStamina(p, dt);
    }
    if (game.controlled) updateStamina(game.controlled, dt);

    // A keeper who held a save distributes to a teammate.
    for (const p of game.players) {
      if (p.role === 'gk' && game.ball.owner === p.id && p.holdTimer <= 0) {
        const mates = game.players.filter((q) => q.team === p.team && q.role !== 'gk');
        const foes = game.players.filter((q) => q.team !== p.team);
        makePass(game.ball, p, mates, foes);
        game.onKick(p);
      }
    }
    // Watchdog: a keeper must never sit on the ball. If one still holds it
    // after 3 seconds of game time, clear it upfield to the furthest mate.
    if (game.ball.owner !== game.lastOwner) {
      game.lastOwner = game.ball.owner;
      game.ownerSince = game.time;
    }
    if (game.ball.owner) {
      const holder = game.players.find((p) => p.id === game.ball.owner);
      if (holder && holder.role === 'gk' && game.time - (game.ownerSince || 0) > 3) {
        const mates = game.players.filter((q) => q.team === holder.team && q.role !== 'gk');
        const far = mates.sort((a, b) => Math.hypot(b.x - holder.x, b.y - holder.y) - Math.hypot(a.x - holder.x, a.y - holder.y))[0];
        if (far) {
          kickBall(game.ball, far.x, far.y, 540, 0);
          game.ball.passTarget = far.id;
          game.onKick(holder);
          game.lastOwner = null;
        }
      }
    }

    // The ball: physics, traps, keeper saves, goals, near misses.
    const result = stepBall(game.ball, dt);
    game.stats.closest = Math.min(game.stats.closest, game.ball.x - PITCH.x, PITCH_RIGHT - game.ball.x);
    if (game.ball.owner === null) {
      const homeGk = game.players.find((p) => p.team === 'home' && p.role === 'gk');
      const awayGk = game.players.find((p) => p.team === 'away' && p.role === 'gk');
      if (keeperSaveCheck(game.ball, homeGk, dt)) game.stats.saves++;
      if (keeperSaveCheck(game.ball, awayGk, dt)) game.stats.saves++;
      tryTrap(game.ball, game.players);
    }
    if (result === 'goal-home') handleGoal('home');
    else if (result === 'goal-away') handleGoal('away');
    else if (result === 'post') playKick(game.audio);
    if (game.ball.isShot && isNearMiss(game.ball, game.ball.shotTeam === 'home' ? 1244 : 36) && !game.missRippled) {
      game.missRippled = true;
      nearMissRipple(game.crowd);
    }
    // The carrier dribbles the ball at their feet.
    if (game.ball.owner) {
      const carrier = game.players.find((p) => p.id === game.ball.owner);
      if (carrier) carryBall(game.ball, carrier);
    }
  }

  stepCrowd(game.crowd, dt, game.time);
  game.updateGameState();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  step(dt);
  renderFrame(ctx, game, game.time);
  requestAnimationFrame(frame);
}

if (shotMode) {
  applyShotMode(game, shotMode);
  renderFrame(ctx, game, 1.2);
} else {
  game.controlled = game.players.find((p) => p.id === 'home-10');
  game.updateGameState();
  requestAnimationFrame(frame);
}

export { MATCH_SECONDS };
