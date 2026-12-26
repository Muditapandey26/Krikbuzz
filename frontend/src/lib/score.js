const isBye = (b) => b.extras_type === 'bye' || b.extras_type === 'leg_bye';

export const overs = (legal) => `${Math.floor(legal / 6)}.${legal % 6}`;

export function ballLabel(b) {
  if (b.is_wicket) return 'W';
  const suffix = { wide: 'wd', no_ball: 'nb', bye: 'b', leg_bye: 'lb' }[b.extras_type] ?? '';
  return `${b.runs}${suffix}`;
}

export function summarize(balls) {
  const last = balls.at(-1);
  const mine = balls.filter((b) => b.innings === last.innings);
  const sum = (list, key) => list.reduce((total, b) => total + b[key], 0);
  const legal = mine.filter((b) => b.is_legal).length;
  const runs = sum(mine, 'runs');
  const wickets = mine.filter((b) => b.is_wicket).length;

  let pair = [last.batter, last.non_striker];
  const ran = last.batter_runs + (isBye(last) ? last.extras : 0);
  if (ran % 2) pair.reverse();
  if (last.is_legal && legal % 6 === 0) pair.reverse();
  const batters = pair.filter((name) => name !== last.dismissed_player).map((name) => {
    const faced = mine.filter((b) => b.batter === name);
    return { name, runs: sum(faced, 'batter_runs'), balls: faced.filter((b) => b.extras_type !== 'wide').length };
  });

  const bowled = mine.filter((b) => b.bowler === last.bowler);
  const bowler = {
    name: last.bowler,
    overs: overs(bowled.filter((b) => b.is_legal).length),
    runs: sum(bowled.filter((b) => !isBye(b)), 'runs'),
    wickets: bowled.filter((b) => b.is_wicket && b.wicket_type !== 'run_out').length,
  };

  const target = last.innings === 2 ? sum(balls.filter((b) => b.innings === 1), 'runs') + 1 : null;
  return {
    innings: last.innings, runs, wickets, legal, batters, bowler, target,
    runRate: legal ? ((runs * 6) / legal).toFixed(2) : '0.00',
    thisOver: mine.filter((b) => b.over_number === last.over_number),
    done: target !== null && (runs >= target || wickets === 10 || legal === 120),
  };
}