# Top Headlines

A news web app built with Vue 3 and Vite. Browse headlines by country and category, search, save articles, and read offline.

**Live demo:** https://news-app-ruby-eta.vercel.app

## Features

- Headlines by country (including Nigeria) and category, with colorful category chips
- Search across headlines
- Three layouts: Grid, List, and Compact
- Infinite scroll with a "Load more" fallback
- Save articles and mark them as read, with a Saved page
- Share button (uses the device's share menu when available)
- Source filter to hide publishers you don't want
- Offline mode, showing the last saved headlines
- Dark and light themes, text size control, and keyboard shortcuts (`/`, `D`, `?`)
- Remembers your country, category, layout, and settings

## Tech stack

- **Frontend:** Vue 3, Vue Router, Vite
- **Backend:** A Vercel serverless function (`api/news.js`) that keeps the API key on the server
- **News data:** Currents API
- **Hosting:** Vercel

## Run it locally

1. Clone the repository and open the project folder.
2. Install dependencies:
