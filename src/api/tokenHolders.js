export async function fetchTokenHolders(mint) {
  let res
  try {
    res = await fetch(`/api/token-holders?mint=${encodeURIComponent(mint)}`)
  } catch {
    throw new Error('Could not reach the API. Is the dev server running?')
  }

  const text = await res.text()

  if (!text) {
    throw new Error(
      'API returned an empty response. Restart the dev server with npm run dev.',
    )
  }

  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('API returned invalid JSON. Restart the dev server.')
  }

  if (!res.ok) {
    throw new Error(data.error || 'Failed to load holders')
  }

  return data
}
