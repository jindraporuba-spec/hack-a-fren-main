<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import QrcodeVue from 'qrcode.vue';
import type { DocumentTemplate, DocumentType, SessionConfig } from '../types/editor';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{
  initialDocType?: DocumentType;
}>();

const emit = defineEmits<{
  (e: 'start', config: SessionConfig, template: DocumentTemplate): void;
  (e: 'back'): void;
}>();

const templates: DocumentTemplate[] = [
  {
    id: 'essay',
    label: 'Esej',
    description: 'Souvislá úvaha s úvodem, statí a závěrem',
    defaultWords: 500,
    defaultMinutes: 25,
    initialStructure: 'Název\n\nÚvod:\n\nStať:\n\nZávěr:\n',
  },
  {
    id: 'documentation',
    label: 'Dokumentace',
    description: 'Technický přehled, architektura a postup',
    defaultWords: 800,
    defaultMinutes: 40,
    initialStructure: '# Modul\n\n## Přehled\n\n## Postup\n',
  },
  {
    id: 'report',
    label: 'Referát',
    description: 'Strukturovaný zápis tématu a bodů',
    defaultWords: 600,
    defaultMinutes: 30,
    initialStructure: 'Téma:\n\n1. Úvod\n2. Body\n3. Závěr\n',
  },
  {
    id: 'freewrite',
    label: 'Volné psaní',
    description: 'Rychlý blok bez osnovy pro rozpsání myšlenek',
    defaultWords: 250,
    defaultMinutes: 10,
    initialStructure: '',
  },
];

const difficulties = [
  { id: 'easy', label: 'Lehká • 10 s', seconds: 10 },
  { id: 'medium', label: 'Střední • 5 s', seconds: 5 },
  { id: 'hard', label: 'Těžká • 3 s', seconds: 3 },
];

const selectedType = ref<DocumentType>(props.initialDocType || 'essay');
const initialTpl = templates.find((t) => t.id === selectedType.value) || templates[0];

const targetWords = ref(initialTpl.defaultWords);
const durationMinutes = ref(initialTpl.defaultMinutes);
const inactivityLimit = ref(5);
const usePresetStructure = ref(selectedType.value !== 'freewrite');
const requirePhoneLock = ref(true);

const sessionId =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);

const { isPhoneConnected, isPhoneLocked, getPairingUrl } = usePhoneSync(sessionId, 'desktop');
const currentTemplate = computed(
  () => templates.find((t) => t.id === selectedType.value) || templates[0]
);

const selectTemplate = (tpl: DocumentTemplate) => {
  selectedType.value = tpl.id;
  targetWords.value = tpl.defaultWords;
  durationMinutes.value = tpl.defaultMinutes;
  if (tpl.id === 'freewrite') {
    usePresetStructure.value = false;
  }
};

watch(
  () => props.initialDocType,
  (newType) => {
    if (!newType) return;
    const tpl = templates.find((t) => t.id === newType);
    if (tpl) selectTemplate(tpl);
  }
);

const canStart = computed(
  () => !requirePhoneLock.value || (isPhoneConnected.value && isPhoneLocked.value)
);

