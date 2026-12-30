<script setup>
import { ref, onMounted } from 'vue'

const articles = ref([])
const loading = ref(true)
const error = ref('')
const category = ref('general')
const query = ref('')

const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))

function toggleFavorite(article) {
  const index = favorites.value.findIndex((a) => a.url === article.url)
  if (index === -1) {
    favorites.value.push({ url: article.url, title: article.title })
  } else {
    favorites.value.splice(index, 1)
  }
  localStorage.setItem('favorites', JSON.stringify(favorites.value))
}

function isFavorite(article) {
  return favorites.value.some((a) => a.url === article.url)
}
function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T').replace(' +0000', 'Z'))
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
async function fetchNews() {
  loading.value = true
  error.value = ''
  try {
    const apiKey = import.meta.env.VITE_CURRENTS_API_KEY
    const params = new URLSearchParams({
      apiKey,
      country: 'US',
      language: 'en',
      category: category.value,
    })
    let endpoint = 'latest-news'
    if (query.value.trim()) {
      endpoint = 'search'
      params.set('keywords', query.value.trim())
    }
    const response = await fetch(`https://api.currentsapi.services/v1/${endpoint}?${params}`)
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`)
    }
    const data = await response.json()
    if (data.status !== 'ok') {
      throw new Error(data.message || 'Currents API returned an error')
    }
    articles.value = data.news.map((item) => ({
      url: item.url,
      title: item.title,
      description: item.description,
      author: item.author,
      published: item.published,
      urlToImage: item.image && item.image !== 'None' ? item.image : null,
    }))
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(fetchNews)
</script>

<template>
  <main>
    <h1>Top Headlines</h1>

    <div class="controls">
      <label>
        Category:
        <select v-model="category" @change="fetchNews">
          <option value="general">General</option>
          <option value="business">Business</option>
          <option value="technology">Technology</option>
          <option value="sports">Sports</option>
          <option value="health">Health</option>
          <option value="science">Science</option>
          <option value="entertainment">Entertainment</option>
        </select>
      </label>

      <input v-model="query" placeholder="Search headlines" @keyup.enter="fetchNews" />
      <button @click="fetchNews">Search</button>
    </div>

    <p v-if="loading">Loading news...</p>
    <div v-else-if="error">
      <p>Something went wrong: {{ error }}</p>
      <button @click="fetchNews">Try again</button>
    </div>
    <p v-else-if="articles.length === 0">No articles found. Try another category or search term.</p>
    <ul v-else>
      <li v-for="article in articles" :key="article.url" class="article">
        <img v-if="article.urlToImage" :src="article.urlToImage" :alt="article.title" width="300" />
        <div>
          <a :href="article.url" target="_blank" rel="noopener">
            {{ article.title }}
          </a>
          <p class="meta">
            <span v-if="article.author">{{ article.author }} · </span>
            <span>{{ formatDate(article.published) }}</span>
          </p>
          <p>{{ article.description }}</p>
          <button @click="toggleFavorite(article)">
            {{ isFavorite(article) ? '★ Saved' : '☆ Save' }}
          </button>
        </div>
      </li>
    </ul>

    <section v-if="favorites.length">
      <h2>Saved articles</h2>
      <ul>
        <li v-for="item in favorites" :key="item.url">
          <a :href="item.url" target="_blank" rel="noopener">{{ item.title }}</a>
        </li>
      </ul>
    </section>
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

h1 {
  font-size: 2rem;
  margin-bottom: 1.5rem;
}

h2 {
  font-size: 1.25rem;
  margin-top: 2rem;
}

label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-right: 1rem;
  font-weight: 600;
}

select,
input {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 1rem;
}

input {
  min-width: 220px;
  margin-right: 0.5rem;
}

button {
  padding: 0.5rem 0.9rem;
  border: none;
  border-radius: 6px;
  background: #2563eb;
  color: white;
  font-size: 0.95rem;
  cursor: pointer;
}

button:hover {
  background: #1d4ed8;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.article {
  display: flex;
  gap: 1rem;
  list-style: none;
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: white;
}

.article img {
  width: 220px;
  height: 140px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
}

.article a {
  color: #111827;
  font-weight: 600;
  font-size: 1.1rem;
  text-decoration: none;
}

.article a:hover {
  text-decoration: underline;
}

.article p {
  color: #4b5563;
  margin: 0.5rem 0;
}

ul {
  padding: 0;
}

@media (max-width: 640px) {
  .article {
    flex-direction: column;
  }

  .article img {
    width: 100%;
    height: auto;
  }
}
.meta {
  font-size: 0.85rem;
  color: #6b7280;
}
</style>
