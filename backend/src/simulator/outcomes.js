const OUTCOMES = [
  [34, { type: 'runs', runs: 0 }], [32, { type: 'runs', runs: 1 }], [8, { type: 'runs', runs: 2 }],
  [1, { type: 'runs', runs: 3 }], [11, { type: 'runs', runs: 4 }], [6, { type: 'runs', runs: 6 }],
  [5, { type: 'wicket' }], [3, { type: 'wide' }], [1, { type: 'no_ball', runs: 0 }],
  [1, { type: 'bye', runs: 1 }], [2, { type: 'leg_bye', runs: 1 }],
];
const WICKETS = [[55, 'caught'], [20, 'bowled'], [13, 'lbw'], [8, 'run_out'], [4, 'stumped']];

function weighted(table, random) {
  let roll = random() * table.reduce((sum, [weight]) => sum + weight, 0);
  for (const [weight, value] of table) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return table.at(-1)[1];
}

export function pickOutcome(random = Math.random) {
  const outcome = weighted(OUTCOMES, random);
  if (outcome.type !== 'wicket') return outcome;
  const kind = weighted(WICKETS, random);
  const who = kind === 'run_out' && random() < 0.5 ? 'nonStriker' : 'striker';
  return { type: 'wicket', kind, who, runs: 0 };
}