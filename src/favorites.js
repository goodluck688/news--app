import { ref } from 'vue'

export const favorites = ref(JSON.parse(localStorage.getItem('favorites') || '[]'))

export function toggleFavorite(article) {
  const index = favorites.value.findIndex((a) => a.url === article.url)
  if (index === -1) {
    favorites.value.push({ url: article.url, title: article.title })
  } else {
    favorites.value.splice(index, 1)
  }
  localStorage.setItem('favorites', JSON.stringify(favorites.value))
}

export function isFavorite(article) {
  return favorites.value.some((a) => a.url === article.url)
}
