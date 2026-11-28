import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());
app.get('/', (_req, res) => res.send('OK'));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  // Výpadek telefonu (vypnutí, ztráta sítě) se pozná nejpozději asi za 7 s.
  pingInterval: 2000,
  pingTimeout: 5000,
});

interface SessionState {
  phoneConnected: boolean;
  phoneLocked: boolean;
  phoneCheated: boolean;
}

interface SocketMeta {
  sessionId?: string;
  role?: 'desktop' | 'phone';
}

const sessions = new Map<string, SessionState>();
const socketMeta = new Map<string, SocketMeta>();

const getOrCreateSession = (rawId: string): { id: string; state: SessionState } | null => {
  const id = String(rawId || '').trim().toLowerCase();
  if (!id) return null;
  if (!sessions.has(id)) {
    sessions.set(id, { phoneConnected: false, phoneLocked: false, phoneCheated: false });
  }
  return { id, state: sessions.get(id)! };
};

io.on('connection', (socket) => {
  socketMeta.set(socket.id, {});

  socket.on('join-session', ({ sessionId, role }: { sessionId: string; role: 'desktop' | 'phone' }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    socket.join(id);
    socketMeta.set(socket.id, { sessionId: id, role });

    if (role === 'phone') {
      state.phoneConnected = true;
      if (state.phoneCheated) {
        state.phoneLocked = false;
      }
      io.to(id).emit('phone-connected', { connected: true });
    }

    io.to(id).emit('session-state', state);
  });

  socket.on('phone-locked', ({ sessionId }: { sessionId: string }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    socket.join(id);
    socketMeta.set(socket.id, { sessionId: id, role: 'phone' });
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

    socket.join(id);
    socketMeta.set(socket.id, { sessionId: id, role: 'phone' });
    state.phoneConnected = false;
    state.phoneLocked = false;
    state.phoneCheated = true;

    io.to(id).emit('phone-cheat-alert');
    io.to(id).emit('session-state', state);
  });

  socket.on('session-finished', ({ sessionId }: { sessionId: string }) => {
    const entry = getOrCreateSession(sessionId);
    if (!entry) return;
    const { id, state } = entry;

    socket.join(id);
    state.phoneLocked = false;
    state.phoneCheated = false;

    io.to(id).emit('unlock-phone');
    io.to(id).emit('session-state', state);
  });

  socket.on('disconnect', () => {
    const meta = socketMeta.get(socket.id);
    socketMeta.delete(socket.id);

    if (!meta?.sessionId || meta.role !== 'phone') return;

    // Telefon se mezitím mohl připojit znovu přes nový socket.
    const hasOtherPhone = [...socketMeta.values()].some(
      (m) => m.sessionId === meta.sessionId && m.role === 'phone'
    );
    if (hasOtherPhone) return;

    const entry = getOrCreateSession(meta.sessionId);
    if (!entry) return;
    const { id, state } = entry;

    state.phoneConnected = false;
    if (state.phoneLocked || state.phoneCheated) {
      state.phoneLocked = false;
      state.phoneCheated = true;
      io.to(id).emit('phone-cheat-alert');
    }

    io.to(id).emit('phone-connected', { connected: false });
    io.to(id).emit('session-state', state);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server :${PORT}`));