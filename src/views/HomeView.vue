<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { toggleFavorite, isFavorite, isRead, markRead } from '../favorites'
import { showToast } from '../toast'

const PAGE_SIZE = 30
const MAX_PAGES = 4 // Free plan returns up to 100 results per search. Raise on a paid plan.
const CACHE_KEY = 'newsCache'
const MAX_CACHE_ENTRIES = 10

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

const badgeColors = {
  general: '#6366f1',
  business: '#10b981',
  technology: '#0ea5e9',
  sports: '#f97316',
  health: '#ec4899',
  science: '#8b5cf6',
  entertainment: '#eab308',
  politics: '#ef4444',
  finance: '#14b8a6',
  world: '#3b82f6',
  regional: '#64748b',
}

const articles = ref([])
const loading = ref(true)
const loadingMore = ref(false)
const error = ref('')
const country = ref(localStorage.getItem('country') || 'NG')
const category = ref(localStorage.getItem('category') || 'general')
const query = ref('')
const layout = ref(localStorage.getItem('layout') || 'grid')
const hiddenSources = ref(JSON.parse(localStorage.getItem('hiddenSources') || '[]'))
const showSources = ref(false)
const page = ref(1)
const hasMore = ref(false)
const sentinel = ref(null)
const isOnline = ref(navigator.onLine)
const usingCache = ref(false)
const cachedAt = ref(null)

const currentCountry = computed(
  () => countries.find((c) => c.code === country.value)?.name ?? 'All countries',
)
const currentCategory = computed(
  () => categories.find((c) => c.value === category.value)?.label ?? 'General',
)

const seenSources = computed(() => {
  const names = new Set()
  articles.value.forEach((a) => names.add(sourceName(a.url)))
  hiddenSources.value.forEach((s) => names.add(s))
  return [...names].filter(Boolean).sort()
})

const visibleArticles = computed(() =>
  articles.value.filter((a) => !hiddenSources.value.includes(sourceName(a.url))),
)

function sourceName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function isHidden(name) {
  return hiddenSources.value.includes(name)
}

function toggleSource(name) {
  const index = hiddenSources.value.indexOf(name)
  if (index === -1) {
    hiddenSources.value.push(name)
    showToast(`Hiding ${name}`)
  } else {
    hiddenSources.value.splice(index, 1)
    showToast(`Showing ${name} again`)
  }
  localStorage.setItem('hiddenSources', JSON.stringify(hiddenSources.value))
}

function setLayout(value) {
  layout.value = value
  localStorage.setItem('layout', value)
}

function pickCategory(value) {
  category.value = value
  localStorage.setItem('category', value)
  fetchNews()
}

function onCountryChange() {
  localStorage.setItem('country', country.value)
  fetchNews()
}

function badgeLabel(value) {
  const text = (value || 'general').replace(/-/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function badgeColor(value) {
  return badgeColors[value] || '#64748b'
}

async function shareArticle(article) {
  const shareData = { title: article.title, text: article.title, url: article.url }
  try {
    if (navigator.share) {
      await navigator.share(shareData)
    } else {
      await navigator.clipboard.writeText(article.url)
      showToast('Link copied')
    }
  } catch (err) {
    if (err.name !== 'AbortError') showToast('Could not share this article')
  }
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T').replace(' +0000', 'Z'))
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function formatSavedTime(ms) {
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function mapArticle(item) {
  return {
    url: item.url,
    title: item.title,
    description: item.description,
    author: item.author,
    published: item.published,
    category: item.category?.[0] || 'general',
    urlToImage: item.image && item.image !== 'None' ? item.image : null,
  }
}

function cacheId() {
  return [country.value, category.value, query.value.trim()].join('|')
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}')
  } catch {
    return {}
  }
}

function saveCache(list) {
  const all = readCache()
  all[cacheId()] = { savedAt: Date.now(), articles: list }
  const newest = Object.entries(all)
    .sort((a, b) => b[1].savedAt - a[1].savedAt)
    .slice(0, MAX_CACHE_ENTRIES)
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(newest)))
  } catch {
    // Storage is full. Skip caching rather than break the page.
  }
}

function loadCache() {
  return readCache()[cacheId()] || null
}

async function requestPage(pageNumber) {
  const params = new URLSearchParams({
    category: category.value,
    page_number: String(pageNumber),
    page_size: String(PAGE_SIZE),
  })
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
  return data.news.map(mapArticle)
}

