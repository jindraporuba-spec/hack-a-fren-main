<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{ sessionId: string }>();
const inputSession = ref(props.sessionId.trim());
const activeSession = ref(props.sessionId.trim());
const confirmed = ref(false);
const scanning = ref(false);
const scanError = ref('');
const videoRef = ref<HTMLVideoElement | null>(null);

let mediaStream: MediaStream | null = null;
let scanTimer: number | null = null;

const {
  isPhoneConnected,
  isPhoneLocked,
  phoneCheated,
  isSessionFinished,
  join,
  lockMobileScreen,
  exitMobileApp,
} = usePhoneSync(activeSession.value, 'phone');

const parseQrPayload = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const s = parsed.searchParams.get('session');
    if (s) return s.trim();
  } catch {}
  const match = trimmed.match(/[?&]session=([^&#]+)/);
  if (match?.[1]) return decodeURIComponent(match[1]).trim();
  return trimmed;
};

const applySessionCode = (rawCode: string) => {
  const clean = parseQrPayload(rawCode);
  if (!clean) return;
  inputSession.value = clean;
  activeSession.value = clean;
  confirmed.value = false;
  join(clean);
};

watch(
  () => props.sessionId,
  (newId) => {
    const clean = newId?.trim() || '';
    if (clean && clean !== activeSession.value) {
      applySessionCode(clean);
    }
  },
  { immediate: true }
);

const stopScanner = () => {
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  scanning.value = false;
};

const startQrScanner = async () => {
  scanError.value = '';
  const BarcodeDetectorCtor = (window as any).BarcodeDetector;
  if (!BarcodeDetectorCtor || !navigator.mediaDevices?.getUserMedia) {
    scanError.value = 'Skener není v tomto zařízení podporován – použijte fotoaparát nebo zadejte kód ručně.';
    return;
  }

  try {
    scanning.value = true;
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    });
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream;
      await videoRef.value.play();
    }

    const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
    scanTimer = window.setInterval(async () => {
      if (!videoRef.value || videoRef.value.readyState < 2) return;
      try {
        const codes = await detector.detect(videoRef.value);
        if (codes.length > 0 && codes[0].rawValue) {
          const detected = codes[0].rawValue;
          stopScanner();
          applySessionCode(detected);
        }
      } catch {}
    }, 250);
  } catch {
    stopScanner();
    scanError.value = 'Nepodařilo se spustit kameru. Povolte přístup ke kameře nebo zadejte kód ručně.';
  }
};

const connectSession = () => {
  applySessionCode(inputSession.value);
};

const lock = async () => {
  if (!activeSession.value) return;
  confirmed.value = true;
  await lockMobileScreen(activeSession.value);
};

const exitApp = async () => {
  stopScanner();
  await exitMobileApp();
};

onUnmounted(stopScanner);
</script>

<template>
  <div class="screen" @contextmenu.prevent @selectstart.prevent>
    <div v-if="isSessionFinished" class="center-box">
      <p class="lock-text">Psaní dokončeno – telefon je odemčen</p>
      <button class="exit-btn" @click="exitApp">Vypnout aplikaci</button>
    </div>

    <div v-else-if="!activeSession" class="join">
      <p>Naskenujte QR kód nebo zadejte kód z PC</p>

      <div v-if="scanning" class="scanner-box">
        <video ref="videoRef" playsinline muted class="scanner-video"></video>
        <button class="secondary-btn" @click="stopScanner">Zrušit skenování</button>
      </div>
      <template v-else>
        <button class="primary-btn" @click="startQrScanner">Naskenovat QR kód</button>
        <p v-if="scanError" class="hint">{{ scanError }}</p>
        <input v-model="inputSession" placeholder="např. a1b2c3d4" />
        <button @click="connectSession">Připojit ručně</button>
      </template>
    </div>

<div v-else-if="!confirmed" class="center-box">
      <p>Relace {{ activeSession }}</p>
      <p class="hint">
        {{ isPhoneConnected ? 'Připojeno k PC' : 'Připojuji k serveru, prosím čekejte...' }}
      </p>
      <button class="primary-btn" :disabled="!isPhoneConnected" @click="lock">
        Uzamknout telefon
      </button>
    </div>

    <div v-else class="center-box">
      <p class="lock-text">{{ isPhoneLocked ? 'Zamčeno – neopouštějte aplikaci' : 'Odemčeno' }}</p>
      <p v-if="phoneCheated" class="warn">Opuštěno</p>
      <button v-if="phoneCheated" @click="lock">Zamknout znovu</button>
    </div>
  </div>
</template>

<style scoped>
.screen {
  min-height: 100vh;
  width: 100%;
  background: #0f172a;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: sans-serif;
  padding: 1.5rem;
  user-select: none;
  box-sizing: border-box;
}

.center-box {
  width: 100%;
  max-width: 22rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.lock-text {
  font-size: 1.15rem;
  line-height: 1.5;
  text-align: center;
  margin: 0;
}

.join {
  width: 100%;
  max-width: 22rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.65rem;
}

.scanner-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
}

.scanner-video {
  width: 100%;
  max-width: 260px;
  border-radius: 10px;
  border: 2px solid #38bdf8;
  background: #000;
}

input {
  padding: 0.6rem;
  font-size: 1rem;
  text-align: center;
  margin-top: 0.4rem;
}

button {
  margin-top: 0.65rem;
  padding: 0.75rem 1.3rem;
  font-size: 1rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
}

.primary-btn {
  background: #2563eb;
  color: #fff;
  font-weight: 600;
}

.secondary-btn {
  background: #334155;
  color: #fff;
}

.exit-btn {
  background: #16a34a;
  color: #fff;
  font-weight: 600;
  margin-top: 1.1rem;
}

.warn {
  color: #f87171;
  font-weight: bold;
  margin-top: 0.5rem;
}

.hint {
  color: #94a3b8;
  font-size: 0.85rem;
  margin: 0.25rem 0;
}
.primary-btn:disabled {
  background: #334155;
  color: #94a3b8;
  cursor: not-allowed;
}
</style>