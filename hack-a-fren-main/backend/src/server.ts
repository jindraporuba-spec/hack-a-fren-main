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

const getOrCreateSession = (rawId: string): { id: string; state: SessionState } | null => {
  const id = String(rawId || '').trim().toLowerCase();
  if (!id) return null;
  if (!sessions.has(id)) {
    sessions.set(id, { phoneConnected: false, phoneLocked: false, phoneCheated: false });
  }
  return { id, state: sessions.get(id)! };
};

io.on('connection', (socket) => {
  socket.on('join-session', ({ sessionId, role }: { sessionId: string; role: 'desktop' | 'phone' }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    socket.join(id);

    if (role === 'phone') {
      state.phoneConnected = true;
      io.to(id).emit('phone-connected', { connected: true });
    }

    // Pošle aktuální stav celé místnosti (desktop okamžitě uvidí, pokud už je mobil zamčený)
    io.to(id).emit('session-state', state);
  });

  socket.on('phone-locked', ({ sessionId }: { sessionId: string }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    socket.join(id);
    state.phoneConnected = true;
    state.phoneLocked = true;
    state.phoneCheated = false;

    io.to(id).emit('phone-connected', { connected: true });
    io.to(id).emit('phone-locked', { locked: true });
    io.to(id).emit('session-state', state);
  });

  socket.on('phone-left', ({ sessionId }: { sessionId: string }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    state.phoneCheated = true;
    io.to(id).emit('phone-cheat-alert');
    io.to(id).emit('session-state', state);
  });

  socket.on('session-finished', ({ sessionId }: { sessionId: string }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    state.phoneLocked = false;
    state.phoneCheated = false;
    io.to(id).emit('unlock-phone');
    io.to(id).emit('session-state', state);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server :${PORT}`));