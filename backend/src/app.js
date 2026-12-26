
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { matchRouter } from './routes/matches.js';
import { predictionRouter } from './routes/predictions.js';
import { chatRouter } from './routes/chat.js';
import { askRouter } from './routes/ask.js';
export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientOrigins }));
app.use(express.json({ limit: '10kb' }));

app.use('/api/auth', authRouter);
app.use('/api/matches', matchRouter);
app.use('/api/matches', predictionRouter);
app.use('/api/matches', chatRouter);
app.use('/api/matches', askRouter); // above the 404 handler

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.expose ? err.message : 'Request failed',
  });
});
