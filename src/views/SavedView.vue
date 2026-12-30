<script setup>
import { favorites, toggleFavorite } from '../favorites'
</script>

<template>
  <main>
    <h1>Saved articles</h1>
    <p v-if="favorites.length === 0">You haven't saved any articles yet.</p>
    <ul v-else>
      <li v-for="item in favorites" :key="item.url" class="saved-item">
        <a :href="item.url" target="_blank" rel="noopener">{{ item.title }}</a>
        <button @click="toggleFavorite(item)">Remove</button>
      </li>
    </ul>
  </main>
</template>

<style scoped>
main {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1rem;
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
  color: #1f2937;
}
.saved-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  margin-bottom: 0.75rem;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  list-style: none;
}
.saved-item a {
  color: #111827;
  font-weight: 600;
  text-decoration: none;
}
.saved-item a:hover {
  text-decoration: underline;
}
button {
  padding: 0.4rem 0.8rem;
  border: none;
  border-radius: 6px;
  background: #dc2626;
  color: white;
  cursor: pointer;
}
</style>
