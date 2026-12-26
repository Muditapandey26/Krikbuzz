import 'dotenv/config';
import { writeFile } from 'node:fs/promises';
import { GoogleGenAI } from '@google/genai';
import current from '../src/data/commentary.json' with { type: 'json' };

const keys = Object.keys(current);
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const res = await ai.models.generateContent({
  model: process.env.GEMINI_MODEL,
  contents: `Write 8 varied one-line cricket commentary lines for each outcome: ${keys.join(', ')}.
Use only the placeholders {batter}, {bowler} and {out} (dismissed player, wicket outcomes only).
No numbers, scores, statistics, crowd, fielder names, shot direction or match situation.`,
  config: {
    responseMimeType: 'application/json',
    responseSchema: {
      type: 'OBJECT', required: keys,
      properties: Object.fromEntries(keys.map((k) => [k, { type: 'ARRAY', items: { type: 'STRING' } }])),
    },
  },
});

const data = JSON.parse(res.text);
for (const key of keys) {
  data[key] = data[key].filter((line) => line.length <= 140 && !/\d|[{}]/.test(line.replace(/\{(batter|bowler|out)\}/g, '')));
  if (data[key].length < 4) throw new Error(`Too few usable lines for ${key}. Run again.`);
}
await writeFile(new URL('../src/data/commentary.json', import.meta.url), JSON.stringify(data, null, 2));
console.log('Saved. Now read every line before committing.');