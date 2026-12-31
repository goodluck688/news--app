import { ref, watch } from 'vue'

const saved = localStorage.getItem('theme')
export const dark = ref(saved === 'dark')

watch(
  dark,
  (value) => {
    document.documentElement.dataset.theme = value ? 'dark' : 'light'
    localStorage.setItem('theme', value ? 'dark' : 'light')
  },
  { immediate: true },
)

export function toggleTheme() {
  dark.value = !dark.value
}
