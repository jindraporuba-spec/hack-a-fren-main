<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import LandingView from './components/LandingView.vue';
import SetupModal from './components/SetupModal.vue';
import EditorCanvas from './components/EditorCanvas.vue';
import PhoneCompanion from './components/PhoneCompanion.vue';
import type { SessionConfig, DocumentTemplate, DocumentType, SavedProject } from './types/editor';

type ScreenStep = 'landing' | 'setup' | 'editor' | 'result';

const STORAGE_KEY = 'focuswriter_projects_v1';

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

const initialParams =
  typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

const isPhone = ref(
  Boolean(
    Capacitor.isNativePlatform() ||
      initialParams?.get('mode') === 'phone' ||
      initialParams?.get('session')
  )
);
const phoneSession = ref((initialParams?.get('session') || '').trim());

const step = ref<ScreenStep>('landing');
const preselectedDocType = ref<DocumentType | undefined>(undefined);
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

onMounted(async () => {
  loadProjects();

  if (Capacitor.isNativePlatform()) {
    isPhone.value = true;
    try {
      const launch = await CapApp.getLaunchUrl();
      const launchSession = extractSessionFromUrl(launch?.url);
      if (launchSession) {
        phoneSession.value = launchSession;
      }
    } catch {}

    CapApp.addListener('appUrlOpen', (data) => {
      isPhone.value = true;
      const session = extractSessionFromUrl(data.url);
      if (session) {
        phoneSession.value = session;
      }
    });
  }
});

const openSetup = (docType?: DocumentType) => {
  preselectedDocType.value = docType;
  step.value = 'setup';
};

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
      title: firstLine.slice(0, 44),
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
  const safeName =
    proj.title.replace(/[^a-zA-Z0-9áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ_-]/g, '_') || 'projekt';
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
      @start="openSetup"
      @download="downloadProject"
      @delete="deleteProject"
    />
    <SetupModal
      v-else-if="step === 'setup'"
      :initial-doc-type="preselectedDocType"
      @back="step = 'landing'"
      @start="onStart"
    />
    <EditorCanvas
      v-else-if="step === 'editor' && config && template"
      :config="config"
      :template="template"
      @finish="onFinish"
    />
    <div v-else-if="step === 'result' && result" class="result-layout">
      <header class="topbar">
        <div class="brand">
          <span class="brand-mark">FW</span>
          <span class="brand-name">FocusWriter</span>
        </div>
        <span class="status-tag" :class="{ ok: result.success }">
          {{ result.success ? '✓ Cíl splněn • Telefon odemčen' : 'Čas vypršel • Telefon odemčen' }}
        </span>
      </header>

      <main class="result-main">
        <div class="result-card">
          <h1>{{ result.success ? 'Skvělá práce, text je hotový!' : 'Časový limit vypršel' }}</h1>
          <p class="subtitle">Dokument je uložený v seznamu předchozích projektů.</p>
          <textarea readonly :value="result.text" rows="12"></textarea>
          <div class="result-actions">
            <button class="btn-primary" @click="saveDoc(result.text)">Stáhnout dokument (.doc)</button>
            <button class="btn-secondary" @click="step = 'landing'">Zpět na úvod</button>
          </div>
        </div>
      </main>

      <footer class="footer">
        <span>FocusWriter</span>
        <span>Mobilní telefon je nyní odemčený</span>
      </footer>
    </div>
  </template>
</template>

<style scoped>
.result-layout {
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

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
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

.status-tag {
  background: rgba(219, 242, 252, 0.16);
  color: var(--seal-blue);
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 700;
}

.status-tag.ok {
  background: var(--success);
  color: #ffffff;
}

.result-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  background: var(--seal-blue);
}

.result-card {
  width: 100%;
  max-width: 740px;
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 2rem;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.result-card h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--navy-blue);
}

.subtitle {
  font-size: 0.9rem;
  color: var(--text-muted);
}

textarea {
  width: 100%;
  padding: 1.1rem 1.25rem;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--seal-blue);
  font-family: var(--font-serif);
  font-size: 1.05rem;
  line-height: 1.7;
  color: #0f172a;
  resize: vertical;
}

.result-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.35rem;
  flex-wrap: wrap;
}

.btn-primary {
  background: var(--navy-blue);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-sm);
  padding: 0.7rem 1.25rem;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-secondary {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  border: none;
  border-radius: var(--radius-sm);
  padding: 0.7rem 1.25rem;
  font-size: 0.95rem;
  font-weight: 800;
  cursor: pointer;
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
</style>