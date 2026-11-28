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

const { isPhoneConnected, isPhoneLocked, phoneCheated, notifySessionFinished } = usePhoneSync(
  props.config.sessionId,
  'desktop'
);

const isPhoneBlocked = computed(
  () =>
    props.config.requirePhoneLock &&
    (!isPhoneConnected.value || !isPhoneLocked.value || phoneCheated.value)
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
  (s) => {
    status.value = s;
  }
);

watch([goalReached, isPhoneBlocked], ([reached, blocked]) => {
  if (blocked && editorRef.value) {
    editorRef.value.blur();
  }
  if (reached || blocked) {
    stopTracking();
    status.value = 'active';
  } else {
    resetIdle();
    startTracking();
    editorRef.value?.focus();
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

const onKeydown = (e: KeyboardEvent) => {
  if (isPhoneBlocked.value) {
    e.preventDefault();
    return;
  }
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
  <div
    class="wrap"
    :style="{
      boxShadow: `inset 0 0 ${dangerProgress * 1.4}px rgba(253,110,136,${dangerProgress / 110})`,
    }"
  >
    <header class="topbar">
      <div class="left-group">
        <div class="brand">
          <span class="brand-mark">FW</span>
          <span class="brand-name">FocusWriter</span>
        </div>
        <div class="toolbar">
          <button :disabled="isPhoneBlocked" title="Tučně" @click="format('bold')"><b>B</b></button>
          <button :disabled="isPhoneBlocked" title="Kurzíva" @click="format('italic')"><i>I</i></button>
          <button :disabled="isPhoneBlocked" title="Podtržené" @click="format('underline')"><u>U</u></button>
        </div>
      </div>

      <div class="right-group">
        <span v-if="phoneCheated" class="alert-pill">MOBIL OPUŠTĚN</span>
        <span v-else-if="props.config.requirePhoneLock && !isPhoneConnected" class="alert-pill">
          MOBIL ODPOJEN
        </span>
        <span v-else-if="status === 'danger' && !goalReached" class="alert-pill">MAŽE SE TEXT!</span>

        <div class="metric-pill words" :class="{ reached: goalReached }">
          <span class="metric-label">Poč. slov</span>
          <span class="metric-val">{{ wordCount }} / {{ config.targetWords }}</span>
        </div>

        <div class="metric-pill time">
          <span class="metric-label">Čas</span>
          <span class="metric-val">{{ timeText }}</span>
        </div>

        <button v-if="goalReached" class="finish-btn" @click="finish(true)">
          Ukončit a odemknout mobil
        </button>
      </div>
    </header>

    <div class="idle-track">
      <div
        class="idle-bar"
        :class="{ danger: status === 'danger' && !goalReached }"
        :style="{ width: `${goalReached ? 0 : dangerProgress}%` }"
      ></div>
    </div>

    <main class="desk">
      <div class="sheet-container">
        <div
          ref="editorRef"
          class="sheet"
          :class="{ empty: isEmpty }"
          :data-placeholder="template.initialStructure"
          :contenteditable="!isPhoneBlocked"
          @input="onInput"
          @keydown="onKeydown"
        ></div>

        <div v-if="isPhoneBlocked" class="lock-overlay">
          <div class="lock-box">
            <strong>
              {{
                phoneCheated
                  ? 'Telefon opustil aplikaci nebo byl odpojen'
                  : 'Čeká se na připojený a zamčený telefon'
              }}
            </strong>
            <p>
              {{
                phoneCheated
                  ? 'Psaní je pozastaveno. Otevřete FocusWriter v telefonu a znovu jej uzamkněte.'
                  : 'Psaní se odemkne ihned po potvrzení zámku na mobilu.'
              }}
            </p>
          </div>
        </div>
      </div>
    </main>

    <footer class="footer">
      <span>
        Formát: <strong>{{ template.label }}</strong> • Limit nečinnosti:
        <strong>{{ config.inactivityLimitSeconds }} s</strong>
      </span>
      <span class="char-counter">{{ content.length }} znaků</span>
    </footer>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--seal-blue);
}

.topbar {
  min-height: var(--header-height);
  background: var(--navy-blue);
  color: #ffffff;
  padding: 0.5rem 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.left-group {
  display: flex;
  align-items: center;
  gap: 1.2rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.brand-mark {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--crimson-pink);
  color: var(--navy-blue);
  font-weight: 800;
  font-size: 0.85rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.brand-name {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.toolbar {
  display: flex;
  gap: 0.35rem;
  padding-left: 1rem;
  border-left: 1px solid rgba(219, 242, 252, 0.2);
}

.toolbar button {
  width: 32px;
  height: 32px;
  border: 1px solid rgba(219, 242, 252, 0.22);
  border-radius: 7px;
  background: rgba(219, 242, 252, 0.08);
  color: #ffffff;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.15s ease;
}

.toolbar button:hover:not(:disabled) {
  background: var(--crimson-pink);
  color: var(--navy-blue);
}

.right-group {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.metric-pill {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.38rem 0.8rem;
  border-radius: var(--radius-sm);
  font-size: 0.86rem;
}

.metric-pill.words {
  background: var(--seal-blue);
  color: var(--navy-blue);
}

.metric-pill.words.reached {
  background: var(--success);
  color: #ffffff;
}

.metric-pill.time {
  background: var(--crimson-pink);
  color: var(--navy-blue);
}

.metric-label {
  font-weight: 800;
  font-size: 0.78rem;
  opacity: 0.88;
}

.metric-val {
  font-family: var(--font-mono);
  font-weight: 700;
}

.alert-pill {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  padding: 0.38rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 800;
}

.finish-btn {
  background: var(--success);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-sm);
  padding: 0.45rem 0.95rem;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);
}

.idle-track {
  height: 6px;
  width: 100%;
  background: var(--border-color);
  overflow: hidden;
}

.idle-bar {
  height: 100%;
  background: var(--navy-blue);
  transition: width 0.1s linear, background-color 0.15s ease;
}

.idle-bar.danger {
  background: var(--crimson-pink);
}

.desk {
  flex: 1;
  padding: 2rem 1.25rem;
  display: flex;
  justify-content: center;
  background: var(--seal-blue);
}

.sheet-container {
  position: relative;
  width: 100%;
  max-width: 820px;
}

.sheet {
  width: 100%;
  min-height: 66vh;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-top: 4px solid var(--crimson-pink);
  border-radius: var(--radius-md);
  padding: 2.5rem 2.85rem;
  box-shadow: var(--shadow-md);
  outline: none;
  font-family: var(--font-serif);
  font-size: 1.125rem;
  line-height: 1.75;
  color: #0f172a;
  white-space: pre-wrap;
}

.sheet.empty::before {
  content: attr(data-placeholder);
  color: var(--text-light);
  pointer-events: none;
}

.lock-overlay {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-md);
  background: rgba(7, 45, 89, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  z-index: 20;
}

.lock-box {
  background: #ffffff;
  color: var(--navy-blue);
  border: 2px solid var(--crimson-pink);
  border-radius: var(--radius-md);
  padding: 1.5rem 1.75rem;
  max-width: 390px;
  text-align: center;
  box-shadow: var(--shadow-lg);
}

.lock-box strong {
  display: block;
  font-size: 1.1rem;
  margin-bottom: 0.4rem;
}

.lock-box p {
  font-size: 0.9rem;
  color: var(--text-muted);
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

.char-counter {
  font-family: var(--font-mono);
}

@media (max-width: 640px) {
  .sheet {
    padding: 1.4rem;
  }
}
</style>