async function fetchNews() {
  loading.value = true
  error.value = ''
  usingCache.value = false
  page.value = 1
  try {
    if (!navigator.onLine) throw new TypeError('offline')
    const list = await requestPage(1)
    articles.value = list
    hasMore.value = list.length === PAGE_SIZE && page.value < MAX_PAGES
    saveCache(list)
  } catch (err) {
    const offline = err instanceof TypeError || !navigator.onLine
    const cached = offline ? loadCache() : null
    if (cached) {
      articles.value = cached.articles
      cachedAt.value = cached.savedAt
      usingCache.value = true
      hasMore.value = false
    } else {
      articles.value = []
      hasMore.value = false
      error.value = offline
        ? "You're offline, and no saved headlines exist for this selection yet."
        : err.message
    }
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (!hasMore.value || loadingMore.value || loading.value || usingCache.value) return
  if (!navigator.onLine) return
  loadingMore.value = true
  try {
    const nextPage = page.value + 1
    const list = await requestPage(nextPage)
    const seen = new Set(articles.value.map((a) => a.url))
    articles.value.push(...list.filter((a) => !seen.has(a.url)))
    page.value = nextPage
    hasMore.value = list.length === PAGE_SIZE && page.value < MAX_PAGES
  } catch (err) {
    showToast('Could not load more articles')
  } finally {
    loadingMore.value = false
  }
}

function onOnline() {
  isOnline.value = true
  showToast('Back online')
}

function onOffline() {
  isOnline.value = false
  showToast("You're offline. Saved headlines will show.")
}

let observer

onMounted(() => {
  fetchNews()
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) loadMore()
    },
    { rootMargin: '200px' },
  )
  if (sentinel.value) observer.observe(sentinel.value)
})

onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('online', onOnline)
  window.removeEventListener('offline', onOffline)
})
</script>

<template>
  <main class="page">
    <header class="hero">
      <span class="eyebrow">Live news</span>
      <h1>Top Headlines</h1>
      <p class="sub">
        {{ currentCountry }} · {{ currentCategory }}
        <span v-if="!isOnline" class="offline-pill">Offline</span>
      </p>
    </header>

    <section class="controls">
      <label class="field">
        <span>Country</span>
        <select v-model="country" @change="onCountryChange">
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

    <div v-if="usingCache" class="offline-banner" role="status">
      <span>
        📴 Showing saved headlines from {{ formatSavedTime(cachedAt) }}.
        <template v-if="!isOnline">You're offline.</template>
      </span>
      <button class="primary" :disabled="!isOnline" @click="fetchNews">Refresh</button>
    </div>

    <section v-if="seenSources.length" class="sources">
      <button class="sources-toggle" @click="showSources = !showSources">
        {{ showSources ? 'Hide source filter' : 'Filter sources' }}
        <span v-if="hiddenSources.length">({{ hiddenSources.length }} hidden)</span>
      </button>

      <div v-if="showSources" class="sources-panel">
        <p class="sources-help">Click a source to hide its articles. Click again to show them.</p>
        <div class="source-chips">
          <button
            v-for="name in seenSources"
            :key="name"
            class="source-chip"
            :class="{ off: isHidden(name) }"
            @click="toggleSource(name)"
          >
            {{ isHidden(name) ? '✕ ' : '' }}{{ name }}
          </button>
        </div>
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
      <p>{{ error }}</p>
      <button class="primary" @click="fetchNews">Try again</button>
    </div>

    <div v-else-if="visibleArticles.length === 0" class="state">
      <p v-if="articles.length">
        All articles here come from hidden sources. Open the source filter to show them again.
      </p>
      <p v-else>No articles found. Try another country, category, or search term.</p>
    </div>

    <ul v-else class="grid" :class="`layout-${layout}`">
      <li
        v-for="(article, i) in visibleArticles"
        :key="article.url"
        class="card"
        :class="{ 'is-read': isRead(article) }"
        :style="{ animationDelay: `${(i % PAGE_SIZE) * 40}ms` }"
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
          <span class="badge" :style="{ background: badgeColor(article.category) }">
            {{ badgeLabel(article.category) }}
          </span>
          <p class="meta">
            <span class="source">{{ sourceName(article.url) }} · </span>
            <span v-if="article.author">{{ article.author }} · </span>
            <span>{{ formatDate(article.published) }}</span>
          </p>
          <a
            class="card-title"
            :href="article.url"
            target="_blank"
            rel="noopener"
            @click="markRead(article)"
          >
            {{ article.title }}
          </a>
          <p class="desc">{{ article.description }}</p>

          <div class="actions">
            <button
              class="save"
              :class="{ saved: isFavorite(article) }"
              @click="toggleFavorite(article)"
            >
              {{ isFavorite(article) ? '★ Saved' : '☆ Save' }}
            </button>
            <button class="share" @click="shareArticle(article)" title="Share this article">
              ⤴ Share
            </button>
            <a
              class="read"
              :href="article.url"
              target="_blank"
              rel="noopener"
              @click="markRead(article)"
            >
              Read →
            </a>
          </div>
        </div>
      </li>
    </ul>

    <div v-if="!loading && !error && articles.length && !usingCache" class="more">
      <p v-if="loadingMore" class="more-text">Loading more stories…</p>
      <button v-else-if="hasMore" class="primary" @click="loadMore">Load more</button>
      <p v-else class="more-text">You've reached the end of the results.</p>
    </div>

    <div ref="sentinel" class="sentinel"></div>
  </main>
