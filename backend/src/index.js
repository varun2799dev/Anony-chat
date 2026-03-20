require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const registerHandlers = require('./handlers');

const PORT = process.env.PORT || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
const server = http.createServer(app);

// ─── CORS ──────────────────────────────────────────────────────────────────
const corsOptions = {
  origin: CLIENT_ORIGIN,
  methods: ['GET', 'POST'],
};
app.use(cors(corsOptions));
app.use(express.json());

// ─── Socket.IO ─────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: corsOptions,
  pingTimeout: 20000,
  pingInterval: 10000,
  transports: ['websocket', 'polling'],
});

io.on('connection', (socket) => {
  registerHandlers(io, socket);
});

// ─── REST health check ─────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/stats', (_req, res) => {
  const { queueSize } = require('./matchmaker');
  res.json({
    connectedSockets: io.engine.clientsCount,
    waitingUsers: queueSize(),
  });
});

// ─── Start ─────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`   Accepting connections from: ${CLIENT_ORIGIN}`);
});

module.exports = { app, server, io };
