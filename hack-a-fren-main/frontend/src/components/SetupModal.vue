<script setup lang="ts">
import { ref, computed } from 'vue';
import QrcodeVue from 'qrcode.vue';
import type { DocumentTemplate, DocumentType, SessionConfig } from '../types/editor';
import { usePhoneSync } from '../composables/usePhoneSync';

const emit = defineEmits<{
  (e: 'start', config: SessionConfig, template: DocumentTemplate): void;
  (e: 'back'): void;
}>();

const templates: DocumentTemplate[] = [
  { id: 'essay', label: 'Esej', defaultWords: 500, defaultMinutes: 25, initialStructure: 'Název\n\nÚvod:\n\nStať:\n\nZávěr:\n' },
  { id: 'documentation', label: 'Dokumentace', defaultWords: 800, defaultMinutes: 40, initialStructure: '# Modul\n\n## Přehled\n\n## Postup\n' },
  { id: 'report', label: 'Referát', defaultWords: 600, defaultMinutes: 30, initialStructure: 'Téma:\n\n1. Úvod\n2. Body\n3. Závěr\n' },
];

const difficulties = [
  { id: 'easy', label: 'Lehká (10 s)', seconds: 10 },
  { id: 'medium', label: 'Střední (5 s)', seconds: 5 },
  { id: 'hard', label: 'Těžká (3 s)', seconds: 3 },
];

const selectedType = ref<DocumentType>('essay');
const targetWords = ref(500);
const durationMinutes = ref(25);
const inactivityLimit = ref(5);
const usePresetStructure = ref(false);
const requirePhoneLock = ref(true);

const sessionId =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);

const { isPhoneConnected, isPhoneLocked, getPairingUrl } = usePhoneSync(sessionId, 'desktop');
const currentTemplate = computed(() => templates.find((t) => t.id === selectedType.value)!);

const selectTemplate = (tpl: DocumentTemplate) => {
  selectedType.value = tpl.id;
  targetWords.value = tpl.defaultWords;
  durationMinutes.value = tpl.defaultMinutes;
};

const canStart = computed(() => !requirePhoneLock.value || (isPhoneConnected.value && isPhoneLocked.value));

const start = () => {
  if (!canStart.value) return;
  emit(
    'start',
    {
      docType: selectedType.value,
      targetWords: targetWords.value,
      durationMinutes: durationMinutes.value,
      inactivityLimitSeconds: inactivityLimit.value,
      usePresetStructure: usePresetStructure.value,
      requirePhoneLock: requirePhoneLock.value,
      sessionId,
    },
    currentTemplate.value
  );
};
</script>

<template>
  <div class="layout">
    <header class="topbar">
      <button class="logo-btn" @click="emit('back')">FocusWriter</button>
      <span class="step-badge">Krok 1 / 2 • Nastavení podmínek</span>
    </header>

    <main class="main-area">
      <div class="setup-card">
        <h2>Nastavení psaní</h2>

        <div class="field-group">
          <span class="field-label">Druh formátu</span>
          <div class="pill-row">
            <button
              v-for="tpl in templates"
              :key="tpl.id"
              type="button"
              :class="{ active: selectedType === tpl.id }"
              @click="selectTemplate(tpl)"
            >
              {{ tpl.label }}
            </button>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">Obtížnost (limit nečinnosti)</span>
          <div class="pill-row">
            <button
              v-for="diff in difficulties"
              :key="diff.id"
              type="button"
              :class="{ active: inactivityLimit === diff.seconds }"
              @click="inactivityLimit = diff.seconds"
            >
              {{ diff.label }}
            </button>
          </div>
        </div>

        <div class="two-cols">
          <label class="num-field">
            <span>Počet slov</span>
            <input type="number" v-model.number="targetWords" min="50" step="50" />
          </label>
          <label class="num-field">
            <span>Čas (min)</span>
            <input type="number" v-model.number="durationMinutes" min="1" max="180" />
          </label>
        </div>

        <div class="toggles">
          <label class="check"><input type="checkbox" v-model="usePresetStructure" /> Předvyplnit osnovu textu</label>
          <label class="check"><input type="checkbox" v-model="requirePhoneLock" /> Zamknout telefon přes QR</label>
        </div>

        <div v-if="requirePhoneLock" class="qr-box">
          <template v-if="!isPhoneLocked">
            <div class="qr-bg">
              <QrcodeVue :value="getPairingUrl()" :size="128" />
            </div>
            <div class="qr-info">
              <strong>Kód relace: {{ sessionId }}</strong>
              <span>{{ isPhoneConnected ? 'Potvrďte zamknutí na mobilu' : 'Naskenujte QR kód v aplikaci FocusWriter' }}</span>
            </div>
          </template>
          <strong v-else class="locked-ok">✓ Telefon je připojen a zamčen</strong>
        </div>

        <button class="start-btn" :disabled="!canStart" @click="start">
          {{ canStart ? 'Přejít ke psaní →' : 'Čeká se na zamčení telefonu...' }}
        </button>
      </div>
    </main>

    <footer class="footer">
      <span>FocusWriter • Vyberte formát, obtížnost a cílový počet slov</span>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  font-family: system-ui, -apple-system, sans-serif;
}

.topbar {
  background: #dc2626;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 1.5rem;
}

.logo-btn {
  background: rgba(255, 255, 255, 0.16);
  border: none;
  color: #fff;
  font-size: 1.2rem;
  font-weight: 800;
  padding: 0.35rem 0.8rem;
  border-radius: 6px;
  cursor: pointer;
}

.step-badge {
  font-size: 0.9rem;
  font-weight: 500;
}

.main-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
}

.setup-card {
  width: 100%;
  max-width: 470px;
  background: #ef4444;
  color: #fff;
  border-radius: 16px;
  padding: 1.75rem;
  box-shadow: 0 14px 30px rgba(220, 38, 38, 0.22);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.setup-card h2 {
  margin: 0;
  text-align: center;
  font-size: 1.45rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field-label {
  font-size: 0.85rem;
  font-weight: 600;
  opacity: 0.92;
}

.pill-row {
  display: flex;
  gap: 0.45rem;
}

.pill-row button {
  flex: 1;
  padding: 0.55rem 0.4rem;
  border: 2px solid rgba(255, 255, 255, 0.35);
  background: rgba(15, 23, 42, 0.16);
  color: #fff;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
}

.pill-row button.active {
  background: #fff;
  color: #b91c1c;
  border-color: #fff;
}

.two-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.num-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.85rem;
  font-weight: 600;
}

.num-field input {
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  border: none;
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}

.toggles {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-size: 0.92rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.qr-box {
  background: rgba(15, 23, 42, 0.22);
  border-radius: 12px;
  padding: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.qr-bg {
  background: #fff;
  padding: 6px;
  border-radius: 8px;
  display: flex;
}

.qr-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.85rem;
}

.locked-ok {
  font-size: 1rem;
  padding: 0.5rem 0;
}

.start-btn {
  margin-top: 0.25rem;
  padding: 0.85rem;
  border: none;
  border-radius: 10px;
  background: #0f172a;
  color: #fff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
}

.start-btn:disabled {
  background: rgba(15, 23, 42, 0.45);
  color: rgba(255, 255, 255, 0.7);
  cursor: not-allowed;
}

.footer {
  background: #dc2626;
  color: rgba(255, 255, 255, 0.9);
  padding: 0.7rem 1.5rem;
  font-size: 0.85rem;
}
</style>