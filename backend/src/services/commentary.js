import lines from '../data/commentary.json' with { type: 'json' };

const RUNS = ['dot', 'one', 'two', 'three', 'four', 'five', 'six'];

export function commentate(ball) {
  const key = ball.is_wicket ? ball.wicket_type : ball.extras_type ?? RUNS[ball.batter_runs];
  const list = lines[key];
  return list[ball.seq % list.length]
    .replaceAll('{batter}', ball.batter)
    .replaceAll('{bowler}', ball.bowler)
    .replaceAll('{out}', ball.dismissed_player ?? '');
}