const start = () => {
  if (!canStart.value) return;
  emit(
    'start',
    {
      docType: selectedType.value,
      targetWords: Math.max(10, Number(targetWords.value) || 500),
      durationMinutes: Math.max(1, Number(durationMinutes.value) || 25),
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
      <button class="brand-btn" title="Zpět na úvod" @click="emit('back')">
        <span class="brand-mark">FW</span>
        <span class="brand-name">FocusWriter</span>
      </button>
      <div class="header-right">
        <span class="step-pill">Krok 1 z 2 • Podmínky psaní</span>
        <button class="back-link" @click="emit('back')">← Zpět</button>
      </div>
    </header>

    <main class="main-area">
      <div class="setup-card">
        <div class="card-accent-bar"></div>
        <div class="card-body">
          <div class="card-head">
            <h1>Nastavení psaní</h1>
            <p>Vyberte formát, limit nečinnosti a spárujte mobilní telefon.</p>
          </div>

          <div class="field-group">
            <span class="field-label">Druh formátu</span>
            <div class="pill-row cols-4">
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
            <small class="tpl-hint">{{ currentTemplate.description }}</small>
          </div>

          <div class="field-group">
            <span class="field-label">Obtížnost (limit nečinnosti)</span>
            <div class="pill-row cols-3">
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
              <input type="number" v-model.number="targetWords" min="10" step="50" />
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
              <span>Vyžadovat uzamčení telefonu přes QR kód</span>
            </label>
          </div>

          <div v-if="requirePhoneLock" class="qr-panel" :class="{ locked: isPhoneLocked }">
            <template v-if="!isPhoneLocked">
              <div class="qr-frame">
                <QrcodeVue :value="getPairingUrl()" :size="122" />
              </div>
              <div class="qr-details">
                <span class="code-badge">Kód relace: {{ sessionId }}</span>
                <strong>
                  {{ isPhoneConnected ? 'Telefon připojen — potvrďte zámek' : 'Naskenujte QR kód v mobilu' }}
                </strong>
                <p>
                  {{
                    isPhoneConnected
                      ? 'Klepněte na „Uzamknout telefon“ na displeji mobilu.'
                      : 'Otevřete aplikaci FocusWriter v telefonu a naskenujte kód.'
                  }}
                </p>
              </div>
            </template>
            <div v-else class="locked-banner">
              <span class="check-icon">✓</span>
              <div>
                <strong>Telefon je připojen a uzamčen</strong>
                <p>Můžete spustit soustředěné psaní.</p>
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
      <span>Relace {{ sessionId }}</span>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--seal-blue);
}

.topbar {
  height: var(--header-height);
  background: var(--navy-blue);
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
  border-radius: 10px;
  background: var(--crimson-pink);
  color: var(--navy-blue);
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
  gap: 0.9rem;
}

.step-pill {
  background: rgba(219, 242, 252, 0.14);
  color: var(--seal-blue);
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
}

.back-link {
  background: transparent;
  border: 1px solid rgba(219, 242, 252, 0.35);
  color: #ffffff;
  border-radius: var(--radius-sm);
  padding: 0.35rem 0.75rem;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}

.main-area {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  background: var(--seal-blue);
}

.setup-card {
  width: 100%;
  max-width: 540px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.card-accent-bar {
  height: 6px;
  background: linear-gradient(90deg, var(--crimson-pink) 0%, var(--navy-blue) 50%, var(--crimson-pink) 100%);
}

.card-body {
  padding: 1.8rem 2rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.card-head h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--navy-blue);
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
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--navy-blue);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pill-row {
  display: grid;
  gap: 0.5rem;
}

.pill-row.cols-4 {
  grid-template-columns: repeat(4, 1fr);
}

.pill-row.cols-3 {
  grid-template-columns: repeat(3, 1fr);
}

.pill-row button {
  padding: 0.6rem 0.45rem;
  border: 1.5px solid var(--border-color);
  background: var(--seal-blue);
  color: var(--navy-blue);
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pill-row button:hover {
  border-color: var(--crimson-pink);
}

.pill-row button.active {
  background: var(--crimson-pink);
  border-color: var(--crimson-pink);
  color: var(--navy-blue);
  box-shadow: 0 4px 12px rgba(253, 110, 136, 0.28);
}

.tpl-hint {
  font-size: 0.78rem;
  color: var(--text-muted);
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
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--navy-blue);
}

.num-field input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--seal-blue);
  color: var(--navy-blue);
  font-family: var(--font-mono);
  font-size: 1rem;
  font-weight: 700;
}

.num-field input:focus {
  outline: none;
  border-color: var(--navy-blue);
  background: #ffffff;
}

.toggles {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--navy-blue);
  cursor: pointer;
}

.check input[type='checkbox'] {
  width: 17px;
  height: 17px;
  accent-color: var(--crimson-pink);
}

.qr-panel {
  background: var(--seal-blue);
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 0.95rem;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.qr-panel.locked {
  background: var(--success-soft);
  border-color: #99f6e4;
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
  background: var(--navy-blue);
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  padding: 0.15rem 0.55rem;
  border-radius: 6px;
}

.qr-details strong {
  font-size: 0.92rem;
  color: var(--navy-blue);
}

.qr-details p {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.4;
}

.locked-banner {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  color: #115e59;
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
  font-size: 0.94rem;
}

.locked-banner p {
  font-size: 0.8rem;
  opacity: 0.85;
}

.submit-btn {
  margin-top: 0.2rem;
  padding: 0.9rem;
  border: none;
  border-radius: var(--radius-md);
  background: var(--navy-blue);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.submit-btn:hover:not(:disabled) {
  background: var(--navy-deep);
}

.submit-btn:disabled {
  background: #cbd5e1;
  color: #64748b;
  cursor: not-allowed;
}

.footer {
  height: var(--footer-height);
  background: var(--navy-blue);
  color: var(--seal-blue);
  padding: 0 1.75rem;
  font-size: 0.82rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

@media (max-width: 560px) {
  .pill-row.cols-4 {
    grid-template-columns: repeat(2, 1fr);
  }
  .qr-panel {
    flex-direction: column;
    text-align: center;
  }
  .code-badge {
    align-self: center;
  }
}
</style>