<script setup>
import { dark, toggleTheme } from './theme'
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
</template>

<style scoped>
.nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  max-width: 900px;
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
  color: #2563eb;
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
</style>
