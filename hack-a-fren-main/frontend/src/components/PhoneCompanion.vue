<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{ sessionId: string }>();
const inputSession = ref((props.sessionId || '').trim());
const activeSession = ref((props.sessionId || '').trim());
const confirmed = ref(false);
const closeBlocked = ref(false);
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
  unlockNativeScreen,
  exitMobileApp,
} = usePhoneSync(activeSession.value, 'phone');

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
  inputSession.value = id;
  activeSession.value = id;
  confirmed.value = false;
  closeBlocked.value = false;
  join(id);
};

watch(
  () => props.sessionId,
  (newId) => {
    const clean = (newId || '').trim();
    if (clean && clean !== activeSession.value) {
      connectSession(clean);
    }
  },
  { immediate: true }
);

watch(isSessionFinished, async (finished) => {
  if (finished) {
    confirmed.value = true;
    await unlockNativeScreen();
  }
});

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
  const id = activeSession.value.trim();
  if (!id) return;
  join(id);
  confirmed.value = true;
  closeBlocked.value = false;
  await lockMobileScreen(id);
};

const closeApp = async () => {
  await unlockNativeScreen();
  const exited = await exitMobileApp();
  if (exited) return;
  window.close();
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
      'state-done': isSessionFinished,
    }"
    @contextmenu.prevent
    @selectstart.prevent
  >
    <!-- 1. Spárování s PC (QR kamera nebo kód) -->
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

    <!-- 2. Hotovo (odemčeno po dopsání na PC) -->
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

    <!-- 3. Připraveno k uzamčení -->
    <div v-else-if="!confirmed" class="card">
      <div class="pill">RELACE #{{ activeSession }}</div>
      <div class="icon-badge crimson">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <rect x="3" y="11" width="18" height="11" rx="2.5" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </svg>
      </div>
      <h1>Připraveno k uzamčení</h1>
      <p class="sub">
        {{
          isPhoneConnected
            ? 'Spojení s PC je aktivní. Telefon se připne na obrazovku a odemkne se až po dokončení textu.'
            : 'Připojuji k serveru, prosím čekejte...'
        }}
      </p>
      <button class="btn crimson" :disabled="!isPhoneConnected" @click="lock">Uzamknout telefon</button>
    </div>

    <!-- 4. Porušení zámku / vypnutí displeje -->
    <div v-else-if="phoneCheated" class="card card-alert">
      <div class="pill pill-light">POPLACH • ZÁMEK PŘERUŠEN</div>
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
        <span>{{ isPhoneConnected ? 'Fokus režim běží' : 'Obnovuji spojení se serverem...' }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen {
  --seal: #dbf2fc;
  --navy: #072d59;
  --crimson: #fd6e88;
  min-height: 100vh;
  width: 100%;
  background: var(--seal);
  color: var(--navy);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  font-family: system-ui, -apple-system, sans-serif;
  user-select: none;
  box-sizing: border-box;
  transition: background 0.25s ease;
}

.screen.state-locked {
  background: var(--navy);
}

.screen.state-cheated {
  background: var(--crimson);
}

.card {
  width: 100%;
  max-width: 24rem;
  background: #ffffff;
  border-radius: 20px;
  padding: 1.75rem 1.5rem;
  box-shadow: 0 18px 40px rgba(7, 45, 89, 0.14);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.75rem;
}

.card-locked {
  background: #0b3970;
  color: #ffffff;
  border: 1px solid rgba(219, 242, 252, 0.25);
}

.card-alert {
  background: #ffffff;
  color: var(--navy);
  border: 2px solid var(--crimson);
}

.pill {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: var(--seal);
  color: var(--navy);
}

.pill-seal {
  background: rgba(219, 242, 252, 0.18);
  color: var(--seal);
}

.pill-light {
  background: #ffe4ea;
  color: #be123c;
}

.icon-badge {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-badge svg {
  width: 26px;
  height: 26px;
}

.icon-badge.navy {
  background: var(--seal);
  color: var(--navy);
}

.icon-badge.crimson {
  background: #ffe4ea;
  color: #e11d48;
}

.icon-badge.seal-locked {
  background: rgba(219, 242, 252, 0.16);
  color: var(--seal);
}

.icon-badge.white-alert {
  background: #ffe4ea;
  color: #e11d48;
}

h1 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 800;
}

.sub {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.45;
  opacity: 0.85;
}

.btn {
  width: 100%;
  padding: 0.8rem 1.1rem;
  border: none;
  border-radius: 12px;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn.crimson {
  background: var(--crimson);
  color: var(--navy);
}

.btn.navy {
  background: var(--navy);
  color: #ffffff;
}

.btn.white-navy {
  background: var(--navy);
  color: #ffffff;
}

.divider {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.78rem;
  color: #64748b;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e2e8f0;
}

.code-input {
  width: 100%;
  padding: 0.7rem 0.85rem;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  font-size: 1rem;
  text-align: center;
  box-sizing: border-box;
}

.camera-box {
  position: relative;
  width: 100%;
  border-radius: 14px;
  overflow: hidden;
  background: #000;
}

.camera-box video {
  width: 100%;
  max-height: 240px;
  object-fit: cover;
  display: block;
}

.scan-frame {
  position: absolute;
  inset: 20%;
  border: 2px solid var(--crimson);
  border-radius: 12px;
  pointer-events: none;
}

.focus-bar {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: var(--seal);
  margin-top: 0.25rem;
}

.focus-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
}

.error-text,
.hint {
  margin: 0;
  font-size: 0.82rem;
  color: #e11d48;
}

.card-locked .hint {
  color: var(--seal);
}

.pulse-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>