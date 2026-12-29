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

    <p v-if="loading">Loading news...</p>
    <p v-else-if="error">Something went wrong: {{ error }}</p>
    <ul v-else>
      <li v-for="article in articles" :key="article.url" class="article">
        <img v-if="article.urlToImage" :src="article.urlToImage" :alt="article.title" width="300" />
        <div>
          <a :href="article.url" target="_blank" rel="noopener">
            {{ article.title }}
          </a>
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
.article {
  display: flex;
  gap: 1rem;
  list-style: none;
  margin-bottom: 1.5rem;
}
.article img {
  max-width: 300px;
  height: auto;
  border-radius: 6px;
}
</style>
