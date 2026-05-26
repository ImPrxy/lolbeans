import { useState, useEffect, useRef } from 'react'

async function fetchConfig() {
  const res = await fetch('/api/live-config')
  const text = await res.text()
  if (!text) throw new Error('Empty config response')
  const data = JSON.parse(text)
  if (!res.ok) throw new Error(data.error || 'Failed to load config')
  return data
}

export function useLiveConfig() {
  const [config, setConfig] = useState(null)
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(null)
  const versionRef = useRef(0)

  const applyConfig = (data) => {
    setConfig(data)
    if (data.version >= versionRef.current) {
      versionRef.current = data.version
    }
  }

  useEffect(() => {
    let es = null
    let pollTimer = null
    let closed = false

    function apply(data) {
      applyConfig(data)
    }

    function connectSse() {
      es = new EventSource('/api/live-config/events')

      es.onopen = () => {
        if (!closed) setConnected(true)
      }

      es.onmessage = (event) => {
        try {
          apply(JSON.parse(event.data))
          setError(null)
        } catch {
          /* ignore parse errors */
        }
      }

      es.onerror = () => {
        setConnected(false)
        es?.close()
        es = null
        if (!closed) pollTimer = setTimeout(startPolling, 2000)
      }
    }

    function startPolling() {
      if (closed) return
      fetchConfig()
        .then((data) => {
          apply(data)
          setConnected(true)
          setError(null)
        })
        .catch((err) => setError(err.message))

      pollTimer = setTimeout(startPolling, 3000)
    }

    fetchConfig()
      .then((data) => {
        apply(data)
        setConnected(true)
      })
      .catch((err) => setError(err.message))

    connectSse()

    return () => {
      closed = true
      es?.close()
      if (pollTimer) clearTimeout(pollTimer)
    }
  }, [])

  return { config, connected, error, applyConfig }
}

export async function publishConfig({ mint, partyCode, excludedWallets }) {
  const res = await fetch('/api/admin/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mint, partyCode, excludedWallets }),
  })

  const text = await res.text()
  const data = text ? JSON.parse(text) : {}
  if (!res.ok) throw new Error(data.error || 'Failed to publish')
  return data
}

export async function refreshHolders() {
  const res = await fetch('/api/admin/refresh-holders', { method: 'POST' })
  const text = await res.text()
  const data = text ? JSON.parse(text) : {}
  if (!res.ok) throw new Error(data.error || 'Failed to refresh holders')
  return data
}

async function adminPost(path, body) {
  const res = await fetch(path, {
    method: body ? 'PUT' : 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  const data = text ? JSON.parse(text) : {}
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export function setTimer(value) {
  return adminPost('/api/admin/timer', { value })
}

export function endSession() {
  return fetch('/api/admin/end-session', { method: 'POST' }).then(async (res) => {
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}
    if (!res.ok) throw new Error(data.error || 'Request failed')
    return data
  })
}

export function publishWinner(wallet) {
  return adminPost('/api/admin/winner', { wallet })
}

export function clearRoundWinners() {
  return fetch('/api/admin/clear-winners', { method: 'POST' }).then(async (res) => {
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}
    if (!res.ok) throw new Error(data.error || 'Request failed')
    return data
  })
}

export function setPrizePool(value) {
  return adminPost('/api/admin/prize-pool', { value })
}

export function resetPrizePoolToMarket() {
  return adminPost('/api/admin/prize-pool', { resetToMarket: true })
}

export function fullResetSite() {
  return fetch('/api/admin/full-reset', { method: 'POST' }).then(async (res) => {
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}
    if (!res.ok) throw new Error(data.error || 'Failed to reset site')
    return data
  })
}
