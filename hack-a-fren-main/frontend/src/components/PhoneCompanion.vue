<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue';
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

const sync = ref<ReturnType<typeof usePhoneSync> | null>(
  activeSession.value ? usePhoneSync(activeSession.value, 'phone') : null
);

const isSessionFinished = computed(() => Boolean(sync.value?.isSessionFinished));
const isPhoneLocked = computed(() => Boolean(sync.value?.isPhoneLocked));
const phoneCheated = computed(() => Boolean(sync.value?.phoneCheated));

watch(
  () => props.sessionId,
  (newId) => {
    if (newId && !activeSession.value) {
      inputSession.value = newId;
      activeSession.value = newId;
      sync.value = usePhoneSync(newId, 'phone');
    }
  }
);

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
  sync.value = usePhoneSync(id, 'phone');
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
  if (!sync.value) return;
  confirmed.value = true;
  closeBlocked.value = false;
  await sync.value.lockMobileScreen();
};

const closeApp = async () => {
  if (sync.value) {
    const exited = await sync.value.exitMobileApp();
    if (exited) return;
  }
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
      'state-done': confirmed && isSessionFinished,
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

    <!-- 4. Porušení zámku (Crimson Pink poplach) -->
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

    <!-- 5. Aktivní zámek (Navy Blue fokus režim) -->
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
  --navy