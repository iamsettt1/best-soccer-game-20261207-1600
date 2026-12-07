// Kampung Kickoff — match flow: clock, score, kickoffs, goals, full time.
// One job: the match itself, from the opening whistle to the final one.
import { GOAL_PAUSE, MATCH_SECONDS, PITCH_CX, PITCH_CY } from './config.js';
import { resetBall } from './ball.js';
import { resetFormation } from './teams.js';

export function makeMatch() {
  return {
    phase: 'title',          // title | play | goal | end
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    scorers: [],             // { name, team, minute }
    goalBanner: 0,           // seconds left on the GOAL! banner
    goalTeam: null,
    goalScorer: null,
    titleTimer: 2.5,
    lastEvent: 'kickoff',
    fullTime: false,
    frozen: false,           // shot modes freeze the clock
  };
}

export function minuteMark(clock) {
  return 1 + Math.floor((MATCH_SECONDS - clock) / 60);
}

export function kickoff(match, players, ball, kickingTeam) {
  resetFormation(players);
  resetBall(ball);
  ball.owner = kickingTeam + '-10';
  const captain = players.find((p) => p.id === ball.owner);
  if (captain) {
    captain.x = PITCH_CX - (kickingTeam === 'home' ? 14 : -14);
    captain.y = PITCH_CY;
    ball.x = PITCH_CX;
    ball.y = PITCH_CY;
  }
  match.phase = 'play';
  match.goalBanner = 0;
  match.goalTeam = null;
  match.lastEvent = 'kickoff';
}

// A goal: record it, raise the banner, and let the crowd erupt.
export function awardGoal(match, scoringTeam, scorer) {
  match.score[scoringTeam] += 1;
  match.scorers.push({ name: scorer.name, team: scoringTeam, minute: minuteMark(match.clock) });
  match.phase = 'goal';
  match.goalBanner = GOAL_PAUSE;
  match.goalTeam = scoringTeam;
  match.goalScorer = scorer;
  match.lastEvent = 'goal';
}

// Tick the clock and the goal pause. Returns 'fulltime' when the match ends,
// 'resume' when the goal pause is over and play restarts, or null.
export function stepMatch(match, players, ball, dt) {
  if (match.frozen) return null;
  if (match.phase === 'title') {
    match.titleTimer -= dt;
    if (match.titleTimer <= 0) {
      kickoff(match, players, ball, 'home');
      return 'kickoff';
    }
    return null;
  }
  if (match.phase === 'goal') {
    match.goalBanner -= dt;
    if (match.goalBanner <= 0) {
      const conceded = match.goalTeam === 'home' ? 'away' : 'home';
      kickoff(match, players, ball, conceded);
      return 'resume';
    }
    return null;
  }
  if (match.phase === 'play') {
    match.clock -= dt;
    if (match.clock <= 0) {
      match.clock = 0;
      match.phase = 'end';
      match.fullTime = true;
      match.lastEvent = 'fulltime';
      return 'fulltime';
    }
  }
  return null;
}

export function resultLine(match) {
  if (match.score.home > match.score.away) return 'Kampung Kucing win the dusk derby!';
  if (match.score.home < match.score.away) return 'Pelabuhan Biru steal it at the death!';
  return 'Honours even under the floodlights — a derby draw!';
}

export function bestPlayer(match, players) {
  const scorer = match.scorers[match.scorers.length - 1];
  if (scorer) {
    const p = players.find((q) => q.name === scorer.name && q.team === scorer.team);
    if (p) return p;
  }
  return players.find((p) => p.id === 'home-10');
}
