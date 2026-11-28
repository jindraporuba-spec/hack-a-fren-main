<script setup lang="ts">
import { ref, computed } from 'vue';
import QrcodeVue from 'qrcode.vue';
import type { DocumentTemplate, DocumentType, SessionConfig } from '../types/editor';
import { usePhoneSync } from '../composables/usePhoneSync';

const emit = defineEmits<{ (e: 'start', config: SessionConfig, template: DocumentTemplate): void }>();

const templates: DocumentTemplate[] = [
  { id: 'essay', label: 'Esej', defaultWords: 500, defaultMinutes: 25, initialStructure: 'Název\n\nÚvod:\n\nStať:\n\nZávěr:\n' },
  { id: 'documentation', label: 'Dokumentace', defaultWords: 800, defaultMinutes: 40, initialStructure: '# Modul\n\n## Přehled\n\n## Postup\n' },
  { id: 'report', label: 'Referát', defaultWords: 600, defaultMinutes: 30, initialStructure: 'Téma:\n\n1. Úvod\n2. Body\n3. Závěr\n' },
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
  <div class="box">
    <h1>FocusWriter</h1>
    <div class="row">
      <button v-for="tpl in templates" :key="tpl.id" :class="{ active: selectedType === tpl.id }" @click="selectTemplate(tpl)">
        {{ tpl.label }}
      </button>
    </div>
    <label>Počet slov: <input type="number" v-model.number="targetWords" min="50" step="50" /></label>
    <label>Čas (min): <input type="number" v-model.number="durationMinutes" min="1" max="180" /></label>
    <label>Nečinnost (s): <input type="number" v-model.number="inactivityLimit" min="2" max="30" /></label>
    <label class="check"><input type="checkbox" v-model="usePresetStructure" /> Předvyplnit osnovu textu</label>
    <label class="check"><input type="checkbox" v-model="requirePhoneLock" /> Zamknout telefon přes QR</label>

    <div v-if="requirePhoneLock" class="qr">
      <template v-if="!isPhoneLocked">
        <QrcodeVue :value="getPairingUrl()" :size="140" />
        <small>Kód relace: {{ sessionId }}</small>
        <small>{{ isPhoneConnected ? 'Potvrďte zamknutí na mobilu' : 'Čekám na telefon...' }}</small>
      </template>
      <small v-else>Telefon zamčen</small>
    </div>

    <button class="start" :disabled="!canStart" @click="start">Spustit</button>
  </div>
</template>

<style scoped>
.box { max-width: 480px; margin: 2rem auto; display: flex; flex-direction: column; gap: .75rem; font-family: sans-serif; }
.row { display: flex; gap: .5rem; }
.row button { flex: 1; padding: .6rem; cursor: pointer; }
.row button.active { font-weight: bold; border-color: #2563eb; }
label { display: flex; justify-content: space-between; align-items: center; }
.check { justify-content: flex-start; gap: .5rem; }
.qr { display: flex; flex-direction: column; align-items: center; gap: .4rem; padding: .5rem 0; }
.start { padding: .75rem; cursor: pointer; }
</style>