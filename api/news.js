export default async function handler(req, res) {
  const apiKey = process.env.CURRENTS_API_KEY
  if (!apiKey) {
    return res.status(500).json({ status: 'error', message: 'Server is missing its API key' })
  }

  const {
    endpoint = 'latest-news',
    category = 'general',
    keywords = '',
    country = '',
    page_number = '1',
    page_size = '30',
  } = req.query

  const params = new URLSearchParams({
    apiKey,
    language: 'en',
    category,
    page_number,
    page_size,
  })
  if (country) params.set('country', country)
  if (endpoint === 'search' && keywords) params.set('keywords', keywords)

  const path = endpoint === 'search' ? 'search' : 'latest-news'

  try {
    const response = await fetch(`https://api.currentsapi.services/v1/${path}?${params}`)
    const data = await response.json()
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate')
    res.status(response.status).json(data)
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
}
