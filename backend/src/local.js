import server from './server.js';
import { env } from './config/env.js';

server.listen(env.port, () => {
  console.log(`API running on http://localhost:${env.port}`);
});