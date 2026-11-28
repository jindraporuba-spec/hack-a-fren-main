<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Capacitor } from '@capacitor/core';
import LandingView from './components/LandingView.vue';
import SetupModal from './components/SetupModal.vue';
import EditorCanvas from './components/EditorCanvas.vue';
import PhoneCompanion from './components/PhoneCompanion.vue';
import type { SessionConfig, DocumentTemplate, SavedProject } from './types/editor';
import { App as CapApp } from '@capacitor/app';

type ScreenStep = 'landing' | 'setup' | 'editor' | 'result';

const STORAGE_KEY = 'focuswriter_projects_v1';

const isPhone = ref(false);
const phoneSession = ref('');
const step = ref<ScreenStep>('landing');
const config = ref<SessionConfig | null>(null);
const template = ref<DocumentTemplate | null>(null);
const result = ref<{ text: string; success: boolean } | null>(null);
const savedProjects = ref<SavedProject[]>([]);

const loadProjects = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) savedProjects.value = JSON.parse(raw);
  } catch {}
};

const persistProjects = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects.value));
  } catch {}
};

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
  loadProjects();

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
  step.value = 'editor';
};

const onFinish = (text: string, success: boolean) => {
  const plain = text.trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  const firstLine = plain.split('\n')[0]?.trim() || template.value?.label || 'Bez názvu';

  if (plain.length > 0) {
    savedProjects.value.unshift({
      id: Date.now().toString(),
      title: firstLine.slice(0, 40),
      docTypeLabel: template.value?.label || 'Text',
      wordCount: words,
      text,
      createdAt: new Date().toLocaleDateString('cs-CZ'),
      success,
    });
    persistProjects();
  }

  result.value = { text, success };
  config.value = null;
  step.value = 'result';
};

const saveDoc = (text: string, filename = 'dokument.doc') => {
  const blob = new Blob([text], { type: 'application/msword;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
};

const downloadProject = (proj: SavedProject) => {
  const safeName = proj.title.replace(/[^a-zA-Z0-9áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ_-]/g, '_') || 'projekt';
  saveDoc(proj.text, `${safeName}.doc`);
};

const deleteProject = (id: string) => {
  savedProjects.value = savedProjects.value.filter((p) => p.id !== id);
  persistProjects();
};
</script>

<template>
  <PhoneCompanion v-if="isPhone" :session-id="phoneSession" />
  <template v-else>
    <LandingView
      v-if="step === 'landing'"
      :projects="savedProjects"
      @start="step = 'setup'"
      @download="downloadProject"
      @delete="deleteProject"
    />
    <SetupModal
      v-else-if="step === 'setup'"
      @back="step = 'landing'"
      @start="onStart"
    />
    <EditorCanvas
      v-else-if="step === 'editor' && config && template"
      :config="config"
      :template="template"
      @finish="onFinish"
    />
    <div v-else-if="step === 'result' && result" class="done">
      <h2>{{ result.success ? 'Hotovo' : 'Vypršel čas' }}</h2>
      <textarea readonly :value="result.text" rows="12"></textarea>
      <div class="done-actions">
        <button class="primary" @click="saveDoc(result.text)">Stáhnout .doc</button>
        <button @click="step = 'landing'">Zpět na úvod</button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.done {
  max-width: 680px;
  margin: 2.5rem auto;
  padding: 0 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  font-family: system-ui, -apple-system, sans-serif;
}
textarea {
  width: 100%;
  padding: 0.85rem;
  font-family: Georgia, serif;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  box-sizing: border-box;
}
.done-actions {
  display: flex;
  gap: 0.6rem;
}
button {
  padding: 0.6rem 1.1rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #fff;
  cursor: pointer;
  font-weight: 600;
}
button.primary {
  background: #1d4ed8;
  color: #fff;
  border-color: #1d4ed8;
}
</style>