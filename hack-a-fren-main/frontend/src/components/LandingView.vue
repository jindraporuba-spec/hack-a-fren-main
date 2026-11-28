<script setup lang="ts">
import { computed } from 'vue';
import type { DocumentType, SavedProject } from '../types/editor';

const props = defineProps<{
  projects: SavedProject[];
}>();

const emit = defineEmits<{
  (e: 'start', docType?: DocumentType): void;
  (e: 'download', project: SavedProject): void;
  (e: 'delete', id: string): void;
}>();

const totalWords = computed(() =>
  props.projects.reduce((sum, item) => sum + (item.wordCount || 0), 0)
);

const quickPresets: {
  id: DocumentType;
  label: string;
  words: number;
  minutes: number;
  desc: string;
}[] = [
  {
    id: 'essay',
    label: 'Esej',
    words: 500,
    minutes: 25,
    desc: 'Souvislá úvaha s úvodem, statí a závěrem. Ideální pro rozvinutí jedné hlavní myšlenky.',
  },
  {
    id: 'documentation',
    label: 'Dokumentace',
    words: 800,
    minutes: 40,
    desc: 'Technický přehled, architektura a postup. Vhodné pro delší soustředěný zápis.',
  },
  {
    id: 'report',
    label: 'Referát',
    words: 600,
    minutes: 30,
    desc: 'Strukturované zpracování tématu, faktů a klíčových bodů bez zbytečných odboček.',
  },
  {
    id: 'freewrite',
    label: 'Volné psaní',
    words: 250,
    minutes: 10,
    desc: 'Rychlý blok bez osnovy pro okamžité rozpsání a překonání tvůrčího bloku.',
  },
];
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
            <strong>{{ totalWords.toLocaleString('cs-CZ') }}</strong>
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
              <strong :title="proj.title">{{ proj.title }}</strong>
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
          <!-- Hlavní velká sekce na první obrazovce -->
          <section class="hero-stage">
            <div class="hero-grid">
              <article class="info-card">
                <div class="info-top">
                  <span class="eyebrow">Jak to funguje</span>
                  <h1>Pište v kuse. Bez pauz a bez mobilu v ruce.</h1>
                  <p class="lead">
                    FocusWriter vás udrží v tvůrčím tempu. Jakmile přestanete psát déle než zvolený limit nečinnosti, text se začne postupně odmazávat.
                  </p>
                </div>

                <div class="steps-mini">
                  <div class="step-box">
                    <span class="step-code">01 / Cíl</span>
                    <strong>Zvolíš formát a slova</strong>
                  </div>
                  <div class="step-box pink">
                    <span class="step-code">02 / Zámek</span>
                    <strong>QR kódem zamkneš mobil</strong>
                  </div>
                  <div class="step-box">
                    <span class="step-code">03 / Export</span>
                    <strong>Po dopsání stáhneš .doc</strong>
                  </div>
                </div>
              </article>

              <button class="start-card" @click="emit('start')">
                <span class="start-badge">Nová psací relace</span>
                <span class="start-title">Start</span>
                <span class="start-desc">Nastavit parametry psaní a spárovat telefon →</span>
              </button>
            </div>

            <div class="scroll-hint">
              <span>Posuňte níže pro velké karty formátů</span>
              <span class="arrow">↓</span>
            </div>
          </section>

          <!-- Sekce po odscrollování níž: velké karty presetů -->
          <section class="preset-section">
            <div class="section-head">
              <h2>Rychlý start podle formátu</h2>
              <span>Kliknutím předvyplníte nastavení</span>
            </div>
            <div class="preset-grid">
              <button
                v-for="item in quickPresets"
                :key="item.id"
                class="preset-card"
                @click="emit('start', item.id)"
              >
                <div class="preset-top">
                  <strong>{{ item.label }}</strong>
                  <span class="preset-words">{{ item.words }} slov</span>
                </div>
                <p>{{ item.desc }}</p>
                <div class="preset-foot">
                  <span>Časový limit {{ item.minutes }} min</span>
                  <span class="preset-cta">Vybrat formát →</span>
                </div>
              </button>
            </div>
          </section>

          <section class="highlights-grid">
            <div class="highlight-box">
              <span class="hl-badge pink">⏱</span>
              <div>
                <strong>Mazání při pauze</strong>
                <p>Limit 3–10 s udrží plynulý tok psaní bez zdlouhavého váhání.</p>
              </div>
            </div>
            <div class="highlight-box">
              <span class="hl-badge navy">QR</span>
              <div>
                <strong>Zámek telefonu přes QR</strong>
                <p>Mobilní aplikace uzamkne obrazovku a hlídá, zda relaci neopustíte.</p>
              </div>
            </div>
            <div class="highlight-box">
              <span class="hl-badge seal">.doc</span>
              <div>
                <strong>Okamžitý export</strong>
                <p>Text zůstane v historii a kdykoli ho stáhnete ve formátu pro Word.</p>
              </div>
            </div>
          </section>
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
  flex-shrink: 0;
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
  grid-template-columns: 325px 1fr;
  align-items: stretch;
}

.sidebar {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  padding: 1.65rem 1.3rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  border-right: 1px solid rgba(7, 45, 89, 0.12);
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
  color: #ffffff;
  padding: 0.15rem 0.65rem;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
}

.stats-strip {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
}

