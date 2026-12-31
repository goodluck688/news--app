<script setup>
import { ref, onMounted } from 'vue'
import { toggleFavorite, isFavorite } from '../favorites'

const articles = ref([])
const loading = ref(true)
const error = ref('')
const category = ref('general')
const query = ref('')

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T').replace(' +0000', 'Z'))
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

async function fetchNews() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams({ category: category.value })
    let endpoint = 'latest-news'
    if (query.value.trim()) {
      endpoint = 'search'
      params.set('keywords', query.value.trim())
    }
    params.set('endpoint', endpoint)

    const response = await fetch(`/api/news?${params}`)
    const data = await response.json()
    if (!response.ok || data.status !== 'ok') {
      throw new Error(data.message || `Request failed with status ${response.status}`)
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
  color: var(--text);
}
h1 {
  font-size: 2rem;
  margin-bottom: 1.5rem;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}
label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}
select,
input {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 1rem;
  background: var(--input-bg);
  color: var(--text);
}
input {
  min-width: 220px;
}
ul {
  padding: 0;
}
.article {
  display: flex;
  gap: 1rem;
  list-style: none;
  padding: 1rem;
  margin-bottom: 1rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--card);
}
.article img {
  width: 220px;
  height: 140px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
}
.article a {
  color: var(--link);
  font-weight: 600;
  font-size: 1.1rem;
  text-decoration: none;
}
.article a:hover {
  text-decoration: underline;
}
.article p {
  color: var(--muted);
  margin: 0.5rem 0;
}
.meta {
  font-size: 0.85rem;
  color: var(--muted);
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
</style>
