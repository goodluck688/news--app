<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { dark, toggleTheme } from './theme'
import { toasts } from './toast'

const showTop = ref(false)
const showHelp = ref(false)

const sizes = [0.9, 1, 1.1, 1.2]
const sizeIndex = ref(Number(localStorage.getItem('fontSizeIndex') ?? 1))

function applySize() {
  document.documentElement.style.setProperty('--font-scale', sizes[sizeIndex.value])
  localStorage.setItem('fontSizeIndex', String(sizeIndex.value))
}

function biggerText() {
  if (sizeIndex.value < sizes.length - 1) {
    sizeIndex.value++
    applySize()
  }
}

function smallerText() {
  if (sizeIndex.value > 0) {
    sizeIndex.value--
    applySize()
  }
}

function onScroll() {
  showTop.value = window.scrollY > 400
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function isTyping(event) {
  const tag = event.target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target.isContentEditable
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    showHelp.value = false
    return
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (isTyping(event)) return

  if (event.key === '/') {
    event.preventDefault()
    document.querySelector('input[placeholder="Search headlines…"]')?.focus()
  } else if (event.key.toLowerCase() === 'd') {
    toggleTheme()
  } else if (event.key === '?') {
    showHelp.value = !showHelp.value
  }
}

onMounted(() => {
  applySize()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="nav">
    <RouterLink to="/">Headlines</RouterLink>
    <RouterLink to="/saved">Saved</RouterLink>
    <div class="size-controls" role="group" aria-label="Text size">
      <button @click="smallerText" :disabled="sizeIndex === 0" title="Smaller text">A−</button>
      <button @click="biggerText" :disabled="sizeIndex === sizes.length - 1" title="Larger text">
        A+
      </button>
    </div>
    <button class="help-btn" @click="showHelp = true" title="How to use">?</button>
    <button class="theme-toggle" @click="toggleTheme">
      {{ dark ? '☀ Light' : '☾ Dark' }}
    </button>
  </header>
  <RouterView />

  <button v-show="showTop" class="scroll-top" @click="scrollToTop" title="Back to top">↑</button>

  <div class="toast-stack">
    <div v-for="t in toasts" :key="t.id" class="toast">{{ t.message }}</div>
  </div>

  <div v-if="showHelp" class="help-overlay" @click.self="showHelp = false">
    <div class="help-card" role="dialog" aria-label="How to use">
      <div class="help-head">
        <h2>How to use Top Headlines</h2>
        <button class="help-close" @click="showHelp = false" title="Close">✕</button>
      </div>

      <section>
        <h3>Browse</h3>
        <p>
          Choose a country and a category. The chips and dropdown update the headlines instantly.
          Your choices are remembered.
        </p>
      </section>

      <section>
        <h3>Search</h3>
        <p>
          Type a word and press Enter, or click Search. Clear the box and search again to see the
          normal headlines.
        </p>
      </section>

      <section>
        <h3>Layouts</h3>
        <p>Switch between Grid, List, and Compact views. Your layout is kept for next time.</p>
      </section>

      <section>
        <h3>Save and read</h3>
        <p>
          Click ☆ Save to keep a story. Stories you open are marked as read. On the Saved page you
          can mark them read or unread.
        </p>
      </section>

      <section>
        <h3>Text size</h3>
        <p>
          Use A− and A+ in the top bar to make the text smaller or larger. Your choice is kept for
          next time.
        </p>
      </section>

      <section>
        <h3>Keyboard shortcuts</h3>
        <ul class="shortcuts">
          <li><kbd>/</kbd> jump to search</li>
          <li><kbd>D</kbd> switch dark and light mode</li>
          <li><kbd>?</kbd> open or close this guide</li>
          <li><kbd>Esc</kbd> close this guide</li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  max-width: 1080px;
  margin: 0 auto;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
}
.nav a {
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}
.nav a.router-link-active {
  text-decoration: underline;
}
.size-controls {
  display: flex;
  gap: 0.25rem;
  margin-left: auto;
}
.size-controls button {
  padding: 0.35rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--card);
  color: var(--text);
  font-weight: 700;
  cursor: pointer;
}
.size-controls button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.theme-toggle {
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--card);
  color: var(--text);
  cursor: pointer;
}
.help-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--card);
  color: var(--accent);
  font-weight: 700;
  cursor: pointer;
}

.help-overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(4px);
  animation: fadeIn 0.2s ease both;
}
.help-card {
  width: 100%;
  max-width: 520px;
  max-height: 85vh;
  overflow-y: auto;
  padding: 1.5rem;
  border-radius: 18px;
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-hover);
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
  animation: fadeUp 0.35s ease both;
}
.help-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}
.help-head h2 {
  margin: 0;
  font-size: 1.35rem;
  background: linear-gradient(90deg, var(--accent), var(--accent-2));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.help-close {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 1.1rem;
  cursor: pointer;
}
.help-card section {
  padding: 0.75rem 0;
  border-top: 1px solid var(--border);
}
.help-card h3 {
  margin: 0 0 0.3rem;
  font-size: 0.95rem;
  color: var(--accent);
}
.help-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.5;
  font-size: 0.92rem;
}
.shortcuts {
  margin: 0;
  padding-left: 0;
  list-style: none;
  color: var(--muted);
  font-size: 0.92rem;
}
.shortcuts li {
  margin: 0.35rem 0;
}
kbd {
  display: inline-block;
  min-width: 1.6rem;
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--border);
  border-bottom-width: 3px;
  border-radius: 6px;
  background: var(--input-bg);
  color: var(--text);
  font-family: ui-monospace, monospace;
  text-align: center;
}

.scroll-top {
  position: fixed;
  bottom: 1.5rem;
  left: 1.5rem;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: white;
  font-size: 1.2rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: var(--shadow-hover);
  z-index: 40;
  animation: toastIn 0.3s ease both;
  transition: transform 0.2s ease;
}
.scroll-top:hover {
  transform: translateY(-3px);
}

.toast-stack {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  z-index: 50;
}
.toast {
  padding: 0.75rem 1.1rem;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: white;
  font-weight: 600;
  box-shadow: var(--shadow-hover);
  animation: toastIn 0.3s ease both;
}
@keyframes toastIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
