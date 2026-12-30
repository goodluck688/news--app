<template>
  <header class="nav">
    <RouterLink to="/">Headlines</RouterLink>
    <RouterLink to="/saved">Saved</RouterLink>
  </header>
  <RouterView />
</template>

<style scoped>
.nav {
  display: flex;
  gap: 1.5rem;
  max-width: 900px;
  margin: 0 auto;
  padding: 1rem;
  border-bottom: 1px solid #e5e7eb;
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
}
.nav a {
  color: #2563eb;
  font-weight: 600;
  text-decoration: none;
}
.nav a.router-link-active {
  text-decoration: underline;
}
</style>