</template>

<style scoped>
.page {
  max-width: 1080px;
  margin: 0 auto;
  padding: 2rem 1.25rem 3rem;
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
  color: var(--text);
}
.page::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  background: linear-gradient(120deg, #a5b4fc33, #f9a8d433, #6ee7b733, #fcd34d33);
  background-size: 300% 300%;
  animation: drift 18s ease infinite;
  pointer-events: none;
}
.hero {
  position: relative;
  text-align: center;
  padding: 1.5rem 0 1.25rem;
  animation: fadeUp 0.6s ease both;
}
.hero::before {
  content: '';
  position: absolute;
  top: -30px;
  left: 50%;
  width: 460px;
  height: 220px;
  background: radial-gradient(circle, var(--accent), transparent 70%);
  opacity: 0.25;
  filter: blur(30px);
  pointer-events: none;
  transform: translateX(-50%);
  animation: float 7s ease-in-out infinite;
}
.eyebrow {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--border);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}
h1 {
  font-size: clamp(2rem, 5vw, 3rem);
  margin: 0.5rem 0 0.25rem;
  background: linear-gradient(90deg, var(--accent), var(--accent-2));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.sub {
  margin: 0;
  color: var(--muted);
}
.offline-pill {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.1rem 0.6rem;
  border-radius: 999px;
  background: #dc2626;
  color: white;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.9rem;
  padding: 1rem;
  margin-bottom: 1rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 16px;
  box-shadow: var(--shadow);
}
.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--muted);
}
select,
input {
  padding: 0.6rem 0.8rem;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--input-bg);
  color: var(--text);
  font-size: 0.95rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}
select {
  min-width: 170px;
}
select:focus,
input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
}
.search {
  display: flex;
  flex: 1;
  gap: 0.5rem;
  min-width: 240px;
}
.search input {
  flex: 1;
}

.primary {
  padding: 0.6rem 1.1rem;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: white;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}
.primary:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-hover);
}
.primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.icon-btn {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--input-bg);
  color: var(--accent);
  font-size: 1.1rem;
  cursor: pointer;
}
.icon-btn.spinning {
  animation: spin 0.8s linear infinite;
}

.offline-banner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  background: var(--card);
  border: 1px solid #f59e0b;
  color: var(--text);
  font-size: 0.92rem;
  animation: fadeUp 0.35s ease both;
}

.chips-field {
  flex: 1 1 100%;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.chip {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--input-bg);
  color: var(--text);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}
.chip:hover {
  transform: translateY(-2px);
}
.chip.active {
  color: white;
  border-color: transparent;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}
.chip-general.active {
  background: #6366f1;
}
.chip-business.active {
  background: #10b981;
}
.chip-technology.active {
  background: #0ea5e9;
}
.chip-sports.active {
  background: #f97316;
}
.chip-health.active {
  background: #ec4899;
}
.chip-science.active {
  background: #8b5cf6;
}
.chip-entertainment.active {
  background: #eab308;
}

.layout-switch {
  display: flex;
  gap: 0.35rem;
  padding: 0.25rem;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--input-bg);
}
.layout-btn {
  padding: 0.45rem 0.75rem;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}
.layout-btn:hover {
  color: var(--text);
}
.layout-btn.active {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: white;
}

