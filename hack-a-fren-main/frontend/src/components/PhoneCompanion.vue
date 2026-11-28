<script setup lang="ts">
import { ref, watch, watchEffect, onUnmounted } from 'vue';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{ sessionId: string }>();
const inputSession = ref(props.sessionId);
const activeSession = ref(props.sessionId);
const confirmed = ref(false);
const closeBlocked = ref(false);
const scanning = ref(false);
const scanError = ref('');
const videoRef = ref<HTMLVideoElement | null>(null);

let mediaStream: MediaStream | null = null;
let scanTimer: number | null = null;

const {
  isPhoneLocked,
  phoneCheated,
  isSessionFinished,
  join,
  lockMobileScreen,
  exitMobileApp,
  updateSystemBars,
} = usePhoneSync(activeSession.value, 'phone');

watch(
  () => props.sessionId,
  (newId) => {
    if (newId && !activeSession.value) {
      inputSession.value = newId;
      activeSession.value = newId;
      join(newId);
    }
  }
);

watchEffect(() => {
  const isLocked = confirmed.value && isPhoneLocked.value && !phoneCheated.value && !isSessionFinished.value;
  const isCheated = confirmed.value && phoneCheated.value && !isSessionFinished.value;

  if (isCheated) {
    updateSystemBars('#FD6E88', true);
    document.body.style.backgroundColor = '#FD6E88';
  } else if (isLocked) {
    updateSystemBars('#072D59', false);
    document.body.style.backgroundColor = '#072D59';
  } else {
    updateSystemBars('#DBF2FC', true);
    document.body.style.backgroundColor = '#DBF2FC';
  }
});

const stopScanner = () => {
  scanning.value = false;
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
};

const connectSession = (customId?: string) => {
  const id = (customId ?? inputSession.value).trim();
  if (!id) return;
  stopScanner();
  activeSession.value = id;
  confirmed.value = false;
  closeBlocked.value = false;
  join(id);
};

const startScanner = async () => {
  scanError.value = '';
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    });
    scanning.value = true;
    await new Promise((r) => setTimeout(r, 100));
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream;
      await videoRef.value.play();
    }

    if ('BarcodeDetector' in window) {
      const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
      scanTimer = window.setInterval(async () => {
        if (!videoRef.value || videoRef.value.readyState < 2) return;
        try {
          const barcodes = await detector.detect(videoRef.value);
          if (barcodes.length > 0) {
            const raw: string = barcodes[0].rawValue || '';
            const match = raw.match(/session=([a-zA-Z0-9_-]+)/);
            const extracted = match ? match[1] : raw.trim();
            if (extracted) {
              inputSession.value = extracted;
              connectSession(extracted);
            }
          }
        } catch {}
      }, 300);
    } else {
      scanError.value = 'Tento prohlížeč nepodporuje čtečku QR, zadejte kód ručně.';
    }
  } catch {
    scanError.value = 'Nelze spustit kameru. Povolte přístup ke kameře nebo zadejte kód ručně.';
    stopScanner();
  }
};

const lock = async () => {
  if (!activeSession.value) return;
  confirmed.value = true;
  closeBlocked.value = false;
  await lockMobileScreen(activeSession.value);
};

const closeApp = async () => {
  await exitMobileApp();
  closeBlocked.value = true;
};

onUnmounted(() => {
  stopScanner();
});
</script>

