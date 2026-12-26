# Architecture

```
Admin browser (3 s clock) -> Express on Vercel (engine) -> Supabase (transaction)
Viewers <- /ws relay on Vercel <- Supabase Realtime (private channel)
```

## Auth
Supabase Auth issues tokens. Express verifies them and reads the role from `profiles`.
Row Level Security has no browser policies; only the backend reads or writes data.

## Simulation
The browser only asks for the next ball. The server generates it with a pure engine.
`save_delivery` locks the match row and checks status, owner, session and sequence.
Another admin must explicitly take over, and only after 30 seconds of silence.

## Realtime and replay
The relay subscribes first, then reads history after `since`. Early live balls are buffered,
duplicates are dropped by `seq`, and gaps are refetched. A 10-second check recovers a lost last ball.
Vercel closes sockets at 300 seconds; clients reconnect with their last `seq`.

## Scoring rules
Wides and no-balls are not legal balls. Predictions lock at the first legal ball of an over,
using the same row lock as ball saving. Exact band 10 points, adjacent 3.

## AI
Commentary comes from a reviewed library generated once with Gemini.
Chat moderation fails closed (503). Ask Match sends only database facts, rejects numbers
absent from them, and falls back to fixed answers.

## Offline
The service worker caches the app shell. Public match data is kept in localStorage.

## At 100,000 fans
Expected pressure points are connection count across function instances, Realtime quotas,
replay queries during mass reconnects, and fan-out cost. Options: a dedicated pub/sub layer
such as Redis, persistent WebSocket servers, cached snapshots and jittered reconnects.
This has not been load-tested.