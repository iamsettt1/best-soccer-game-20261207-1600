// Kampung Kickoff — deterministic shot modes (?shot=start|play|goal|end).
// One job: stage one frozen, legible frame per shot, driven by the game's
// own code — never by editing a screenshot.
import { PITCH, PITCH_BOTTOM, PITCH_CX, PITCH_CY, PITCH_RIGHT } from './config.js';
import { kickBall, resetBall } from './ball.js';
import { erupt, stepCrowd } from './crowd.js';
import { awardGoal, kickoff } from './match.js';

// Put the squads into believable mid-match spots for the play shot.
function midfieldPositions(game) {
  const { players } = game;
  const spot = (id, x, y) => {
    const p = players.find((q) => q.id === id);
    p.x = x;
    p.y = y;
    p.homeX = x;
    p.homeY = y;
  };
  spot('home-1', 96, PITCH_CY);
  spot('home-4', 420, PITCH_CY + 130);
  spot('home-8', 470, PITCH_CY - 120);
  spot('home-9', 760, PITCH_CY - 70);
  spot('home-10', 640, PITCH_CY + 30);
  spot('away-1', PITCH_RIGHT - 60, PITCH_CY);
  spot('away-5', 830, PITCH_CY + 120);
  spot('away-7', 700, PITCH_CY - 40);
  spot('away-9', 900, PITCH_CY + 60);
  spot('away-10', 560, PITCH_CY + 110);
}

export function applyShotMode(game, mode) {
  const { match, ball, players, crowd, rng } = game;
  match.frozen = true;
  game.shotMode = mode;
  if (mode === 'start') {
    // Kickoff formation: both teams set, ball on the centre spot, 0-0, 02:00.
    kickoff(match, players, ball, 'home');
    match.clock = 120;
    match.score.home = 0;
    match.score.away = 0;
    match.phase = 'play';
    game.controlled = players.find((p) => p.id === 'home-10');
  } else if (mode === 'play') {
    // Mid-game: orange #10 receiving a pass in midfield, ball travelling
    // with a trail, blue pressing, scoreboard 1-0, clock 01:12.
    midfieldPositions(game);
    match.score.home = 1;
    match.score.away = 0;
    match.clock = 72;
    match.phase = 'play';
    const receiver = players.find((p) => p.id === 'home-10');
    const passer = players.find((p) => p.id === 'home-8');
    ball.x = 545;
    ball.y = PITCH_CY - 55;
    ball.z = 0;
    ball.owner = null;
    ball.passTarget = 'home-10';
    ball.isShot = false;
    kickBall(ball, receiver.x, receiver.y, 540, 0);
    ball.passTarget = 'home-10';
    ball.trail = [];
    for (let i = 0; i < 14; i++) {
      ball.trail.push({ x: 545 - (540 / 60) * (13 - i) * 0.55, y: PITCH_CY - 55 + (i * 5.2), z: 0 });
    }
    ball.x = 545;
    ball.y = PITCH_CY - 55;
    const presser = players.find((p) => p.id === 'away-7');
    presser.x = 610;
    presser.y = PITCH_CY - 10;
    game.controlled = receiver;
    game.showHint = true;
  } else if (mode === 'goal') {
    // The ball crossing the line into the right goal, GOAL! banner, crowd
    // erupting with confetti, scoreboard 2-0, clock 00:41.
    midfieldPositions(game);
    match.score.home = 2;
    match.score.away = 0;
    match.clock = 41;
    match.scorers = [
      { name: 'Budi', team: 'home', minute: 1 },
      { name: 'Siti', team: 'home', minute: 2 },
    ];
    match.phase = 'goal';
    match.goalBanner = 3.2;
    match.goalTeam = 'home';
    match.lastEvent = 'goal';
    match.goalScorer = players.find((p) => p.id === 'home-9');
    resetBall(ball);
    ball.x = PITCH_RIGHT + 12;
    ball.y = PITCH_CY - 18;
    ball.z = 6;
    ball.vx = 300;
    ball.vy = -40;
    ball.trail = [];
    for (let i = 0; i < 12; i++) {
      ball.trail.push({ x: PITCH_RIGHT + 12 - (i + 1) * 16, y: PITCH_CY - 18 + (i + 1) * 3, z: 0 });
    }
    erupt(crowd, rng);
    for (let i = 0; i < 24; i++) stepCrowd(crowd, 1 / 60, 1.2 + i / 60);
    game.controlled = players.find((p) => p.id === 'home-9');
  } else if (mode === 'end') {
    // Full time: ending screen, final score 2-1, scorers listed, the result
    // line, restart hint, crowd still cheering.
    midfieldPositions(game);
    match.score.home = 2;
    match.score.away = 1;
    match.clock = 0;
    match.scorers = [
      { name: 'Budi', team: 'home', minute: 1 },
      { name: 'Siti', team: 'home', minute: 2 },
      { name: 'Maya', team: 'away', minute: 2 },
    ];
    match.phase = 'end';
    match.fullTime = true;
    match.lastEvent = 'fulltime';
    resetBall(ball);
    ball.x = PITCH_CX;
    ball.y = PITCH_CY;
    crowd.excitement = 0.8;
    erupt(crowd, rng);
    for (let i = 0; i < 24; i++) stepCrowd(crowd, 1 / 60, 1.2 + i / 60);
    game.controlled = players.find((p) => p.id === 'home-10');
  }
  game.updateGameState();
}

export { PITCH_BOTTOM };
