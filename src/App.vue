<script setup>
import { dark, toggleTheme } from './theme'
import { toasts } from './toast'
</script>

<template>
  <header class="nav">
    <RouterLink to="/">Headlines</RouterLink>
    <RouterLink to="/saved">Saved</RouterLink>
    <button class="theme-toggle" @click="toggleTheme">
      {{ dark ? '☀ Light' : '☾ Dark' }}
    </button>
  </header>
  <RouterView />

  <div class="toast-stack">
    <div v-for="t in toasts" :key="t.id" class="toast">{{ t.message }}</div>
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
.theme-toggle {
  margin-left: auto;
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--card);
  color: var(--text);
  cursor: pointer;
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
</style>