.sources {
  margin-bottom: 1.5rem;
}
.sources-toggle {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--card);
  color: var(--accent);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.sources-panel {
  margin-top: 0.75rem;
  padding: 1rem;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow);
  animation: fadeUp 0.3s ease both;
}
.sources-help {
  margin: 0 0 0.75rem;
  color: var(--muted);
  font-size: 0.88rem;
}
.source-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.source-chip {
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    background 0.2s ease,
    color 0.2s ease;
}
.source-chip:hover {
  transform: translateY(-1px);
}
.source-chip.off {
  background: #dc2626;
  border-color: #dc2626;
  color: white;
  text-decoration: line-through;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: flex;
  flex-direction: column;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: var(--shadow);
  animation: fadeUp 0.5s ease both;
  transform-style: preserve-3d;
  will-change: transform;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    opacity 0.25s ease;
}
.card:hover {
  transform: perspective(900px) translateY(-6px) rotateX(2deg) rotateY(-2deg);
  box-shadow: var(--shadow-hover);
}
.card:nth-child(even):hover {
  transform: perspective(900px) translateY(-6px) rotateX(2deg) rotateY(2deg);
}
.card.is-read {
  opacity: 0.7;
}
.card.is-read .card-title {
  text-decoration: line-through;
}

.thumb {
  height: 180px;
  overflow: hidden;
  background: var(--border);
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}
.card:hover .thumb img {
  transform: scale(1.06);
}
.thumb-fallback {
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 2.5rem;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  opacity: 0.85;
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem 1.1rem 1.1rem;
}
.badge {
  align-self: flex-start;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  color: white;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.meta {
  margin: 0;
  font-size: 0.8rem;
  color: var(--muted);
}
.source {
  font-weight: 700;
  color: var(--accent);
}
.card-title {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--link);
  text-decoration: none;
}
.card-title:hover {
  text-decoration: underline;
}
.desc {
  margin: 0;
  color: var(--muted);
  font-size: 0.92rem;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.5rem;
}
.save,
.share {
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.save:hover,
.share:hover {
  border-color: var(--accent);
}
.save.saved {
  background: var(--accent);
  border-color: transparent;
  color: white;
  animation: pop 0.35s ease;
}
.read {
  margin-left: auto;
  color: var(--accent);
  font-weight: 600;
  font-size: 0.9rem;
  text-decoration: none;
}
.read:hover {
  text-decoration: underline;
}

.layout-list.grid {
  grid-template-columns: 1fr;
  gap: 1rem;
}
.layout-list .card {
  flex-direction: row;
}
.layout-list .thumb {
  width: 240px;
  height: auto;
  min-height: 160px;
  flex-shrink: 0;
}

.layout-compact.grid {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.9rem;
}
.layout-compact .thumb {
  height: 120px;
}
.layout-compact .desc {
  display: none;
}
.layout-compact .card-title {
  font-size: 0.95rem;
}
.layout-compact .body {
  padding: 0.85rem;
}

.more {
  display: grid;
  place-items: center;
  margin: 2rem 0 0.5rem;
}
.more-text {
  margin: 0;
  color: var(--muted);
  font-size: 0.92rem;
}

.sentinel {
  height: 1px;
}

.skeleton {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  padding-bottom: 1rem;
  animation: fadeUp 0.4s ease both;
}
.sk-img,
.sk-line {
  background: linear-gradient(90deg, var(--border) 25%, transparent 37%, var(--border) 63%);
  background-size: 400% 100%;
  animation: shimmer 1.4s ease infinite;
}
.sk-img {
  height: 180px;
}
.sk-line {
  height: 12px;
  margin: 0.8rem 1.1rem 0;
  border-radius: 6px;
}
.sk-line.short {
  width: 50%;
}

.state {
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--muted);
  background: var(--card);
  border: 1px dashed var(--border);
  border-radius: 16px;
  animation: fadeUp 0.4s ease both;
}
.state.error {
  color: #dc2626;
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}
@keyframes pop {
  0% {
    transform: scale(0.9);
  }
  60% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes float {
  0%,
  100% {
    transform: translate(-50%, 0);
  }
  50% {
    transform: translate(-50%, 12px);
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes drift {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

@media (max-width: 640px) {
  .controls {
    padding: 0.75rem;
  }
  select {
    min-width: 0;
    width: 100%;
  }
  .field {
    flex: 1 1 45%;
  }
  .hero::before {
    display: none;
  }
  .layout-list .card {
    flex-direction: column;
  }
  .layout-list .thumb {
    width: 100%;
    height: 180px;
  }
}
</style>
