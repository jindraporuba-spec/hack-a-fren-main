import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());
app.get('/', (_req, res) => res.send('OK'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });

interface SessionState {
  phoneConnected: boolean;
  phoneLocked: boolean;
  phoneCheated: boolean;
}

const sessions = new Map<string, SessionState>();

io.on('connection', (socket) => {
  socket.on('join-session', ({ sessionId, role }: { sessionId: string; role: 'desktop' | 'phone' }) => {
    socket.join(sessionId);
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, { phoneConnected: false, phoneLocked: false, phoneCheated: false });
    }
    const state = sessions.get(sessionId)!;
    if (role === 'phone') {
      state.phoneConnected = true;
      io.to(sessionId).emit('phone-connected', { connected: true });
    }
    socket.emit('session-state', state);
  });

  socket.on('phone-locked', ({ sessionId }: { sessionId: string }) => {
    const state = sessions.get(sessionId);
    if (state) {
      state.phoneLocked = true;
      state.phoneCheated = false;
    }
    io.to(sessionId).emit('phone-locked', { locked: true });
  });

  socket.on('phone-left', ({ sessionId }: { sessionId: string }) => {
    const state = sessions.get(sessionId);
    if (state) state.phoneCheated = true;
    io.to(sessionId).emit('phone-cheat-alert');
  });

  socket.on('session-finished', ({ sessionId }: { sessionId: string }) => {
    const state = sessions.get(sessionId);
    if (state) {
      state.phoneLocked = false;
      state.phoneCheated = false;
    }
    io.to(sessionId).emit('unlock-phone');
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server :${PORT}`));