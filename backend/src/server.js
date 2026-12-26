import { createServer } from 'node:http';
import { app } from './app.js';
import { attachWebSocket } from './websocket/server.js';

const server = createServer(app);
attachWebSocket(server);

export default server;