<template>
  <div
    class="screen"
    :class="{
      'state-locked': confirmed && isPhoneLocked && !phoneCheated && !isSessionFinished,
      'state-cheated': confirmed && phoneCheated && !isSessionFinished,
      'state-done': confirmed && isSessionFinished,
    }"
    @contextmenu.prevent
    @selectstart.prevent
  >
    <!-- 1. Spárování s PC -->
    <div v-if="!activeSession" class="card">
      <div class="pill">GUILLOTINE COMPANION</div>

      <template v-if="!scanning">
        <div class="icon-badge navy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </div>
        <h1>Spárovat s PC</h1>
        <p class="sub">Naskenujte QR kód z obrazovky počítače nebo zadejte kód relace ručně.</p>

        <button class="btn crimson" @click="startScanner">Naskenovat QR kód</button>

        <div class="divider"><span>nebo zadejte kód</span></div>

        <input
          v-model="inputSession"
          class="code-input"
          placeholder="např. a1b2c3d4"
          maxlength="12"
          @keyup.enter="connectSession()"
        />
        <button class="btn navy" @click="connectSession()">Připojit relaci</button>
      </template>

      <template v-else>
        <h1>Namiřte na QR kód</h1>
        <div class="camera-box">
          <video ref="videoRef" playsinline muted></video>
          <div class="scan-frame"></div>
        </div>
        <button class="btn navy" @click="stopScanner">Zrušit skenování</button>
      </template>

      <p v-if="scanError" class="error-text">{{ scanError }}</p>
    </div>

    <!-- 2. Připraveno k uzamčení -->
    <div v-else-if="!confirmed" class="card">
      <div class="pill">RELACE #{{ activeSession }}</div>
      <div class="icon-badge crimson">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <rect x="3" y="11" width="18" height="11" rx="2.5" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </svg>
      </div>
      <h1>Připraveno k uzamčení</h1>
      <p class="sub">Telefon se připne na obrazovku a odemkne se až po dokončení textu na PC.</p>
      <button class="btn crimson" @click="lock">Uzamknout telefon</button>
    </div>

    <!-- 3. Hotovo -->
    <div v-else-if="isSessionFinished" class="card">
      <div class="pill">RELACE DOKONČENA</div>
      <div class="icon-badge navy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h1>Text dokončen!</h1>
      <p class="sub">Gilotina byla zastavena a váš telefon je opět bezpečně odemčen.</p>
      <button class="btn navy" @click="closeApp">Zavřít aplikaci</button>
      <p v-if="closeBlocked" class="hint">Aplikaci můžete nyní bezpečně zavřít.</p>
    </div>

    <!-- 4. Porušení zámku -->
    <div v-else-if="phoneCheated" class="card card-alert">
      <div class="pill pill-light">POPLACH • ZÁMEK PORUŠEN</div>
      <div class="icon-badge white-alert">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </div>
      <h1>Aplikace opuštěna!</h1>
      <p class="sub">Psaní na PC bylo pozastaveno. Uzamkněte telefon znovu pro pokračování.</p>
      <button class="btn white-navy" @click="lock">Zamknout znovu</button>
    </div>

    <!-- 5. Aktivní zámek -->
    <div v-else class="card card-locked">
      <div class="pill pill-seal">RELACE #{{ activeSession }} • AKTIVNÍ</div>
      <div class="pulse-wrap">
        <div class="icon-badge seal-locked">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <rect x="3" y="11" width="18" height="11" rx="2.5" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
      </div>
      <h1>Telefon uzamčen</h1>
      <p class="sub">Neopouštějte tuto obrazovku. Soustřeďte se na psaní na počítači.</p>
      <div class="focus-bar">
        <span class="focus-dot"></span>
        <span>Fokus režim běží</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen {
  --seal: #DBF2FC;
  --navy: #072D59;
  --crimson: #FD6E88;

  min-height: 100dvh;
  box-sizing: border-box;
  padding: calc(1.5rem + env(safe-area-inset-top)) 1.5rem calc(1.5rem + env(safe-area-inset-bottom));
  background-color: var(--seal);
  background-image:
    radial-gradient(circle at 15% 15%, rgba(253, 110, 136, 0.14) 0%, transparent 45%),
    radial-gradient(circle at 85% 85%, rgba(7, 45, 89, 0.08) 0%, transparent 50%);
  color: var(--navy);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  user-select: none;
  touch-action: none;
  transition: background-color 0.35s ease, color 0.35s ease;
}

.screen.state-locked {
  background-color: var(--navy);
  background-image: radial-gradient(circle at 50% 35%, rgba(219, 242, 252, 0.12) 0%, transparent 60%);
  color: var(--seal);
}

