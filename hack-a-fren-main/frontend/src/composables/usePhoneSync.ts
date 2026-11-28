import { ref, onUnmounted } from 'vue';
import { io, type Socket } from 'socket.io-client';
import { registerPlugin, Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

interface ScreenLockPlugin {
  startLock(): Promise<void>;
  stopLock(): Promise<void>;
  exitApp(): Promise<void>;
  setSystemBarsColor(options: { color: string; darkIcons: boolean }): Promise<void>;
}

const ScreenLock = registerPlugin<ScreenLockPlugin>('ScreenLock');

const resolveBackendUrl = (): string => {
  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  const host = window.location.hostname;
  if (!Capacitor.isNativePlatform() && (host === 'localhost' || host === '127.0.0.1')) {
    return 'http://localhost:3001';
  }
  return 'https://ack-a-fren-1.onrender.com';
};

const BACKEND_URL = resolveBackendUrl();

export function usePhoneSync(initialSessionId: string, role: 'desktop' | 'phone') {
  const currentSessionId = ref(initialSessionId.trim().toLowerCase());
  const isPhoneConnected = ref(false);
  const isPhoneLocked = ref(false);
  const phoneCheated = ref(false);
  const isSessionFinished = ref(false);

  const socket: Socket = io(BACKEND_URL, {
    transports: ['websocket', 'polling'],
  });

  const join = (id = currentSessionId.value, resetCheated = role === 'phone') => {
    const cleanId = id.trim().toLowerCase();
    if (!cleanId) return;
    currentSessionId.value = cleanId;
    isSessionFinished.value = false;
    if (resetCheated) {
      phoneCheated.value = false;
    }
    socket.emit('join-session', { sessionId: cleanId, role });
  };

  if (currentSessionId.value) {
    join(currentSessionId.value, true);
  }

  socket.on('connect', () => {
    if (currentSessionId.value) {
      socket.emit('join-session', { sessionId: currentSessionId.value, role });
    }
  });

  socket.on('session-state', (s: { phoneConnected: boolean; phoneLocked: boolean; phoneCheated?: boolean }) => {
    if (role === 'desktop') {
      if (s.phoneCheated) {
        phoneCheated.value = true;
        isPhoneLocked.value = false;
        isPhoneConnected.value = Boolean(s.phoneConnected);
        return;
      }
      if (!phoneCheated.value) {
        isPhoneConnected.value = Boolean(s.phoneConnected);
        isPhoneLocked.value = Boolean(s.phoneLocked);
      }
      return;
    }

    isPhoneConnected.value = Boolean(s.phoneConnected);
    isPhoneLocked.value = Boolean(s.phoneLocked);
    if (typeof s.phoneCheated === 'boolean') {
      phoneCheated.value = s.phoneCheated;
    }
  });

  socket.on('phone-connected', ({ connected }: { connected: boolean }) => {
    isPhoneConnected.value = Boolean(connected);
    if (!connected && role === 'desktop' && isPhoneLocked.value && !isSessionFinished.value) {
      isPhoneLocked.value = false;
      phoneCheated.value = true;
    }
  });

  socket.on('phone-locked', ({ locked }: { locked: boolean }) => {
    isPhoneLocked.value = Boolean(locked);
    if (locked) {
      phoneCheated.value = false;
    }
  });

  socket.on('phone-cheat-alert', () => {
    isPhoneLocked.value = false;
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

  const getPairingUrl = () => `https://focuswriterfront.onrender.com/?session=${currentSessionId.value}`;

  const markPhoneLeft = () => {
    if (role === 'phone' && isPhoneLocked.value && !isSessionFinished.value && !phoneCheated.value) {
      phoneCheated.value = true;
      isPhoneLocked.value = false;
      socket.emit('phone-left', { sessionId: currentSessionId.value });
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      markPhoneLeft();
    } else if (currentSessionId.value) {
      socket.emit('join-session', { sessionId: currentSessionId.value, role });
    }
  };

  let appStateListener: { remove: () => Promise<void> } | null = null;
  if (role === 'phone' && Capacitor.isNativePlatform()) {
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        markPhoneLeft();
      } else if (currentSessionId.value) {
        socket.emit('join-session', { sessionId: currentSessionId.value, role });
      }
    }).then((handle) => {
      appStateListener = handle;
    });
  }

  const lockMobileScreen = async (sessionOverride?: string) => {
    const targetId = (sessionOverride ?? currentSessionId.value).trim().toLowerCase();
    if (targetId) {
      currentSessionId.value = targetId;
      join(targetId, true);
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

  const exitMobileApp = async () => {
    try {
      await ScreenLock.stopLock();
    } catch {}
    try {
      await ScreenLock.exitApp();
    } catch {}
    try {
      await CapApp.exitApp();
    } catch {}
    window.close();
  };

  const updateSystemBars = async (color: string, darkIcons: boolean) => {
    try {
      await ScreenLock.setSystemBarsColor({ color, darkIcons });
    } catch {}
  };

  onUnmounted(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    appStateListener?.remove();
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
    exitMobileApp,
    updateSystemBars,
  };
}