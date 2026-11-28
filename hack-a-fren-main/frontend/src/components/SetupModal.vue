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
  { id: 'easy', label: 'Lehká • 10 s', seconds: 10 },
  { id: 'medium', label: 'Střední • 5 s', seconds: 5 },
  { id: 'hard', label: 'Těžká • 3 s', seconds: 3 },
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
      <button class="brand-btn" title="Zpět na úvodní obrazovku" @click="emit('back')">
        <span class="brand-mark">FW</span>
        <span class="brand-name">FocusWriter</span>
      </button>
      <div class="header-right">
        <span class="step-pill">Krok 1 z 2 • Nastavení podmínek</span>
        <button class="back-link" @click="emit('back')">← Zpět</button>
      </div>
    </header>

    <main class="main-area">
      <div class="setup-card">
        <div class="card-accent-bar"></div>
        <div class="card-body">
          <div class="card-head">
            <h1>Nastavení psaní</h1>
            <p>Zvolte typ textu, tempo a připojte mobilní telefon.</p>
          </div>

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
              <span>Cílový počet slov</span>
              <input type="number" v-model.number="targetWords" min="50" step="50" />
            </label>
            <label class="num-field">
              <span>Časový limit (min)</span>
              <input type="number" v-model.number="durationMinutes" min="1" max="180" />
            </label>
          </div>

          <div class="toggles">
            <label class="check">
              <input type="checkbox" v-model="usePresetStructure" />
              <span>Předvyplnit osnovu dokumentu</span>
            </label>
            <label class="check">
              <input type="checkbox" v-model="requirePhoneLock" />
              <span>Vyžadovat uzamčení telefonu přes QR</span>
            </label>
          </div>

          <div v-if="requirePhoneLock" class="qr-panel" :class="{ locked: isPhoneLocked }">
            <template v-if="!isPhoneLocked">
              <div class="qr-frame">
                <QrcodeVue :value="getPairingUrl()" :size="124" />
              </div>
              <div class="qr-details">
                <span class="code-badge">Kód: {{ sessionId }}</span>
                <strong>{{ isPhoneConnected ? 'Telefon připojen' : 'Čekám na naskenování' }}</strong>
                <p>
                  {{
                    isPhoneConnected
                      ? 'Klepněte na „Uzamknout telefon“ na displeji mobilu.'
                      : 'Naskenujte QR kód v aplikaci FocusWriter v telefonu.'
                  }}
                </p>
              </div>
            </template>
            <div v-else class="locked-banner">
              <span class="check-icon">✓</span>
              <div>
                <strong>Telefon je připojen a uzamčen</strong>
                <p>Můžete bezpečně spustit psaní.</p>
              </div>
            </div>
          </div>

          <button class="submit-btn" :disabled="!canStart" @click="start">
            {{ canStart ? 'Spustit psaní →' : 'Nejprve uzamkněte telefon' }}
          </button>
        </div>
      </div>
    </main>

    <footer class="footer">
      <span>FocusWriter</span>
      <span>Tip: Pokud nechcete použít mobil, zrušte zaškrtnutí QR zámku výše.</span>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-app);
}

.topbar {
  height: var(--header-height);
  background: var(--brand-dark);
  color: #ffffff;
  padding: 0 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand-btn {
  background: transparent;
  border: none;
  color: #ffffff;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0;
  cursor: pointer;
}

.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--accent-coral);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.brand-name {
  font-size: 1.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.step-pill {
  background: rgba(255, 255, 255, 0.12);
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
}

.back-link {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  border-radius: var(--radius-sm);
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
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
  max-width: 500px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.card-accent-bar {
  height: 6px;
  background: linear-gradient(90deg, var(--accent-coral) 0%, var(--brand-primary) 100%);
}

.card-body {
  padding: 1.85rem 2rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.card-head h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--brand-dark);
  letter-spacing: -0.02em;
}

.card-head p {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin-top: 0.2rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pill-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.pill-row button {
  padding: 0.6rem 0.5rem;
  border: 1.5px solid var(--border-color);
  background: var(--bg-subtle);
  color: var(--text-main);
  border-radius: var(--radius-sm);
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pill-row button:hover {
  border-color: var(--accent-coral);
}

.pill-row button.active {
  background: var(--accent-coral);
  border-color: var(--accent-coral);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.25);
}

.two-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

.num-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.num-field span {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-muted);
}

.num-field input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-main);
  font-family: var(--font-mono);
  font-size: 1rem;
  font-weight: 700;
}

.num-field input:focus {
  outline: none;
  border-color: var(--brand-primary);
  background: #ffffff;
}

.toggles {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.2rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--text-main);
  cursor: pointer;
}

.check input[type='checkbox'] {
  width: 17px;
  height: 17px;
  accent-color: var(--brand-primary);
}

.qr-panel {
  background: var(--bg-subtle);
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 0.95rem;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.qr-panel.locked {
  background: var(--success-tint);
  border-color: #a7f3d0;
}

.qr-frame {
  background: #ffffff;
  padding: 7px;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-shrink: 0;
}

.qr-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.code-badge {
  align-self: flex-start;
  background: var(--brand-tint);
  color: var(--brand-primary);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
}

.qr-details strong {
  font-size: 0.94rem;
  color: var(--text-main);
}

.qr-details p {
  font-size: 0.82rem;
  color: var(--text-muted);
  line-height: 1.4;
}

.locked-banner {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  color: #065f46;
}

.check-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--success);
  color: #ffffff;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.locked-banner strong {
  font-size: 0.95rem;
}

.locked-banner p {
  font-size: 0.82rem;
  opacity: 0.85;
}

.submit-btn {
  margin-top: 0.25rem;
  padding: 0.9rem;
  border: none;
  border-radius: var(--radius-md);
  background: var(--brand-primary);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.submit-btn:hover:not(:disabled) {
  background: var(--brand-primary-hover);
}

.submit-btn:disabled {
  background: #cbd5e1;
  color: #64748b;
  cursor: not-allowed;
}

.footer {
  height: var(--footer-height);
  background: var(--brand-dark);
  color: rgba(255, 255, 255, 0.75);
  padding: 0 1.75rem;
  font-size: 0.82rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>