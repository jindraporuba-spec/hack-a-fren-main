<script setup lang="ts">
import { computed } from 'vue';
import type { SavedProject } from '../types/editor';

const props = defineProps<{
  projects: SavedProject[];
}>();

const emit = defineEmits<{
  (e: 'start'): void;
  (e: 'download', project: SavedProject): void;
  (e: 'delete', id: string): void;
}>();

const totalWords = computed(() =>
  props.projects.reduce((sum, item) => sum + (item.wordCount || 0), 0)
);
</script>

<template>
  <div class="layout">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">FW</span>
        <span class="brand-name">FocusWriter</span>
      </div>
      <span class="header-note">Soustředěné psaní s propojením na mobil</span>
    </header>

    <div class="workspace">
      <aside class="sidebar">
        <div class="sidebar-head">
          <h2>Předchozí projekty</h2>
          <span class="count-pill">{{ projects.length }}</span>
        </div>

        <div class="stats-strip">
          <div class="stat-box">
            <strong>{{ projects.length }}</strong>
            <span>Dokumentů</span>
          </div>
          <div class="stat-box">
            <strong>{{ totalWords }}</strong>
            <span>Napsaných slov</span>
          </div>
        </div>

        <div v-if="projects.length === 0" class="empty-state">
          <p>Zatím nemáte žádné uložené texty.</p>
          <span>Dokončené dokumenty se automaticky uloží sem ke stažení do .doc.</span>
        </div>

        <ul v-else class="project-list">
          <li v-for="proj in projects" :key="proj.id" class="project-card">
            <div class="proj-info">
              <strong>{{ proj.title }}</strong>
              <span>{{ proj.docTypeLabel }} • {{ proj.wordCount }} slov • {{ proj.createdAt }}</span>
            </div>
            <div class="proj-actions">
              <button class="btn-doc" title="Stáhnout jako .doc" @click="emit('download', proj)">
                .doc
              </button>
              <button class="btn-del" title="Smazat projekt" @click="emit('delete', proj.id)">
                ×
              </button>
            </div>
          </li>
        </ul>
      </aside>

      <main class="content">
        <div class="content-inner">
          <div class="hero-grid">
            <section class="info-card">
              <span class="eyebrow">Pravidla režimu</span>
              <h1>Pište plynule bez pauz a bez vyrušování</h1>
              <p class="lead">
                FocusWriter drží vaše tempo. Jakmile přestanete psát déle než nastavený limit nečinnosti, text se začne postupně mazat.
              </p>
              <ul class="rules-list">
                <li>
                  <span class="dot"></span>
                  <span>Vyberte formát dokumentu, obtížnost a cílový počet slov.</span>
                </li>
                <li>
                  <span class="dot"></span>
                  <span>Naskenujte QR kód v mobilní aplikaci a uzamkněte telefon.</span>
                </li>
                <li>
                  <span class="dot"></span>
                  <span>Po dopsání se telefon odemkne a dokument si stáhnete.</span>
                </li>
              </ul>
            </section>

            <button class="start-card" @click="emit('start')">
              <span class="start-badge">Nová relace</span>
              <span class="start-title">Start</span>
              <span class="start-desc">Nastavit formát a podmínky →</span>
            </button>
          </div>

          <section class="highlights-grid">
            <div class="highlight-box">
              <strong>Hlídač nečinnosti</strong>
              <span>Plynulé odpočítávání a mazání znaků při delší pauze.</span>
            </div>
            <div class="highlight-box">
              <strong>QR párování s mobilem</strong>
              <span>Okamžitý přenos kódu relace i upozornění při opuštění aplikace.</span>
            </div>
            <div class="highlight-box">
              <strong>Export do .doc</strong>
              <span>Rychlé stažení hotového textu i archiv předchozích projektů.</span>
            </div>
          </section>
        </div>
      </main>
    </div>

    <footer class="footer">
      <span>FocusWriter</span>
      <span>Seal Blue • Navy Blue • Crimson Pink</span>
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

.header-note {
  font-size: 0.875rem;
  color: var(--seal-blue);
  opacity: 0.9;
}

