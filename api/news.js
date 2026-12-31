export default async function handler(req, res) {
  const apiKey = process.env.CURRENTS_API_KEY
  if (!apiKey) {
    return res.status(500).json({ status: 'error', message: 'Server is missing its API key' })
  }

  if (req.query.debug === '1') {
    return res.json({ keyLength: apiKey.length })
  }

  const { endpoint = 'latest-news', category = 'general', keywords = '' } = req.query

  const params = new URLSearchParams({
    apiKey,
    country: 'US',
    language: 'en',
    category,
  })
  if (endpoint === 'search' && keywords) {
    params.set('keywords', keywords)
  }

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
