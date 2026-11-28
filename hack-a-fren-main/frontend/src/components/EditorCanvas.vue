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
  <div class="wrap" :style="{ boxShadow: `inset 0 0 ${dangerProgress * 1.6}px rgba(220,38,38,${dangerProgress / 100})` }">
    <header class="bar">
      <div class="left-controls">
        <span class="logo-pill">FocusWriter</span>
        <div class="format-btns">
          <button :disabled="isPhoneBlocked" @click="format('bold')"><b>B</b></button>
          <button :disabled="isPhoneBlocked" @click="format('italic')"><i>I</i></button>
          <button :disabled="isPhoneBlocked" @click="format('underline')"><u>U</u></button>
        </div>
      </div>

      <div class="right-stats">
        <span v-if="phoneCheated" class="warn">MOBIL OPUŠTĚN</span>
        <span v-else-if="props.config.requirePhoneLock && !isPhoneConnected" class="warn">MOBIL ODPOJEN</span>
        <span v-else-if="status === 'danger' && !goalReached" class="warn">MAŽE SE TEXT</span>

        <span class="stat-words">Poč. slov: {{ wordCount }} / {{ config.targetWords }}</span>
        <span class="stat-time">Čas: {{ timeText }}</span>
        <button v-if="goalReached" class="done-btn" @click="finish(true)">Ukončit a odemknout mobil</button>
      </div>
    </header>

    <main class="paper-bg">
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
    </main>

    <footer class="footer">
      <span>Formát: {{ template.label }} • Limit nečinnosti: {{ config.inactivityLimitSeconds }} s</span>
    </footer>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  background: #f1f5f9;
  display: flex;
  flex-direction: column;
  font-family: system-ui, -apple-system, sans-serif;
}

.bar {
  background: #3b0764;
  color: #fff;
  padding: 0.7rem 1.4rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.left-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.logo-pill {
  background: rgba(255, 255, 255, 0.16);
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  font-weight: 800;
  font-size: 1.05rem;
}

.format-btns button {
  margin-right: 0.25rem;
  padding: 0.3rem 0.65rem;
  border: none;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.9);
  color: #0f172a;
  cursor: pointer;
}

.right-stats {
  display: flex;
  gap: 0.55rem;
  align-items: center;
  flex-wrap: wrap;
}

.stat-words {
  background: #2563eb;
  color: #fff;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.9rem;
}

.stat-time {
  background: #dc2626;
  color: #fff;
  padding: 0.4rem 0.75rem;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.9rem;
}

.done-btn {
  background: #16a34a;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 0.45rem 0.85rem;
  font-weight: 700;
  cursor: pointer;
}

.warn {
  background: #fef2f2;
  color: #dc2626;
  padding: 0.35rem 0.65rem;
  border-radius: 6px;
  font-weight: 800;
  font-size: 0.85rem;
}

.paper-bg {
  flex: 1;
  padding: 2rem 1rem;
  display: flex;
  justify-content: center;
}

.paper-wrap {
  position: relative;
  width: 100%;
  max-width: 820px;
}

.paper {
  position: relative;
  width: 100%;
  min-height: 62vh;
  background: #fff;
  border: 3px solid #1d4ed8;
  border-radius: 12px;
  padding: 2rem 2.25rem;
  box-sizing: border-box;
  outline: none;
  font-family: Georgia, serif;
  font-size: 12pt;
  line-height: 1.65;
  white-space: pre-wrap;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
}

.paper.empty::before {
  content: attr(data-placeholder);
  color: #94a3b8;
  pointer-events: none;
}

.lock-overlay {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.78);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
  font-size: 1.15rem;
  font-weight: 600;
}

.footer {
  background: #3b0764;
  color: rgba(255, 255, 255, 0.88);
  padding: 0.65rem 1.4rem;
  font-size: 0.85rem;
}
</style>