<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Capacitor } from '@capacitor/core';
import SetupModal from './components/SetupModal.vue';
import EditorCanvas from './components/EditorCanvas.vue';
import PhoneCompanion from './components/PhoneCompanion.vue';
import type { SessionConfig, DocumentTemplate } from './types/editor';
import { App as CapApp } from '@capacitor/app';

const isPhone = ref(false);
const phoneSession = ref('');
const config = ref<SessionConfig | null>(null);
const template = ref<DocumentTemplate | null>(null);
const result = ref<{ text: string; success: boolean } | null>(null);

const extractSessionFromUrl = (rawUrl?: string | null): string => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    const s = parsed.searchParams.get('session');
    if (s) return s.trim();
  } catch {}
  const match = rawUrl.match(/[?&]session=([^&#]+)/);
  return match?.[1] ? decodeURIComponent(match[1]).trim() : '';
};

onMounted(async () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'phone' || Capacitor.isNativePlatform()) {
    isPhone.value = true;
    phoneSession.value = (params.get('session') || '').trim();
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const launch = await CapApp.getLaunchUrl();
      const launchSession = extractSessionFromUrl(launch?.url);
      if (launchSession) {
        isPhone.value = true;
        phoneSession.value = launchSession;
      }
    } catch {}

    CapApp.addListener('appUrlOpen', (data) => {
      const session = extractSessionFromUrl(data.url);
      if (session) {
        isPhone.value = true;
        phoneSession.value = session;
      }
    });
  }
});

const onStart = (cfg: SessionConfig, tpl: DocumentTemplate) => {
  config.value = cfg;
  template.value = tpl;
  result.value = null;
};

const onFinish = (text: string, success: boolean) => {
  result.value = { text, success };
  config.value = null;
};

const saveDoc = (text: string) => {
  const blob = new Blob([text], { type: 'application/msword;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'dokument.doc';
  a.click();
};
</script>

<template>
  <PhoneCompanion v-if="isPhone" :session-id="phoneSession" />
  <template v-else>
    <SetupModal v-if="!config && !result" @start="onStart" />
    <EditorCanvas v-else-if="config && template" :config="config" :template="template" @finish="onFinish" />
    <div v-else-if="result" class="done">
      <h2>{{ result.success ? 'Hotovo' : 'Vypršel čas' }}</h2>
      <textarea readonly :value="result.text" rows="12"></textarea>
      <div>
        <button @click="saveDoc(result.text)">Stáhnout .doc</button>
        <button @click="result = null">Znovu</button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.done { max-width: 640px; margin: 2rem auto; display: flex; flex-direction: column; gap: .75rem; font-family: sans-serif; }
textarea { width: 100%; padding: .75rem; font-family: Georgia, serif; }
button { margin-right: .5rem; padding: .5rem 1rem; cursor: pointer; }
</style>