import { ref } from 'vue'

export const toasts = ref([])
let nextId = 0

export function showToast(message) {
  const id = nextId++
  toasts.value.push({ id, message })
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 2400)
}
