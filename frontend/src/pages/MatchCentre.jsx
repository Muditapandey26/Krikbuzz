
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '../api/client.js';
import { useMatch } from '../context/MatchContext.jsx';
import { load, save } from '../lib/offlineCache.js';
import { ballLabel, overs, summarize } from '../lib/score.js';
import Scorecard from '../components/Scorecard.jsx';

function Chip({ ball }) {
  const tone = ball.is_wicket
    ? 'bg-wicket text-pitch'
    : ball.batter_runs >= 4
      ? 'bg-lime text-pitch'
      : 'border border-line';

  return (
    <motion.span
      initial={{ scale: 0.6 }}
      animate={{ scale: 1 }}
      className={`grid h-10 min-w-10 place-items-center rounded-full px-2 font-score text-lg ${tone}`}
    >
      {ballLabel(ball)}
    </motion.span>
  );
}

export default function MatchCentre() {
  const { status, balls, ended, savedAt } = useMatch();

  const { data } = useQuery({
    queryKey: ['matches', balls.length > 0, ended],
    queryFn: async () => {
      const result = await api('/api/matches');
      save('matches', result);
      return result;
    },
    placeholderData: () => load('matches') ?? undefined,
  });

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const card = data?.matches?.find(
    (m) => m.id === 'demo' && m.result,
  );

  if (!balls.length && card) {
    return <Scorecard match={card} />;
  }

  if (!balls.length) {
    return (
      <p role="status" className="py-16 text-center text-mute">
        {status === 'connected'
          ? 'No balls bowled yet. The score appears when an admin starts the match.'
          : 'Connecting to the match…'}
      </p>
    );
  }

  const s = summarize(balls);
  const match = data?.matches?.find((m) => m.id === 'demo');

  const teams = [
    match?.team_a ?? 'Team A',
    match?.team_b ?? 'Team B',
  ];

  const live =
    status === 'connected' && now - balls.at(-1).at < 10000;

  const synced = savedAt
    ? `, last synced ${new Date(savedAt).toLocaleTimeString()}`
    : '';

  const state = s.done
    ? 'Result'
    : live
      ? 'Live'
      : status === 'connected'
        ? 'Waiting for scorer'
        : `${status === 'offline' ? 'Offline' : 'Reconnecting'}${synced}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <section
        aria-label="Scoreboard"
        className="rounded-lg border border-line bg-panel p-4"
      >
        <p className="flex justify-between gap-2 text-sm">
          <span className={live ? 'text-lime' : 'text-mute'}>
            {state}
          </span>
          <span className="text-mute">Simulated match</span>
        </p>

        <h1 className="mt-3 text-lg font-semibold">
          {teams[s.innings - 1]} batting
        </h1>

        <p className="flex items-baseline gap-3 font-score">
          <motion.span
            key={s.runs}
            initial={{ y: -6 }}
            animate={{ y: 0 }}
            className="text-7xl font-bold"
          >
            {s.runs}/{s.wickets}
          </motion.span>

          <span className="text-2xl text-mute">
            {overs(s.legal)} overs
          </span>
        </p>

        <p className="text-mute">
          Run rate {s.runRate}
          {s.target && `, target ${s.target}`}
        </p>

        <div
          className="mt-4 flex flex-wrap gap-2"
          aria-label="This over"
        >
          {s.thisOver.map((b) => (
            <Chip key={b.seq} ball={b} />
          ))}
        </div>
      </section>

      <section
        aria-label="Players"
        className="space-y-2 rounded-lg border border-line bg-panel p-4 lg:row-span-2 lg:self-start"
      >
        {s.batters.map((b) => (
          <p key={b.name} className="flex justify-between">
            <span>{b.name}</span>
            <span className="font-score text-xl">
              {b.runs}{' '}
              <span className="text-mute">({b.balls})</span>
            </span>
          </p>
        ))}

        <p className="flex justify-between border-t border-line pt-2">
          <span>{s.bowler.name}</span>
          <span className="font-score text-xl">
            {s.bowler.wickets}/{s.bowler.runs}{' '}
            <span className="text-mute">({s.bowler.overs})</span>
          </span>
        </p>
      </section>

      <section aria-label="Ball by ball">
        <h2 className="mb-2 font-score text-2xl">
          Ball by ball
        </h2>

        <ul className="divide-y divide-line">
          {balls.slice(-30).reverse().map((b) => (
            <li key={b.seq} className="flex items-center gap-3 py-2">
              <Chip ball={b} />

              <span>
                <span className="text-mute">
                  {b.over_number}.{b.ball_number}
                </span>{' '}
                {b.bowler} to {b.batter}
                {b.is_wicket &&
                  `, ${b.dismissed_player} out (${b.wicket_type.replace('_', ' ')})`}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
