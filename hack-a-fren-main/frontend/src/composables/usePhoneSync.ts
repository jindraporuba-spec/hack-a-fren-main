import { ref, onUnmounted } from 'vue';
import { io, type Socket } from 'socket.io-client';
import { registerPlugin, Capacitor } from '@capacitor/core';

interface ScreenLockPlugin {
  startLock(): Promise<void>;
  stopLock(): Promise<void>;
}

const ScreenLock = registerPlugin<ScreenLockPlugin>('ScreenLock');

const resolveBackendUrl = (): string => {
  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  const host = window.location.hostname;
  if (!Capacitor.isNativePlatform() && host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:3001`;
  }
  return 'http://localhost:3001';
};

const BACKEND_URL = resolveBackendUrl();

export function usePhoneSync(initialSessionId: string, role: 'desktop' | 'phone') {
  const currentSessionId = ref(initialSessionId.trim());
  const isPhoneConnected = ref(false);
  const isPhoneLocked = ref(false);
  const phoneCheated = ref(false);
  const isSessionFinished = ref(false);

  const socket: Socket = io(BACKEND_URL, {
    transports: ['websocket', 'polling'],
  });

  const join = (id = currentSessionId.value) => {
    const cleanId = id.trim();
    if (!cleanId) return;
    currentSessionId.value = cleanId;
    socket.emit('join-session', { sessionId: cleanId, role });
  };

  if (currentSessionId.value) {
    join(currentSessionId.value);
  }

  socket.on('connect', () => {
    if (currentSessionId.value) {
      join(currentSessionId.value);
    }
  });

  socket.on('session-state', (s: { phoneConnected: boolean; phoneLocked: boolean; phoneCheated?: boolean }) => {
    isPhoneConnected.value = Boolean(s.phoneConnected);
    isPhoneLocked.value = Boolean(s.phoneLocked);
    if (typeof s.phoneCheated === 'boolean') {
      phoneCheated.value = s.phoneCheated;
    }
  });

  socket.on('phone-connected', ({ connected }: { connected: boolean }) => {
    isPhoneConnected.value = Boolean(connected);
  });

  socket.on('phone-locked', ({ locked }: { locked: boolean }) => {
    isPhoneLocked.value = Boolean(locked);
    if (locked) {
      phoneCheated.value = false;
    }
  });

  socket.on('phone-cheat-alert', () => {
    phoneCheated.value = true;
  });

  socket.on('unlock-phone', async () => {
    try {
      await ScreenLock.stopLock();
    } catch {}
    isPhoneLocked.value = false;
    phoneCheated.value = false;
    isSessionFinished.value = true;
  });

  const getPairingUrl = () => `focuswriter://pair?session=${currentSessionId.value}`;

  const onVisibilityChange = () => {
    if (document.hidden && role === 'phone' && isPhoneLocked.value && !isSessionFinished.value) {
      phoneCheated.value = true;
      socket.emit('phone-left', { sessionId: currentSessionId.value });
    } else if (!document.hidden && currentSessionId.value) {
      join(currentSessionId.value);
    }
  };

  const lockMobileScreen = async (sessionOverride?: string) => {
    const targetId = (sessionOverride ?? currentSessionId.value).trim();
    if (targetId) {
      currentSessionId.value = targetId;
      join(targetId);
    }

    isSessionFinished.value = false;
    phoneCheated.value = false;

    try {
      await ScreenLock.startLock();
    } catch {}

    try {
      await document.documentElement.requestFullscreen?.();
      await (navigator as any).wakeLock?.request('screen');
    } catch {}

    isPhoneLocked.value = true;
    if (currentSessionId.value) {
      socket.emit('phone-locked', { sessionId: currentSessionId.value });
    }

    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
  };

  const notifySessionFinished = () => {
    if (currentSessionId.value) {
      socket.emit('session-finished', { sessionId: currentSessionId.value });
    }
  };

  onUnmounted(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    socket.disconnect();
  });

  return {
    isPhoneConnected,
    isPhoneLocked,
    phoneCheated,
    isSessionFinished,
    join,
    getPairingUrl,
    lockMobileScreen,
    notifySessionFinished,
  };
}