<script setup>
import { ref, computed, onMounted } from 'vue'
import { toggleFavorite, isFavorite } from '../favorites'

const countries = [
  { code: '', name: 'All countries' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'KE', name: 'Kenya' },
  { code: 'GH', name: 'Ghana' },
  { code: 'IN', name: 'India' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
]

const categories = [
  { value: 'general', label: 'General' },
  { value: 'business', label: 'Business' },
  { value: 'technology', label: 'Technology' },
  { value: 'sports', label: 'Sports' },
  { value: 'health', label: 'Health' },
  { value: 'science', label: 'Science' },
  { value: 'entertainment', label: 'Entertainment' },
]

const layouts = [
  { value: 'grid', label: '▦ Grid' },
  { value: 'list', label: '☰ List' },
  { value: 'compact', label: '▤ Compact' },
]

const articles = ref([])
const loading = ref(true)
const error = ref('')
const country = ref('NG')
const category = ref('general')
const query = ref('')
const layout = ref(localStorage.getItem('layout') || 'grid')

const currentCountry = computed(
  () => countries.find((c) => c.code === country.value)?.name ?? 'All countries',
)
const currentCategory = computed(
  () => categories.find((c) => c.value === category.value)?.label ?? 'General',
)

function setLayout(value) {
  layout.value = value
  localStorage.setItem('layout', value)
}

function pickCategory(value) {
  category.value = value
  fetchNews()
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
    const params = new URLSearchParams({ category: category.value })
    if (country.value) params.set('country', country.value)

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
  <main class="page">
    <header class="hero">
      <span class="eyebrow">Live news</span>
      <h1>Top Headlines</h1>
      <p class="sub">{{ currentCountry }} · {{ currentCategory }}</p>
    </header>

    <section class="controls">
      <label class="field">
        <span>Country</span>
        <select v-model="country" @change="fetchNews">
          <option v-for="c in countries" :key="c.code" :value="c.code">
            {{ c.name }}
          </option>
        </select>
      </label>

      <div class="field chips-field">
        <span>Category</span>
        <div class="chips">
          <button
            v-for="c in categories"
            :key="c.value"
            class="chip"
            :class="[`chip-${c.value}`, { active: category === c.value }]"
            @click="pickCategory(c.value)"
          >
            {{ c.label }}
          </button>
        </div>
      </div>

      <div class="search">
        <input v-model="query" placeholder="Search headlines…" @keyup.enter="fetchNews" />
        <button class="primary" @click="fetchNews">Search</button>
        <button class="icon-btn" :class="{ spinning: loading }" @click="fetchNews" title="Refresh">
          ⟳
        </button>
      </div>

      <div class="layout-switch" role="group" aria-label="Layout">
        <button
          v-for="l in layouts"
          :key="l.value"
          class="layout-btn"
          :class="{ active: layout === l.value }"
          @click="setLayout(l.value)"
        >
          {{ l.label }}
        </button>
      </div>
    </section>

    <ul v-if="loading" class="grid" :class="`layout-${layout}`">
      <li v-for="n in 6" :key="n" class="skeleton">
        <div class="sk-img"></div>
        <div class="sk-line"></div>
        <div class="sk-line"></div>
        <div class="sk-line short"></div>
      </li>
    </ul>

    <div v-else-if="error" class="state error">
      <p>Something went wrong: {{ error }}</p>
      <button class="primary" @click="fetchNews">Try again</button>
    </div>

    <div v-else-if="articles.length === 0" class="state">
      <p>No articles found. Try another country, category, or search term.</p>
    </div>

    <ul v-else class="grid" :class="`layout-${layout}`">
      <li
        v-for="(article, i) in articles"
        :key="article.url"
        class="card"
        :style="{ animationDelay: `${i * 60}ms` }"
      >
        <div class="thumb">
          <img
            v-if="article.urlToImage"
            :src="article.urlToImage"
            :alt="article.title"
            loading="lazy"
          />
          <div v-else class="thumb-fallback">📰</div>
        </div>

        <div class="body">
          <p class="meta">
            <span v-if="article.author">{{ article.author }} · </span>
            <span>{{ formatDate(article.published) }}</span>
          </p>
        </div>
      </li>
    </ul>
  </main>
</template>
