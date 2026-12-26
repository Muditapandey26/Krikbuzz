# Krikbuzz Live

A simulated T20 cricket match centre. It does not show real match data.

## Features
Fan and admin roles, live ball-by-ball feed with replay, over predictions and leaderboard,
moderated fan chat, commentary, Ask Match, final scorecard and an offline scorecard (PWA).

## Stack
React, Vite, Tailwind, Express, ws, Supabase, Gemini, Vercel.

## Setup
1. Run in the Supabase SQL Editor, in order: `schema.sql`, `functions.sql`, `predictions.sql`,
   `chat.sql`, `commentary.sql`, `end.sql` (all in `supabase/`).
2. Copy each `.env.example` to `.env` and fill it in.
3. In `backend`: `npm install`, `npm run dev`. In `frontend`: `npm install`, `npm run dev`.

Backend variables: `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
Frontend variables: `VITE_API_URL`, `VITE_WS_URL`.

## Admin
Sign up, then set `role = 'admin'` for that profile in Supabase. Open `/admin` and press start.
Keep that page open: it drives the simulator, one ball every 3 seconds.

## Deploy
Two Vercel projects from this repo, with root directories `backend` (preset Other) and `frontend` (Vite).

## Limitations
- Balls stop when the admin's browser closes, sleeps or leaves `/admin`.
- Background throttling or a slow network can stretch the 3-second gap.
- End deletes balls, chat and predictions; only the scorecard and leaderboard stay.
- Login and Ask rate limits are per server instance.

## Screenshots
_To be added._
