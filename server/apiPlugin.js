import dotenv from 'dotenv'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { fetchTokenHolders } from './helius.js'
import {
  getPublicConfig,
  subscribeSse,
  updateLiveConfig,
  refreshHolders,
  clearRoundWinners,
  initHoldersRefresh,
  fullReset as resetLiveConfig,
} from './config.js'
import {
  initShowTicker,
  parseTimerInput,
  setTimer,
  endSession,
  setWinner,
  setPrizePool,
  clearPrizePoolOverride,
  resetShowToDefaults,
} from './show.js'

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')

dotenv.config({ path: join(rootDir, '.env') })

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

async function readJsonBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const text = Buffer.concat(chunks).toString()
  if (!text) return {}
  return JSON.parse(text)
}

async function fetchHoldersForMint(mint) {
  const apiKey = process.env.HELIUS_API_KEY
  if (!apiKey) {
    throw new Error('HELIUS_API_KEY is not set. Copy .env.example to .env and add your key.')
  }
  return fetchTokenHolders(mint, apiKey, getPublicConfig().excludedWallets ?? [])
}

export function initApiServices() {
  initShowTicker()
  initHoldersRefresh(fetchHoldersForMint)
}

export async function handleApiRequest(req, res, next) {
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname === '/api/health') {
    sendJson(res, 200, { ok: true, helius: Boolean(process.env.HELIUS_API_KEY) })
    return
  }

  if (url.pathname === '/api/live-config' && req.method === 'GET') {
    sendJson(res, 200, getPublicConfig())
    return
  }

  if (url.pathname === '/api/live-config/events' && req.method === 'GET') {
    subscribeSse(res)
    return
  }

  if (url.pathname === '/api/admin/config' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req)
      const { mint, partyCode, excludedWallets } = body

      if (mint !== undefined && mint !== '' && !BASE58_RE.test(mint.trim())) {
        sendJson(res, 400, { error: 'Invalid mint address' })
        return
      }

      if (partyCode !== undefined && partyCode !== '' && !/^[A-Z0-9]{4,12}$/i.test(partyCode.trim())) {
        sendJson(res, 400, { error: 'Party code must be 4–12 letters or numbers' })
        return
      }

      const data = await updateLiveConfig({ mint, partyCode, excludedWallets }, fetchHoldersForMint)
      sendJson(res, 200, data)
    } catch (err) {
      console.error('admin config error:', err)
      sendJson(res, 500, { error: err.message || 'Failed to update config' })
    }
    return
  }

  if (url.pathname === '/api/admin/timer' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req)
      const seconds = parseTimerInput(body.value ?? body.timer ?? '')
      setTimer(seconds)
      sendJson(res, 200, getPublicConfig())
    } catch (err) {
      sendJson(res, 400, { error: err.message })
    }
    return
  }

  if (url.pathname === '/api/admin/end-session' && req.method === 'POST') {
    try {
      endSession()
      sendJson(res, 200, getPublicConfig())
    } catch (err) {
      sendJson(res, 400, { error: err.message })
    }
    return
  }

  if (url.pathname === '/api/admin/winner' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req)
      setWinner(body.wallet ?? '')
      sendJson(res, 200, getPublicConfig())
    } catch (err) {
      sendJson(res, 400, { error: err.message })
    }
    return
  }

  if (url.pathname === '/api/admin/prize-pool' && req.method === 'PUT') {
    try {
      const body = await readJsonBody(req)
      if (body.resetToMarket) {
        await clearPrizePoolOverride()
      } else {
        setPrizePool(body.value ?? body.prizePool)
      }
      sendJson(res, 200, getPublicConfig())
    } catch (err) {
      sendJson(res, 400, { error: err.message })
    }
    return
  }

  if (url.pathname === '/api/admin/clear-winners' && req.method === 'POST') {
    try {
      sendJson(res, 200, clearRoundWinners())
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Failed to clear winners' })
    }
    return
  }

  if (url.pathname === '/api/admin/full-reset' && req.method === 'POST') {
    try {
      resetLiveConfig()
      resetShowToDefaults()
      sendJson(res, 200, getPublicConfig())
    } catch (err) {
      console.error('admin full-reset error:', err)
      sendJson(res, 500, { error: err.message || 'Failed to reset site' })
    }
    return
  }

  if (url.pathname === '/api/admin/refresh-holders' && req.method === 'POST') {
    try {
      const data = await refreshHolders(fetchHoldersForMint)
      sendJson(res, 200, data)
    } catch (err) {
      sendJson(res, 502, { error: err.message || 'Failed to refresh holders' })
    }
    return
  }

  if (url.pathname === '/api/token-holders') {
    const mint = url.searchParams.get('mint')?.trim()

    if (!mint || !BASE58_RE.test(mint)) {
      sendJson(res, 400, { error: 'Invalid mint address' })
      return
    }

    try {
      const data = await fetchHoldersForMint(mint)
      sendJson(res, 200, data)
    } catch (err) {
      console.error('token-holders error:', err)
      sendJson(res, 502, { error: err.message || 'Failed to fetch holders' })
    }
    return
  }

  next()
}

export function apiPlugin() {
  return {
    name: 'lolbeans-api',
    configureServer(server) {
      server.middlewares.use(handleApiRequest)
      initApiServices()
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleApiRequest)
      initApiServices()
    },
  }
}
