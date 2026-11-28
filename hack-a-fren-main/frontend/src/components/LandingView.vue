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
      <div class="logo-box">FocusWriter</div>
      <span class="tagline">Psaní bez rozptylování</span>
    </header>

    <div class="body-grid">
      <aside class="sidebar">
        <h2>Předchozí projekty</h2>
        <p v-if="projects.length === 0" class="empty-msg">
          Zatím nemáte uložené žádné dokončené texty.
        </p>
        <ul v-else class="project-list">
          <li v-for="proj in projects" :key="proj.id" class="project-item">
            <div class="proj-meta">
              <strong>{{ proj.title }}</strong>
              <small>{{ proj.docTypeLabel }} • {{ proj.wordCount }} slov • {{ proj.createdAt }}</small>
            </div>
            <div class="proj-actions">
              <button class="mini-btn" @click="emit('download', proj)">.doc</button>
              <button class="mini-btn del" title="Smazat" @click="emit('delete', proj.id)">×</button>
            </div>
          </li>
        </ul>
      </aside>

      <main class="main-area">
        <div class="cards-row">
          <section class="info-card">
            <h3>Info</h3>
            <p>
              <strong>FocusWriter</strong> vás udrží v tempu. Jakmile přestanete psát déle než zvolený limit nečinnosti, text se začne postupně mazat.
            </p>
            <ul>
              <li>Vyberte si formát textu a cílový počet slov.</li>
              <li>Volitelně uzamkněte mobilní telefon přes QR kód.</li>
              <li>Po dopsání se telefon odemkne a text si stáhnete.</li>
            </ul>
          </section>

          <button class="start-card" @click="emit('start')">
            <span class="start-title">Start</span>
            <span class="start-sub">Nastavit nové psaní →</span>
          </button>
        </div>
      </main>
    </div>

    <footer class="footer">
      <span>FocusWriter • Soustředěné psaní bez prokrastinace</span>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  font-family: system-ui, -apple-system, sans-serif;
  color: #0f172a;
}

.topbar {
  background: #1d4ed8;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 1.5rem;
}

.logo-box {
  font-size: 1.35rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.tagline {
  font-size: 0.9rem;
  opacity: 0.85;
}

.body-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 280px 1fr;
}

.sidebar {
  background: #dc2626;
  color: #fff;
  padding: 1.5rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.sidebar h2 {
  margin: 0;
  font-size: 1.15rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.25);
  padding-bottom: 0.6rem;
}

.empty-msg {
  font-size: 0.9rem;
  opacity: 0.85;
  line-height: 1.45;
  margin: 0;
}

.project-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.project-item {
  background: rgba(15, 23, 42, 0.22);
  border-radius: 8px;
  padding: 0.65rem 0.75rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.proj-meta {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.proj-meta strong {
  font-size: 0.92rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.proj-meta small {
  font-size: 0.75rem;
  opacity: 0.85;
}

.proj-actions {
  display: flex;
  gap: 0.3rem;
}

.mini-btn {
  background: #fff;
  color: #0f172a;
  border: none;
  border-radius: 5px;
  padding: 0.25rem 0.5rem;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.mini-btn.del {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.main-area {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.5rem;
}

.cards-row {
  display: flex;
  gap: 1.75rem;
  align-items: stretch;
  max-width: 780px;
  width: 100%;
}

.info-card {
  flex: 1.4;
  background: #2563eb;
  color: #fff;
  border-radius: 14px;
  padding: 1.75rem;
  box-shadow: 0 10px 25px rgba(37, 99, 235, 0.18);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.info-card h3 {
  margin: 0;
  font-size: 1.4rem;
}

.info-card p,
.info-card ul {
  margin: 0;
  line-height: 1.55;
  font-size: 0.96rem;
}

.info-card ul {
  padding-left: 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.start-card {
  flex: 1;
  background: #1d4ed8;
  color: #fff;
  border: 3px solid #93c5fd;
  border-radius: 14px;
  padding: 1.75rem;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  box-shadow: 0 10px 25px rgba(29, 78, 216, 0.22);
  transition: transform 0.15s ease, background 0.15s ease;
}

.start-card:hover {
  background: #1e40af;
  transform: translateY(-2px);
}

.start-title {
  font-size: 2rem;
  font-weight: 800;
}

.start-sub {
  font-size: 0.95rem;
  opacity: 0.9;
}

.footer {
  background: #1d4ed8;
  color: rgba(255, 255, 255, 0.9);
  padding: 0.7rem 1.5rem;
  font-size: 0.85rem;
}

@media (max-width: 760px) {
  .body-grid {
    grid-template-columns: 1fr;
  }
  .cards-row {
    flex-direction: column;
  }
}
</style>