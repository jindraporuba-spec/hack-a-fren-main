<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { usePhoneSync } from '../composables/usePhoneSync';

const props = defineProps<{ sessionId: string }>();
const inputSession = ref(props.sessionId);
const activeSession = ref(props.sessionId);
const confirmed = ref(false);
const closeBlocked = ref(false);

const sync = ref<ReturnType<typeof usePhoneSync> | null>(
  activeSession.value ? usePhoneSync(activeSession.value, 'phone') : null
);

const isSessionFinished = computed(() => Boolean(sync.value?.isSessionFinished));
const isPhoneLocked = computed(() => Boolean(sync.value?.isPhoneLocked));
const phoneCheated = computed(() => Boolean(sync.value?.phoneCheated));

watch(
  () => props.sessionId,
  (newId) => {
    const clean = newId?.trim() || '';
    if (clean && !activeSession.value) {
      inputSession.value = clean;
      activeSession.value = clean;
      if (!sync.value) {
        sync.value = usePhoneSync(clean, 'phone');
      } else {
        sync.value.join(clean);
      }
    }
  }
);

const connectSession = () => {
  const id = inputSession.value.trim();
  if (!id) return;
  activeSession.value = id;
  confirmed.value = false;
  closeBlocked.value = false;
  if (!sync.value) {
    sync.value = usePhoneSync(id, 'phone');
  } else {
    sync.value.join(id);
  }
};

const lock = async () => {
  if (!sync.value) return;
  confirmed.value = true;
  closeBlocked.value = false;
  await sync.value.lockMobileScreen(activeSession.value);
};

const closeTab = () => {
  window.close();
  closeBlocked.value = true;
};
</script>

<template>
  <div class="screen" @contextmenu.prevent @selectstart.prevent>
    <div v-if="!activeSession" class="join">
      <p>Zadejte kód relace z PC</p>
      <input v-model="inputSession" placeholder="např. a1b2c3d4" />
      <button @click="connectSession">Připojit</button>
    </div>

    <div v-else-if="!confirmed" class="center-box">
      <p>Relace {{ activeSession }}</p>
      <button @click="lock">Uzamknout telefon</button>
    </div>

    <div v-else-if="isSessionFinished" class="center-box">
      <p>Dokončeno</p>
      <button @click="closeTab">Zavřít</button>
      <p v-if="closeBlocked" class="hint">Aplikaci můžete nyní zavřít.</p>
    </div>

    <div v-else class="center-box">
      <p class="lock-text">{{ isPhoneLocked ? 'Zamčeno – neopouštějte aplikaci' : 'Dokončeno' }}</p>
      <p v-if="phoneCheated" class="warn">Opuštěno</p>
      <button v-if="phoneCheated" @click="lock">Zamknout znovu</button>
    </div>
  </div>
</template>

<style scoped>
.screen {
  min-height: 100vh;
  width: 100%;
  background: #0f172a;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: sans-serif;
  padding: 1.5rem;
  user-select: none;
  box-sizing: border-box;
}

.center-box {
  width: 100%;
  max-width: 22rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.lock-text {
  font-size: 1.15rem;
  line-height: 1.5;
  text-align: center;
  margin: 0;
}

.join {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}

input {
  padding: 0.6rem;
  font-size: 1rem;
  text-align: center;
}

button {
  margin-top: 0.75rem;
  padding: 0.7rem 1.2rem;
  cursor: pointer;
}

.warn {
  color: #f87171;
  font-weight: bold;
  margin-top: 0.5rem;
}

.hint {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}
</style>