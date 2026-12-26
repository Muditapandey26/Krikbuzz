// Pure cricket rules: no timers, no database. State in, new state out.
import { TEAMS } from './teams.js';
import { pickOutcome } from './outcomes.js';

const MAX_BALLS = 120; // 20 overs

function newInnings(battingTeam) {
  return {
    battingTeam, runs: 0, wickets: 0, legalBalls: 0,
    extras: { wide: 0, no_ball: 0, bye: 0, leg_bye: 0 },
    striker: 0, nonStriker: 1, nextBatter: 2,
    batters: TEAMS[battingTeam].players.map((name) => ({ name, runs: 0, balls: 0, fours: 0, sixes: 0, out: null })),
    bowlers: {}, over: 0, thisOver: [],
  };
}

export function createMatch({ startSeq = 0 } = {}) {
  return { seq: startSeq, innings: 1, status: 'live', result: null, target: null, freeHit: false, scores: [newInnings(0)] };
}

const swapEnds = (inn) => { [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker]; };

function resultText(state, inn) {
  const chasing = TEAMS[inn.battingTeam].name;
  if (inn.runs >= state.target) return `${chasing} won by ${10 - inn.wickets} wickets`;
  if (inn.runs === state.target - 1) return 'Match tied';
  return `${TEAMS[1 - inn.battingTeam].name} won by ${state.target - 1 - inn.runs} runs`;
}

export function applyDelivery(current, outcome) {
  if (current.status !== 'live') throw new Error('Match is not live');
  const state = structuredClone(current);
  const inn = state.scores[state.innings - 1];

  const over = Math.floor(inn.legalBalls / 6);
  if (inn.over !== over) Object.assign(inn, { over, thisOver: [] });

  const striker = inn.batters[inn.striker];
  const nonStriker = inn.batters[inn.nonStriker];
  const bowlerName = TEAMS[1 - inn.battingTeam].players[6 + (over % 5)];
  const bowler = (inn.bowlers[bowlerName] ??= { balls: 0, runs: 0, wickets: 0 });

  // On a free hit only a run out can dismiss a batter
  const event = state.freeHit && outcome.type === 'wicket' && outcome.kind !== 'run_out'
    ? { type: 'runs', runs: 0 } : outcome;
  const { type } = event;
  const extrasType = ['wide', 'no_ball', 'bye', 'leg_bye'].includes(type) ? type : null;
  const legal = type !== 'wide' && type !== 'no_ball';
  const byes = type === 'bye' || type === 'leg_bye';
  const batterRuns = ['runs', 'no_ball', 'wicket'].includes(type) ? event.runs ?? 0 : 0;
  const extras = !legal ? 1 : byes ? event.runs : 0;
  const total = batterRuns + extras;
  const ballNumber = (inn.legalBalls % 6) + 1;

  if (type !== 'wide') striker.balls += 1;
  striker.runs += batterRuns;
  if (batterRuns === 4) striker.fours += 1;
  if (batterRuns === 6) striker.sixes += 1;

  if (legal) { bowler.balls += 1; inn.legalBalls += 1; }
  if (!byes) bowler.runs += total;
  inn.runs += total;
  if (extrasType) inn.extras[extrasType] += extras;

  if ((batterRuns + (byes ? extras : 0)) % 2 === 1) swapEnds(inn);

  let dismissed = null;
  if (type === 'wicket') {
    dismissed = event.who === 'nonStriker' ? nonStriker : striker;
    dismissed.out = event.kind;
    inn.wickets += 1;
    if (event.kind !== 'run_out') bowler.wickets += 1;
    if (inn.wickets < 10) {
      const end = inn.batters[inn.striker].out ? 'striker' : 'nonStriker';
      inn[end] = inn.nextBatter++;
    }
  }

  if (type === 'no_ball') state.freeHit = true;
  else if (legal) state.freeHit = false;

  state.seq += 1;
  const ball = {
    seq: state.seq, innings: state.innings, over_number: over, ball_number: ballNumber,
    batter: striker.name, non_striker: nonStriker.name, bowler: bowlerName,
    runs: total, batter_runs: batterRuns, extras, extras_type: extrasType,
    is_wicket: type === 'wicket', is_legal: legal,
    wicket_type: type === 'wicket' ? event.kind : null,
    dismissed_player: dismissed?.name ?? null,
  };
  const suffix = { wide: 'wd', no_ball: 'nb', bye: 'b', leg_bye: 'lb' }[type];
  inn.thisOver.push(ball.is_wicket ? 'W' : suffix ? `${total}${suffix}` : String(total));

  if (legal && inn.legalBalls % 6 === 0) swapEnds(inn);

  const chased = state.innings === 2 && inn.runs >= state.target;
  if (chased || inn.wickets === 10 || inn.legalBalls === MAX_BALLS) {
    if (state.innings === 1) {
      Object.assign(state, { target: inn.runs + 1, innings: 2, freeHit: false });
      state.scores.push(newInnings(1));
    } else {
      Object.assign(state, { status: 'completed', result: resultText(state, inn) });
    }
  }
  return { ball, state };
}

export function nextDelivery(state, random) {
  return applyDelivery(state, pickOutcome(random));
}