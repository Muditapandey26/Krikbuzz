# 🏏 Krikbuzz Live

### Real-Time Cricket Scoring & Fan Engagement Platform

**Krikbuzz Live** is a real-time cricket platform that makes following a match more interactive. It brings automated ball-by-ball match simulation, live score updates, fan predictions, leaderboards, AI-powered match interaction and live chat together in one application.

Instead of simply displaying scores, Krikbuzz Live gives fans opportunities to participate as the match unfolds.

## 💡 The Idea

Traditional score-following experiences are largely passive. Krikbuzz Live explores how real-time technology and interactive features can make cricket more engaging.

The platform connects three key experiences:

- **Follow:** Track ball-by-ball scores and match progress.
- **Predict:** Predict scoring ranges for upcoming overs and compete on a leaderboard.
- **Engage:** Discuss match events and interact with AI-powered match features.

## 🚀 Key Features

### 1. Live Cricket Scoring

- Automated ball-by-ball match simulation.
- Live runs, wickets, overs and innings updates.
- Match state and scorecard management.
- Cricket rules covering wides, no-balls, byes, leg-byes, wickets and free hits.

### 2. Real-Time Match Updates

- WebSocket-based live score delivery.
- Event replay to recover missed updates after disconnection.
- Offline score access with last-synced information.

### 3. Fan Predictions & Leaderboard

- Predict the scoring range for upcoming overs.
- Predictions automatically lock once an over begins.
- Track prediction points and compare rankings.

### 4. Fan Engagement

- Live match chat with moderation and rate limiting.
- AI-powered match question interface using Google Gemini.
- Automated cricket commentary.

### 5. Match Administration

- Admin authentication and protected controls.
- Start, pause, resume and end match simulation.
- Match session ownership and state validation.

## 📸 Screenshots

### Live Match Centre



### Fan Predictions & Leaderboard



## 🧰 Technology Stack

| Component               | Technology                    |
| ----------------------- | ----------------------------- |
| Frontend                | React, Vite, JavaScript       |
| Backend                 | Node.js, Express.js           |
| Database                | Supabase, PostgreSQL          |
| Real-time Communication | WebSockets, Supabase Realtime |
| Authentication          | Supabase Auth                 |
| AI Integration          | Google Gemini API             |
| Testing                 | Node.js Built-in Test Runner  |
| PWA                     | Service Workers               |

## 🏗️ Architecture

Krikbuzz Live follows a frontend-backend architecture.

- **Frontend:** Displays match information, predictions, leaderboards and fan engagement features.
- **Backend:** Handles authentication, match simulation, API requests and WebSocket connections.
- **Supabase:** Provides persistent data storage and database operations.
- **Cricket Simulator:** Applies cricket delivery rules and generates match states.
- **Real-time Layer:** Broadcasts match events and supports replay for reconnecting clients.

For a detailed overview, see [ARCHITECTURE.md](ARCHITECTURE.md).

## 📁 Project Structure

```text
Krikbuzz/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── simulator/
│   │   └── websocket/
│   ├── scripts/
│   ├── supabase/
│   └── tests/
├── frontend/
│   ├── public/
│   └── src/
├── screenshots/
├── ARCHITECTURE.md
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

- Node.js and npm
- A Supabase project
- Google Gemini API key for AI-powered features

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Krikbuzz
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Configure the required environment variables using `backend/.env.example`.

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables using `frontend/.env.example`.

Start the frontend:

```bash
npm run dev
```

### 4. Database Setup

Use the SQL scripts in `backend/supabase/` to configure the required database objects in your Supabase project.

## 🧪 Testing

**Backend tests**

```bash
cd backend
npm test
```

**Live API contract and integration test**

```bash
node --env-file=.env.test --test tests/smoke.live.js
```

**Frontend production build**

```bash
cd frontend
npm run build
```

## 🎯 Hackathon Project

Krikbuzz Live was developed as a hackathon MVP to explore the combination of cricket simulation, real-time communication and interactive fan engagement.

The project brings together frontend development, backend APIs, database management, real-time event delivery, authentication and AI integration in a single application.

---

**Krikbuzz Live — More than just following the score.**
