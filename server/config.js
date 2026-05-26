import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const CONFIG_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'live-config.json')

const DEFAULT_CONFIG = {
  mint: '',
  partyCode: 'BEAN4729',
  version: 0,
  updatedAt: null,
  holders: null,
  holdersLoading: false,
  holdersError: null,
  currentRound: 1,
  roundWinners: [],
  excludedWallets: [],
}

const sseClients = new Set()
let config = loadConfig()
let holderFetchId = 0

const DEFAULT_SHOW = {
  showPhase: 'timer',
  countdown: 360,
  winnerWallet: null,
  winnerCountdown: null,
  prizePool: 0,
  marketCapUsd: null,
}

let showState = { ...DEFAULT_SHOW }

function loadConfig() {
  try {
    if (existsSync(CONFIG_PATH)) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(readFileSync(CONFIG_PATH, 'utf8')) }
    }
  } catch (err) {
    console.error('Failed to load live config:', err)
  }
  return { ...DEFAULT_CONFIG }
}

function persistConfig() {
  const dir = dirname(CONFIG_PATH)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2))
}

export function getPublicConfig() {
  return {
    mint: config.mint,
    partyCode: config.partyCode,
    version: config.version,
    updatedAt: config.updatedAt,
    holders: config.holders,
    holdersLoading: config.holdersLoading,
    holdersError: config.holdersError,
    currentRound: config.currentRound ?? 1,
    roundWinners: config.roundWinners ?? [],
    excludedWallets: config.excludedWallets ?? [],
    ...showState,
  }
}

export function getPartyCode() {
  return config.partyCode
}

export function getMint() {
  return config.mint?.trim() ?? ''
}

export function patchShowState(partial, { silent = false } = {}) {
  showState = { ...showState, ...partial }
  if (!silent) {
    config = { ...config, version: config.version + 1, updatedAt: new Date().toISOString() }
  }
  broadcast()
}

export function broadcastShow() {
  broadcast()
}

function patchConfig(partial) {
  config = {
    ...config,
    ...partial,
    version: config.version + 1,
    updatedAt: new Date().toISOString(),
  }
  persistConfig()
  broadcast()
  return config
}

export function subscribeSse(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write(`data: ${JSON.stringify(getPublicConfig())}\n\n`)
  sseClients.add(res)
  res.on('close', () => sseClients.delete(res))
}

function broadcast() {
  const payload = `data: ${JSON.stringify(getPublicConfig())}\n\n`
  for (const client of sseClients) {
    client.write(payload)
  }
}

async function loadHoldersForCurrentMint(fetchHolders, { silent = false } = {}) {
  if (!config.mint) {
    patchConfig({ holders: null, holdersLoading: false, holdersError: null })
    return getPublicConfig()
  }

  const fetchId = ++holderFetchId
  if (!silent) {
    patchConfig({ holdersLoading: true, holdersError: null })
  }

  try {
    const holders = await fetchHolders(config.mint, config.excludedWallets ?? [])
    if (fetchId !== holderFetchId) return getPublicConfig()
    patchConfig({ holders, holdersLoading: false, holdersError: null })
  } catch (err) {
    if (fetchId !== holderFetchId) return getPublicConfig()
    if (silent) {
      console.error('Background holder refresh failed:', err.message)
      return getPublicConfig()
    }
    patchConfig({
      holders: null,
      holdersLoading: false,
      holdersError: err.message || 'Failed to fetch holders',
    })
  }

  return getPublicConfig()
}

export async function updateLiveConfig({ mint, partyCode, excludedWallets }, fetchHolders) {
  const previousMint = config.mint
  const next = {}

  if (partyCode !== undefined) {
    next.partyCode = partyCode.trim().toUpperCase() || DEFAULT_CONFIG.partyCode
  }

  if (mint !== undefined) {
    next.mint = mint.trim()
  }

  if (excludedWallets !== undefined) {
    next.excludedWallets = parseExcludedWallets(excludedWallets)
  }

  patchConfig(next)

  const mintChanged = mint !== undefined && next.mint !== previousMint
  const excludedChanged = excludedWallets !== undefined
  if (mintChanged || excludedChanged) {
    const result = await loadHoldersForCurrentMint(fetchHolders)
    if (mintChanged) {
      const { clearPrizePoolOverride } = await import('./show.js')
      await clearPrizePoolOverride()
    } else {
      const { refreshPrizePoolFromMarket } = await import('./show.js')
      refreshPrizePoolFromMarket().catch(() => {})
    }
    return result
  }

  return getPublicConfig()
}

function parseExcludedWallets(input) {
  if (Array.isArray(input)) {
    return input.map((w) => w.trim()).filter(Boolean)
  }
  if (typeof input === 'string') {
    return input
      .split(/[\n,]+/)
      .map((w) => w.trim())
      .filter(Boolean)
  }
  return []
}

export function refreshHolders(fetchHolders, options) {
  if (!config.mint) return Promise.resolve(getPublicConfig())
  return loadHoldersForCurrentMint(fetchHolders, options)
}

const HOLDERS_REFRESH_MIN_MS = 10_000
const HOLDERS_REFRESH_MAX_MS = 20_000
let holdersRefreshTimer = null
let holdersRefreshInFlight = false

function nextRefreshDelayMs() {
  return HOLDERS_REFRESH_MIN_MS + Math.random() * (HOLDERS_REFRESH_MAX_MS - HOLDERS_REFRESH_MIN_MS)
}

function scheduleHoldersRefresh(fetchHolders) {
  if (holdersRefreshTimer) clearTimeout(holdersRefreshTimer)
  holdersRefreshTimer = setTimeout(async () => {
    if (config.mint && !holdersRefreshInFlight) {
      holdersRefreshInFlight = true
      try {
        await loadHoldersForCurrentMint(fetchHolders, { silent: true })
      } finally {
        holdersRefreshInFlight = false
      }
    }
    scheduleHoldersRefresh(fetchHolders)
  }, nextRefreshDelayMs())
}

export function initHoldersRefresh(fetchHolders) {
  if (config.mint) {
    loadHoldersForCurrentMint(fetchHolders, { silent: true }).catch(() => {})
  }
  scheduleHoldersRefresh(fetchHolders)
}

export function addRoundWinner({ wallet, prize }) {
  const round = config.currentRound ?? 1
  const entry = { round, wallet, prize }
  patchConfig({
    roundWinners: [entry, ...(config.roundWinners ?? [])],
    currentRound: round + 1,
  })
  return entry
}

export function clearRoundWinners() {
  patchConfig({
    roundWinners: [],
    currentRound: 1,
  })
  return getPublicConfig()
}

export function fullReset() {
  holderFetchId++
  config = {
    ...DEFAULT_CONFIG,
    version: (config.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  }
  showState = { ...DEFAULT_SHOW }
  persistConfig()
  return config
}
