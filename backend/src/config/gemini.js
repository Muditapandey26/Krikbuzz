import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let client;

export function generate({ contents, config }) {
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client.models.generateContent({
    model: env.geminiModel,
    contents,
    config: { ...config, abortSignal: AbortSignal.timeout(6000) },
  });
}