.screen.state-cheated {
  background-color: var(--crimson);
  background-image: radial-gradient(circle at 50% 25%, rgba(255, 255, 255, 0.25) 0%, transparent 60%);
  color: var(--navy);
}

.screen.state-done {
  background-color: var(--seal);
  color: var(--navy);
}

.card {
  width: 100%;
  max-width: 360px;
  background: rgba(255, 255, 255, 0.78);
  border: 2px solid var(--navy);
  box-shadow: 0 10px 0 var(--navy);
  border-radius: 24px;
  padding: 2rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.95rem;
  backdrop-filter: blur(8px);
}

.card-locked {
  background: rgba(7, 45, 89, 0.65);
  border: 2px solid rgba(219, 242, 252, 0.3);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
}

.card-alert {
  background: rgba(255, 255, 255, 0.94);
  border: 2px solid var(--navy);
  box-shadow: 0 10px 0 var(--navy);
}

.pill {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  background: var(--seal);
  color: var(--navy);
  border: 1.5px solid var(--navy);
}

.pill.pill-seal {
  background: rgba(219, 242, 252, 0.14);
  color: var(--seal);
  border-color: rgba(219, 242, 252, 0.45);
}

.pill.pill-light {
  background: var(--crimson);
  color: var(--navy);
  border-color: var(--navy);
}

h1 {
  margin: 0.1rem 0 0;
  font-size: 1.6rem;
  font-weight: 900;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.sub {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.45;
  opacity: 0.85;
}

.divider {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.65;
  margin: 0.25rem 0;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1.5px;
  background: var(--navy);
  opacity: 0.3;
}

.code-input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.85rem 1rem;
  border-radius: 14px;
  border: 2px solid var(--navy);
  background: #ffffff;
  color: var(--navy);
  font-size: 1.15rem;
  font-weight: 800;
  font-family: monospace;
  text-align: center;
  letter-spacing: 0.15em;
  outline: none;
}

.code-input:focus {
  box-shadow: 0 0 0 3px rgba(253, 110, 136, 0.45);
}

.btn {
  width: 100%;
  padding: 0.9rem 1.4rem;
  border-radius: 14px;
  border: 2px solid var(--navy);
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--navy);
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 var(--navy);
}

.btn.crimson {
  background: var(--crimson);
  color: var(--navy);
}

.btn.navy {
  background: var(--navy);
  color: var(--seal);
}

.btn.white-navy {
  background: var(--navy);
  color: #ffffff;
}

.camera-box {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 18px;
  overflow: hidden;
  border: 2px solid var(--navy);
  background: var(--navy);
}

.camera-box video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scan-frame {
  position: absolute;
  inset: 18%;
  border: 3px solid var(--crimson);
  border-radius: 16px;
  box-shadow: 0 0 0 999px rgba(7, 45, 89, 0.45);
}

.error-text {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 700;
  color: #b91c1c;
}

.icon-badge {
  width: 70px;
  height: 70px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0.25rem 0;
  border: 2px solid var(--navy);
}

.icon-badge svg {
  width: 32px;
  height: 32px;
}

.icon-badge.crimson {
  background: var(--crimson);
  color: var(--navy);
}

.icon-badge.navy {
  background: var(--navy);
  color: var(--seal);
}

.icon-badge.seal-locked {
  background: var(--seal);
  color: var(--navy);
  border-color: var(--seal);
  border-radius: 50%;
}

.icon-badge.white-alert {
  background: var(--crimson);
  color: var(--navy);
}

.pulse-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0.4rem 0;
}

.pulse-wrap::before {
  content: '';
  position: absolute;
  width: 90px;
  height: 90px;
  border-radius: 50%;
  border: 2px solid var(--crimson);
  animation: pulse 2.4s infinite ease-out;
}

@keyframes pulse {
  0% {
    transform: scale(0.85);
    opacity: 0.95;
  }
  100% {
    transform: scale(1.4);
    opacity: 0;
  }
}

.focus-bar {
  margin-top: 0.4rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.9rem;
  border-radius: 999px;
  background: rgba(219, 242, 252, 0.12);
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--seal);
}

.focus-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--crimson);
}

.hint {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--navy);
}
</style>