.workspace {
  flex: 1;
  display: grid;
  grid-template-columns: 315px 1fr;
}

.sidebar {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  padding: 1.65rem 1.3rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  border-right: 1px solid var(--crimson-dark);
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid rgba(7, 45, 89, 0.16);
}

.sidebar-head h2 {
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--navy-blue);
}

.count-pill {
  background: var(--navy-blue);
  color: var(--seal-blue);
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
}

.stats-strip {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
}

.stat-box {
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(7, 45, 89, 0.12);
  border-radius: var(--radius-sm);
  padding: 0.6rem 0.7rem;
  display: flex;
  flex-direction: column;
}

.stat-box strong {
  font-family: var(--font-mono);
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--navy-blue);
}

.stat-box span {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--navy-blue);
  opacity: 0.8;
}

.empty-state {
  background: rgba(255, 255, 255, 0.45);
  border: 1px dashed rgba(7, 45, 89, 0.28);
  border-radius: var(--radius-md);
  padding: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.empty-state p {
  font-size: 0.9rem;
  font-weight: 700;
}

.empty-state span {
  font-size: 0.8rem;
  opacity: 0.85;
  line-height: 1.45;
}

.project-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.project-card {
  background: #ffffff;
  border: 1px solid rgba(7, 45, 89, 0.14);
  border-radius: var(--radius-md);
  padding: 0.7rem 0.8rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem;
  box-shadow: var(--shadow-sm);
}

.proj-info {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
  overflow: hidden;
}

.proj-info strong {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--navy-blue);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.proj-info span {
  font-size: 0.74rem;
  color: var(--text-muted);
}

.proj-actions {
  display: flex;
  gap: 0.3rem;
  flex-shrink: 0;
}

.btn-doc {
  background: var(--navy-blue);
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.55rem;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-del {
  background: var(--crimson-soft);
  color: var(--crimson-dark);
  border: none;
  border-radius: 6px;
  width: 26px;
  height: 26px;
  font-size: 1rem;
  line-height: 1;
  font-weight: 700;
  cursor: pointer;
}

.content {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.25rem;
  background: radial-gradient(circle at top right, var(--seal-blue) 0%, var(--bg-app) 62%);
}

.content-inner {
  width: 100%;
  max-width: 900px;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 1.5rem;
  align-items: stretch;
}

.info-card {
  background: var(--bg-surface);
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 2rem;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.eyebrow {
  display: inline-block;
  align-self: flex-start;
  background: var(--seal-blue);
  color: var(--navy-blue);
  font-size: 0.76rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
}

.info-card h1 {
  font-size: 1.6rem;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--navy-blue);
}

.lead {
  font-size: 0.95rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.rules-list {
  list-style: none;
  padding: 0.65rem 0 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  border-top: 1px solid var(--border-color);
}

.rules-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  font-size: 0.9rem;
  color: var(--navy-blue);
  font-weight: 500;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--crimson-pink);
  margin-top: 0.45rem;
  flex-shrink: 0;
}

.start-card {
  background: var(--navy-blue);
  color: #ffffff;
  border: 2px solid var(--navy-blue);
  border-radius: var(--radius-lg);
  padding: 2rem;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.7rem;
  transition: transform 0.18s ease, background 0.18s ease, border-color 0.18s ease;
}

.start-card:hover {
  background: var(--navy-deep);
  border-color: var(--crimson-pink);
  transform: translateY(-3px);
}

.start-badge {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  padding: 0.25rem 0.8rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 800;
}

.start-title {
  font-size: 2.3rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #ffffff;
}

.start-desc {
  font-size: 0.92rem;
  color: var(--seal-blue);
}

.highlights-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.highlight-box {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-left: 4px solid var(--crimson-pink);
  border-radius: var(--radius-md);
  padding: 0.95rem 1.1rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.highlight-box strong {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--navy-blue);
}

.highlight-box span {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.45;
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

@media (max-width: 880px) {
  .workspace {
    grid-template-columns: 1fr;
  }
  .hero-grid,
  .highlights-grid {
    grid-template-columns: 1fr;
  }
  .content {
    padding: 1.4rem;
  }
}
</style>