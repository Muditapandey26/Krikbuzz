export default function Scorecard({ match }) {
  const names = [match.team_a, match.team_b];
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="font-score text-3xl font-bold text-lime">{match.result}</h1>
      {match.state.scores.map((inn, i) => (
        <section key={i} className="rounded-lg border border-line bg-panel p-4">
          <h2 className="flex justify-between font-score text-2xl"><span>{names[inn.battingTeam]}</span><span>{inn.runs}/{inn.wickets}</span></h2>
          {inn.batters.filter((b) => b.balls || b.out).map((b) => (
            <p key={b.name} className="flex justify-between"><span>{b.name} <span className="text-mute">{b.out?.replace('_', ' ') ?? 'not out'}</span></span><span>{b.runs} ({b.balls})</span></p>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            {Object.entries(inn.bowlers).map(([name, b]) => (
              <p key={name} className="flex justify-between"><span>{name}</span><span>{b.wickets}/{b.runs} ({Math.floor(b.balls / 6)}.{b.balls % 6})</span></p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}