.stat-box {
  background: var(--navy-blue);
  color: #ffffff;
  border-radius: var(--radius-md);
  padding: 0.7rem 0.8rem;
  display: flex;
  flex-direction: column;
}

.stat-box strong {
  font-family: var(--font-mono);
  font-size: 1.05rem;
  font-weight: 700;
}

.stat-box span {
  font-size: 0.72rem;
  color: var(--seal-blue);
  opacity: 0.9;
}

.empty-state {
  background: rgba(255, 255, 255, 0.5);
  border: 1px dashed rgba(7, 45, 89, 0.3);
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
  overflow-y: auto;
}

.project-card {
  background: #ffffff;
  border: 1px solid rgba(7, 45, 89, 0.15);
  border-radius: var(--radius-md);
  padding: 0.72rem 0.82rem;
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
  justify-content: center;
  padding: 1.75rem 2.25rem 3.5rem;
  background: var(--seal-blue);
}

.content-inner {
  width: 100%;
  max-width: 1020px;
  display: flex;
  flex-direction: column;
  gap: 3.5rem;
}

.hero-stage {
  min-height: calc(100vh - var(--header-height) - var(--footer-height) - 3.5rem);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
}

.hero-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 1.75rem;
  align-items: stretch;
}

.info-card {
  background: var(--bg-surface);
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 2.5rem;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2rem;
}

.eyebrow {
  display: inline-block;
  align-self: flex-start;
  background: var(--seal-blue);
  color: var(--navy-blue);
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
}

.info-card h1 {
  font-size: 2.15rem;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: var(--navy-blue);
  margin-top: 0.9rem;
}

.lead {
  font-size: 1.05rem;
  color: var(--text-muted);
  line-height: 1.65;
  margin-top: 0.85rem;
  max-width: 56ch;
}

.steps-mini {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.85rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border-color);
}

.step-box {
  background: var(--seal-blue);
  border-radius: var(--radius-md);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.step-box.pink {
  background: var(--crimson-soft);
}

.step-code {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--navy-blue);
}

.step-box.pink .step-code {
  color: var(--crimson-dark);
}

.step-box strong {
  font-size: 0.9rem;
  color: var(--navy-blue);
}

.start-card {
  background: var(--navy-blue);
  color: #ffffff;
  border: 2px solid var(--crimson-pink);
  border-radius: var(--radius-lg);
  padding: 2.5rem 2rem;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 1rem;
  transition: transform 0.18s ease, background 0.18s ease;
}

.start-card:hover {
  background: var(--navy-deep);
  transform: translateY(-3px);
}

.start-badge {
  background: var(--crimson-pink);
  color: var(--navy-blue);
  padding: 0.3rem 0.9rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
}

.start-title {
  font-size: 3rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: #ffffff;
}

.start-desc {
  font-size: 1rem;
  color: var(--seal-blue);
  max-width: 245px;
  line-height: 1.5;
}

.scroll-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--navy-blue);
  opacity: 0.78;
}

.arrow {
  font-size: 1.05rem;
}

.preset-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding-top: 0.5rem;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-head h2 {
  font-size: 0.9rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--navy-blue);
}

.section-head span {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.preset-card {
  min-height: 215px;
  background: var(--bg-surface);
  border: 1.5px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 1.85rem;
  text-align: left;
  cursor: pointer;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.15rem;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.preset-card:hover {
  transform: translateY(-3px);
  border-color: var(--crimson-pink);
  box-shadow: var(--shadow-lg);
}

.preset-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.preset-top strong {
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--navy-blue);
  letter-spacing: -0.015em;
}

.preset-words {
  background: var(--seal-blue);
  color: var(--navy-blue);
  font-family: var(--font-mono);
  font-size: 0.84rem;
  font-weight: 700;
  padding: 0.28rem 0.7rem;
  border-radius: 8px;
}

.preset-card p {
  font-size: 0.95rem;
  color: var(--text-muted);
  line-height: 1.55;
}

.preset-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.88rem;
  padding-top: 0.9rem;
  border-top: 1px solid #e3f2fa;
  color: var(--text-muted);
  font-weight: 700;
}

.preset-cta {
  color: var(--crimson-dark);
  font-weight: 800;
}

.highlights-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.highlight-box {
  background: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 1.1rem 1.2rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
}

.hl-badge {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  font-size: 0.82rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hl-badge.pink {
  background: var(--crimson-pink);
  color: var(--navy-blue);
}

.hl-badge.navy {
  background: var(--navy-blue);
  color: #ffffff;
}

.hl-badge.seal {
  background: var(--seal-blue);
  color: var(--navy-blue);
}

.highlight-box strong {
  font-size: 0.92rem;
  font-weight: 800;
  color: var(--navy-blue);
}

.highlight-box p {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.45;
  margin-top: 0.2rem;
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
  flex-shrink: 0;
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
  }
  .hero-stage {
    min-height: auto;
  }
  .hero-grid,
  .highlights-grid,
  .steps-mini,
  .preset-grid {
    grid-template-columns: 1fr;
  }
  .info-card,
  .start-card,
  .preset-card {
    padding: 1.65rem;
  }
  .info-card h1 {
    font-size: 1.65rem;
  }
  .start-title {
    font-size: 2.35rem;
  }
  .content {
    padding: 1.4rem;
  }
}
</style>