<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import type { SessionConfig, DocumentTemplate, SessionStatus } from '../types/editor';
import { useFocusTimer } from '../composables/useFocusTimer';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{ config: SessionConfig; template: DocumentTemplate }>();
const emit = defineEmits<{ (e: 'finish', text: string, success: boolean): void }>();

const startText = props.config.usePresetStructure ? props.template.initialStructure : '';
const content = ref(startText);
const status = ref<SessionStatus>('active');
const remainingSec = ref(props.config.durationMinutes * 60);
const editorRef = ref<HTMLDivElement | null>(null);

const { isPhoneConnected, isPhoneLocked, phoneCheated, notifySessionFinished } = usePhoneSync(props.config.sessionId, 'desktop');

const isPhoneBlocked = computed(
  () => props.config.requirePhoneLock && (!isPhoneConnected.value || !isPhoneLocked.value || phoneCheated.value)
);

const wordCount = computed(() => {
  const plain = content.value.replace(/<[^>]*>/g, ' ').trim();
  return plain ? plain.split(/\s+/).length : 0;
});

const goalReached = computed(() => wordCount.value >= props.config.targetWords);
const isEmpty = computed(() => content.value.trim().length === 0);

const deleteChunk = () => {
  if (!editorRef.value || isPhoneBlocked.value) return;
  const text = editorRef.value.innerText;
  if (text.length > 0) {
    editorRef.value.innerText = text.slice(0, -3);
    content.value = editorRef.value.innerText;
  }
};

const { dangerProgress, resetIdle, startTracking, stopTracking } = useFocusTimer(
  props.config.inactivityLimitSeconds,
  deleteChunk,
  (s) => { status.value = s; }
);

watch([goalReached, isPhoneBlocked], ([reached, blocked]) => {
  if (reached || blocked) {
    stopTracking();
    status.value = 'active';
  } else {
    resetIdle();
    startTracking();
  }
});

const format = (cmd: string) => {
  if (isPhoneBlocked.value) return;
  document.execCommand(cmd, false);
  editorRef.value?.focus();
};

const finish = (success: boolean) => {
  stopTracking();
  if (clock) clearInterval(clock);
  notifySessionFinished();
  emit('finish', content.value, success);
};

const onInput = () => {
  if (isPhoneBlocked.value) return;
  if (editorRef.value) content.value = editorRef.value.innerText;
  if (!goalReached.value) resetIdle();
};

let clock: number | null = null;

onMounted(() => {
  if (editorRef.value) {
    editorRef.value.innerText = startText;
    if (!isPhoneBlocked.value) editorRef.value.focus();
  }
  if (!goalReached.value && !isPhoneBlocked.value) startTracking();
  clock = window.setInterval(() => {
    remainingSec.value--;
    if (remainingSec.value <= 0) finish(goalReached.value);
  }, 1000);
});

onUnmounted(() => {
  stopTracking();
  if (clock) clearInterval(clock);
});

const timeText = computed(() => {
  const m = Math.floor(remainingSec.value / 60);
  const s = remainingSec.value % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
});
</script>

<template>
  <div class="wrap" :style="{ boxShadow: `inset 0 0 ${dangerProgress * 1.5}px rgba(220,38,38,${dangerProgress / 100})` }">
    <header class="bar">
      <div>
        <button :disabled="isPhoneBlocked" @click="format('bold')"><b>B</b></button>
        <button :disabled="isPhoneBlocked" @click="format('italic')"><i>I</i></button>
        <button :disabled="isPhoneBlocked" @click="format('underline')"><u>U</u></button>
      </div>
      <div class="info">
        <span v-if="phoneCheated" class="warn">MOBIL OPUŠTĚN</span>
        <span v-else-if="props.config.requirePhoneLock && !isPhoneConnected" class="warn">MOBIL ODPOJEN</span>
        <span v-else-if="status === 'danger' && !goalReached" class="warn">MAŽE SE TEXT</span>
        <span>{{ timeText }}</span>
        <span>{{ wordCount }}/{{ config.targetWords }}</span>
        <button v-if="goalReached" class="done-btn" @click="finish(true)">Ukončit a odemknout mobil</button>
      </div>
    </header>
    <div class="paper-bg">
      <div class="paper-wrap">
        <div
          ref="editorRef"
          class="paper"
          :class="{ empty: isEmpty }"
          :data-placeholder="template.initialStructure"
          :contenteditable="!isPhoneBlocked"
          @input="onInput"
          @keydown="!goalReached && !isPhoneBlocked && resetIdle()"
        ></div>
        <div v-if="isPhoneBlocked" class="lock-overlay">
          <p>{{ phoneCheated ? 'Telefon opustil relaci.' : 'Čeká se na připojený a zamčený telefon.' }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wrap { min-height: 100vh; background: #f1f5f9; display: flex; flex-direction: column; }
.bar { background: #fff; padding: .6rem 1.2rem; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: center; }
.bar button { margin-right: .25rem; padding: .3rem .6rem; cursor: pointer; }
.info { display: flex; gap: 1rem; align-items: center; font-family: sans-serif; }
.done-btn { background: #16a34a; color: #fff; border: none; border-radius: 4px; padding: .4rem .75rem; font-weight: 600; }
.warn { color: #dc2626; font-weight: bold; }
.paper-bg { flex: 1; padding: 2rem; display: flex; justify-content: center; }
.paper-wrap { position: relative; }
.paper { position: relative; width: 210mm; min-height: 297mm; background: #fff; padding: 25mm; outline: none; font-family: Georgia, serif; font-size: 12pt; line-height: 1.6; white-space: pre-wrap; }
.paper.empty::before { content: attr(data-placeholder); color: #94a3b8; pointer-events: none; }
.lock-overlay { position: absolute; inset: 0; background: rgba(15, 23, 42, 0.72); color: #fff; display: flex; align-items: center; justify-content: center; text-align: center; padding: 2rem; font-family: sans-serif; font-size: 1.1rem; }
</style>