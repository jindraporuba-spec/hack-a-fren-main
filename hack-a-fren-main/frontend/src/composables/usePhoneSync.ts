import { ref, onUnmounted } from 'vue';
import { io, Socket } from 'socket.io-client';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

interface ScreenLockPlugin {
  startLock(): Promise<void>;
  stopLock(): Promise<void>;
  exitApp(): Promise<void>;
  setSystemBarsColor(options: { color: string; darkIcons: boolean }): Promise<void>;
}

const ScreenLock = registerPlugin<ScreenLockPlugin>('ScreenLock');

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001');

let sharedSocket: Socket | null = null;

function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
  }
  return sharedSocket;
}

export function usePhoneSync(sessionId: string, role: 'desktop' | 'phone') {
  const socket = getSocket();
  const currentSessionId = ref(sessionId.trim());
  const isPhoneConnected = ref(false);
  const isPhoneLocked = ref(false);
  const phoneCheated = ref(false);
  const isSessionFinished = ref(false);

  const rejoinSessionRoom = () => {
    const id = currentSessionId.value.trim();
    if (!id) return;
    if (!socket.connected) {
      socket.connect();
      return;
    }
    socket.emit('join-session', { sessionId: id, role });
  };

  const join = (id = currentSessionId.value) => {
    const cleanId = id.trim();
    if (!cleanId) return;
    currentSessionId.value = cleanId;
    isSessionFinished.value = false;
    phoneCheated.value = false;
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('join-session', { sessionId: cleanId, role });
  };

  const unlockNativeScreen = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await ScreenLock.stopLock();
    } catch {}
  };

  const triggerPhoneViolation = () => {
    if (role !== 'phone') return;
    if (!isPhoneLocked.value || isSessionFinished.value) return;

    isPhoneLocked.value = false;
    phoneCheated.value = true;
    unlockNativeScreen();

    if (currentSessionId.value) {
      socket.emit('phone-cheated', { sessionId: currentSessionId.value });
    }
  };

  const onConnect = () => {
    if (role === 'phone') {
      isPhoneConnected.value = true;
    }
    rejoinSessionRoom();
  };

  const onDisconnect = () => {
    if (role === 'phone') {
      isPhoneConnected.value = false;
    } else if (role === 'desktop') {
      // Při ztrátě spojení se serverem okamžitě zastav psaní na PC
      isPhoneConnected.value = false;
      isPhoneLocked.value = false;
    }
  };

  const onPhoneJoined = (payload?: { sessionId?: string }) => {
    if (payload?.sessionId && payload.sessionId !== currentSessionId.value) return;
    isPhoneConnected.value = true;
  };

  const onPhoneLeft = (payload?: { sessionId?: string }) => {
    if (payload?.sessionId && payload.sessionId !== currentSessionId.value) return;
    isPhoneConnected.value = false;
    isPhoneLocked.value = false;
    if (role === 'desktop' && !isSessionFinished.value) {
      phoneCheated.value = true;
    }
  };

  const onPhoneLockedEvent = (payload?: { sessionId?: string }) => {
    if (payload?.sessionId && payload.sessionId !== currentSessionId.value) return;
    isPhoneConnected.value = true;
    isPhoneLocked.value = true;
    phoneCheated.value = false;
  };

  const onPhoneCheatedEvent = (payload?: { sessionId?: string }) => {
    if (payload?.sessionId && payload.sessionId !== currentSessionId.value) return;
    if (isSessionFinished.value) return;
    isPhoneLocked.value = false;
    phoneCheated.value = true;
  };

  const onSessionFinishedEvent = async (payload?: { sessionId?: string }) => {
    if (payload?.sessionId && payload.sessionId !== currentSessionId.value) return;
    isSessionFinished.value = true;
    isPhoneLocked.value = false;
    phoneCheated.value = false;
    if (role === 'phone') {
      await unlockNativeScreen();
    }
  };

  socket.on('connect', onConnect);
  socket.on('disconnect', onDisconnect);
  socket.on('phone-joined', onPhoneJoined);
  socket.on('phone-left', onPhoneLeft);
  socket.on('phone-locked', onPhoneLockedEvent);
  socket.on('phone-cheated', onPhoneCheatedEvent);
  socket.on('session-finished', onSessionFinishedEvent);
  socket.on('session-completed', onSessionFinishedEvent);

  if (socket.connected) {
    onConnect();
  } else {
    socket.connect();
  }

  const handleVisibilityChange = () => {
    if (role !== 'phone') return;
    if (document.visibilityState === 'hidden') {
      triggerPhoneViolation();
    } else if (document.visibilityState === 'visible') {
      rejoinSessionRoom();
      // Pokud byl mobil zamčený, ale systém vypnul obrazovku / uspal aktivitu, vynutit nové zamknutí
      if (phoneCheated.value && currentSessionId.value) {
        socket.emit('phone-cheated', { sessionId: currentSessionId.value });
      }
    }
  };

  const handleWindowBlur = () => {
    if (role !== 'phone') return;
    triggerPhoneViolation();
  };

  let appStateHandle: { remove: () => Promise<void> } | null = null;

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('blur', handleWindowBlur);
  }

  if (role === 'phone' && Capacitor.isNativePlatform()) {
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        triggerPhoneViolation();
      } else {
        rejoinSessionRoom();
        if (phoneCheated.value && currentSessionId.value) {
          socket.emit('phone-cheated', { sessionId: currentSessionId.value });
        }
      }
    }).then((handle) => {
      appStateHandle = handle;
    });
  }

  const lockMobileScreen = async (id = currentSessionId.value) => {
    const cleanId = id.trim();
    if (!cleanId) return;
    currentSessionId.value = cleanId;
    isSessionFinished.value = false;
    phoneCheated.value = false;
    isPhoneLocked.value = true;

    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('join-session', { sessionId: cleanId, role: 'phone' });
    socket.emit('phone-locked', { sessionId: cleanId });

    if (Capacitor.isNativePlatform()) {
      try {
        await ScreenLock.startLock();
      } catch {}
    }
  };

  const notifySessionFinished = (id = currentSessionId.value) => {
    const cleanId = id.trim();
    if (!cleanId) return;
    socket.emit('session-finished', { sessionId: cleanId });
    socket.emit('session-completed', { sessionId: cleanId });
  };

  const exitMobileApp = async (): Promise<boolean> => {
    await unlockNativeScreen();
    if (Capacitor.isNativePlatform()) {
      try {
        await ScreenLock.exitApp();
        return true;
      } catch {}
    }
    return false;
  };

  const getPairingUrl = () => {
    const base = typeof window !== 'undefined' ? window.location.origin : BACKEND_URL;
    return `${base}/?mode=phone&session=${encodeURIComponent(currentSessionId.value)}`;
  };

  onUnmounted(() => {
    socket.off('connect', onConnect);
    socket.off('disconnect', onDisconnect);
    socket.off('phone-joined', onPhoneJoined);
    socket.off('phone-left', onPhoneLeft);
    socket.off('phone-locked', onPhoneLockedEvent);
    socket.off('phone-cheated', onPhoneCheatedEvent);
    socket.off('session-finished', onSessionFinishedEvent);
    socket.off('session-completed', onSessionFinishedEvent);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', handleWindowBlur);
    }
    if (appStateHandle) {
      appStateHandle.remove();
    }
  });

  return {
    isPhoneConnected,
    isPhoneLocked,
    phoneCheated,
    isSessionFinished,
    join,
    lockMobileScreen,
    unlockNativeScreen,
    notifySessionFinished,
    exitMobileApp,
    getPairingUrl,
  };
}