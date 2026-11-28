<script setup lang="ts">
import type { SavedProject } from '../types/editor';

defineProps<{
  projects: SavedProject[];
}>();

const emit = defineEmits<{
  (e: 'start'): void;
  (e: 'download', project: SavedProject): void;
  (e: 'delete', id: string): void;
}>();
</script>

<template>
  <div class="layout">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">FW</span>
        <span class="brand-name">FocusWriter</span>
      </div>
      <span class="header-note">Nástroj pro hluboké soustředění při psaní</span>
    </header>

    <div class="workspace">
      <aside class="sidebar">
        <div class="sidebar-head">
          <h2>Předchozí projekty</h2>
          <span class="count-pill">{{ projects.length }}</span>
        </div>

        <div v-if="projects.length === 0" class="empty-state">
          <p>Zatím zde nemáte žádné dokončené texty.</p>
          <span>Po dopsání se váš dokument automaticky uloží sem ke stažení.</span>
        </div>

        <ul v-else class="project-list">
          <li v-for="proj in projects" :key="proj.id" class="project-card">
            <div class="proj-info">
              <strong>{{ proj.title }}</strong>
              <span>{{ proj.docTypeLabel }} • {{ proj.wordCount }} slov • {{ proj.createdAt }}</span>
            </div>
            <div class="proj-actions">
              <button class="btn-doc" title="Stáhnout jako Word (.doc)" @click="emit('download', proj)">
                .doc
              </button>
              <button class="btn-del" title="Odstranit projekt" @click="emit('delete', proj.id)">
                ×
              </button>
            </div>
          </li>
        </ul>
      </aside>

      <main class="content">
        <div class="hero-grid">
          <section class="info-card">
            <span class="eyebrow">Jak to funguje</span>
            <h1>Pište bez pauz a bez mobilu v ruce</h1>
            <p class="lead">
              FocusWriter vás udrží v nepřerušeném tvůrčím toku. Jakmile přestanete psát déle než zvolený limit nečinnosti, text se začne postupně mazat.
            </p>
            <ul class="rules-list">
              <li>
                <span class="dot"></span>
                <span>Zvolte si formát dokumentu, obtížnost a cílový počet slov.</span>
              </li>
              <li>
                <span class="dot"></span>
                <span>Spárujte a uzamkněte telefon přes QR kód, aby vás nerušila oznámení.</span>
              </li>
              <li>
                <span class="dot"></span>
                <span>Po splnění cíle se telefon automaticky odemkne a text si uložíte.</span>
              </li>
            </ul>
          </section>

          <button class="start-card" @click="emit('start')">
            <span class="start-badge">Nová relace</span>
            <span class="start-title">Start</span>
            <span class="start-desc">Vybrat formát a podmínky psaní →</span>
          </button>
        </div>
      </main>
    </div>

    <footer class="footer">
      <span>FocusWriter</span>
      <span>Soustředěné psaní bez prokrastinace</span>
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
  background: var(--brand-dark);
  color: #ffffff;
  padding: 0 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.brand-mark {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--brand-primary);
  color: #ffffff;
  font-weight: 800;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  letter-spacing: -0.02em;
}

.brand-name {
  font-size: 1.2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.header-note {
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.75);
}

.workspace {
  flex: 1;
  display: grid;
  grid-template-columns: 310px 1fr;
}

.sidebar {
  background: linear-gradient(180deg, var(--accent-coral) 0%, var(--accent-coral-dark) 100%);
  color: #ffffff;
  padding: 1.75rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
}

.sidebar-head h2 {
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
}

.count-pill {
  background: rgba(255, 255, 255, 0.2);
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
}

.empty-state {
  background: rgba(15, 23, 42, 0.16);
  border: 1px dashed rgba(255, 255, 255, 0.35);
  border-radius: var(--radius-md);
  padding: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.empty-state p {
  font-size: 0.9rem;
  font-weight: 600;
}

.empty-state span {
  font-size: 0.82rem;
  opacity: 0.85;
  line-height: 1.45;
}

.project-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.project-card {
  background: rgba(15, 23, 42, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: var(--radius-md);
  padding: 0.75rem 0.85rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
}

.proj-info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  overflow: hidden;
}

.proj-info strong {
  font-size: 0.9rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.proj-info span {
  font-size: 0.76rem;
  opacity: 0.85;
}

.proj-actions {
  display: flex;
  gap: 0.35rem;
  flex-shrink: 0;
}

.btn-doc {
  background: #ffffff;
  color: var(--accent-coral-dark);
  border: none;
  border-radius: 6px;
  padding: 0.3rem 0.55rem;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-del {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  border: none;
  border-radius: 6px;
  width: 26px;
  height: 26px;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}

.content {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.5rem;
}

.hero-grid {
  width: 100%;
  max-width: 880px;
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 1.75rem;
  align-items: stretch;
}

.info-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 2.1rem;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.eyebrow {
  display: inline-block;
  align-self: flex-start;
  background: var(--brand-tint);
  color: var(--brand-primary);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
}

.info-card h1 {
  font-size: 1.65rem;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--brand-dark);
}

.lead {
  font-size: 0.96rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.rules-list {
  list-style: none;
  padding: 0.5rem 0 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  border-top: 1px solid var(--border-color);
}

.rules-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  font-size: 0.92rem;
  color: var(--text-main);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand-primary);
  margin-top: 0.45rem;
  flex-shrink: 0;
}

.start-card {
  background: linear-gradient(145deg, var(--brand-primary) 0%, var(--brand-dark) 100%);
  color: #ffffff;
  border: none;
  border-radius: var(--radius-lg);
  padding: 2.1rem;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.75rem;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.start-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 24px 40px -12px rgba(79, 70, 229, 0.38);
}

.start-badge {
  background: rgba(255, 255, 255, 0.16);
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}

.start-title {
  font-size: 2.35rem;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.start-desc {
  font-size: 0.94rem;
  color: rgba(255, 255, 255, 0.85);
}

.footer {
  height: var(--footer-height);
  background: var(--brand-dark);
  color: rgba(255, 255, 255, 0.75);
  padding: 0 1.75rem;
  font-size: 0.82rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

@media (max-width: 860px) {
  .workspace {
    grid-template-columns: 1fr;
  }
  .hero-grid {
    grid-template-columns: 1fr;
  }
  .content {
    padding: 1.5rem;
  }
}
</style>