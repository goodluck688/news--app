import { ref } from 'vue'
import { showToast } from './toast'

export const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))
export const readUrls = ref(JSON.parse(localStorage.getItem('readUrls') || '[]'))

export function toggleFavorite(article) {
  const index = favorites.value.findIndex((a) => a.url === article.url)
  if (index === -1) {
    favorites.value.push({ url: article.url, title: article.title })
  } else {
    favorites.value.splice(index, 1)
  }
  localStorage.setItem('favorites', JSON.stringify(favorites.value))
  showToast(index === -1 ? 'Article saved' : 'Article removed')
}

export function isFavorite(article) {
  return favorites.value.some((a) => a.url === article.url)
}

export function isRead(article) {
  return readUrls.value.includes(article.url)
}

export function markRead(article) {
  if (isRead(article)) return
  readUrls.value.push(article.url)
  localStorage.setItem('readUrls', JSON.stringify(readUrls.value))
}

export function toggleRead(article) {
  const index = readUrls.value.indexOf(article.url)
  if (index === -1) {
    readUrls.value.push(article.url)
  } else {
    readUrls.value.splice(index, 1)
  }
  localStorage.setItem('readUrls', JSON.stringify(readUrls.value))
}
