import { patchShowState, addRoundWinner, getMint } from './config.js'
import { fetchTokenMarketData } from './market.js'

const DEFAULT_TIMER_SECONDS = 360 // 6 minutes
const PRELIVE_SECONDS = 5
const WINNER_DISPLAY_SECONDS = 5
const POOL_REFRESH_MS = 30_000

let show = {
  phase: 'timer',
  countdown: DEFAULT_TIMER_SECONDS,
  winnerWallet: null,
  winnerCountdown: null,
  prizePool: 0,
  prizePoolAtEnd: null,
  marketCapUsd: null,
  prizePoolManualOverride: false,
}

let sessionTimerSeconds = DEFAULT_TIMER_SECONDS
let tickInterval = null
let poolRefreshInFlight = false

export function initShowTicker() {
  if (tickInterval) return
  tickInterval = setInterval(tick, 1000)
  setInterval(() => {
    refreshPrizePoolFromMarket().catch(() => {})
  }, POOL_REFRESH_MS)
  refreshPrizePoolFromMarket().catch(() => {})
}

export async function refreshPrizePoolFromMarket() {
  if (poolRefreshInFlight) return
  if (show.prizePoolManualOverride) return
  if (show.phase === 'live' || show.phase === 'calculating' || show.phase === 'winner') {
    return
  }

  const mint = getMint()
  if (!mint) {
    show.prizePool = 0
    show.marketCapUsd = null
    syncShow(true)
    return
  }

  poolRefreshInFlight = true
  try {
    const data = await fetchTokenMarketData(mint)
    if (!data) return
    show.prizePool = data.prizePoolSol
    show.marketCapUsd = data.marketCapUsd
    syncShow(true)
  } finally {
    poolRefreshInFlight = false
  }
}

function tick() {
  if (show.phase === 'winner' && show.winnerCountdown != null && show.winnerCountdown > 0) {
    if (show.winnerCountdown === 1) {
      startNextSession()
      return
    }
    show.winnerCountdown -= 1
    syncShow(true)
    return
  }

  if (show.phase === 'timer' && show.countdown > 0) {
    show.countdown -= 1
    syncShow(true)
    if (show.countdown === 0) {
      show.phase = 'prelive'
      show.countdown = PRELIVE_SECONDS
      syncShow(true)
    }
    return
  }

  if (show.phase === 'prelive' && show.countdown > 0) {
    show.countdown -= 1
    syncShow(true)
    if (show.countdown === 0) {
      show.phase = 'live'
      syncShow(true)
    }
  }
}

function syncShow(silent = false) {
  patchShowState(
    {
      showPhase: show.phase,
      countdown: show.countdown,
      winnerWallet: show.winnerWallet,
      winnerCountdown: show.winnerCountdown,
      prizePool: show.prizePool,
      marketCapUsd: show.marketCapUsd,
      prizePoolManualOverride: show.prizePoolManualOverride,
    },
    { silent },
  )
}

function startNextSession() {
  show = {
    phase: 'timer',
    countdown: sessionTimerSeconds,
    winnerWallet: null,
    winnerCountdown: null,
    prizePool: show.prizePool,
    prizePoolAtEnd: null,
    marketCapUsd: show.marketCapUsd,
    prizePoolManualOverride: false,
  }
  syncShow()
  refreshPrizePoolFromMarket().catch(() => {})
}

export function parseTimerInput(input) {
  const trimmed = String(input).trim()
  if (!trimmed) throw new Error('Enter a timer value')

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':')
    if (parts.length !== 2) throw new Error('Use MM:SS format (e.g. 06:00 or 02:13)')
    const mm = parseInt(parts[0], 10)
    const ss = parseInt(parts[1], 10)
    if (Number.isNaN(mm) || Number.isNaN(ss) || mm < 0 || ss < 0 || ss >= 60) {
      throw new Error('Invalid MM:SS value')
    }
    const total = mm * 60 + ss
    if (total <= 0) throw new Error('Timer must be greater than 0')
    return total
  }

  const num = Number(trimmed)
  if (Number.isNaN(num) || num <= 0) throw new Error('Invalid timer value')
  return Math.round(num * 60)
}

export function formatTimerInput(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export function setTimer(seconds) {
  if (!Number.isInteger(seconds) || seconds <= 0) {
    throw new Error('Timer must be a positive number of seconds')
  }
  sessionTimerSeconds = seconds
  show = {
    phase: 'timer',
    countdown: seconds,
    winnerWallet: null,
    winnerCountdown: null,
    prizePool: show.prizePool,
    prizePoolAtEnd: null,
    marketCapUsd: show.marketCapUsd,
  }
  syncShow()
  refreshPrizePoolFromMarket().catch(() => {})
  return show
}

export function endSession() {
  if (show.phase !== 'live') {
    throw new Error('Can only end session while LIVE')
  }
  show = {
    ...show,
    phase: 'calculating',
    countdown: 0,
    winnerWallet: null,
    winnerCountdown: null,
    prizePoolAtEnd: show.prizePool,
  }
  syncShow()
  return show
}

export function setWinner(wallet) {
  const trimmed = wallet?.trim()
  if (!trimmed || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
    throw new Error('Invalid Solana wallet address')
  }
  if (show.phase !== 'calculating' && show.phase !== 'winner') {
    throw new Error('End session first before setting a winner')
  }

  const prize = show.prizePoolAtEnd ?? show.prizePool
  addRoundWinner({ wallet: trimmed, prize })

  show = {
    ...show,
    phase: 'winner',
    winnerWallet: trimmed,
    prizePool: 0,
    prizePoolAtEnd: null,
    winnerCountdown: WINNER_DISPLAY_SECONDS,
  }
  syncShow()
  return show
}

export function setPrizePool(sol) {
  const value = Number(sol)
  if (Number.isNaN(value) || value < 0 || value > 100) {
    throw new Error('Prize pool must be between 0 and 100 SOL')
  }
  if (show.phase === 'winner') {
    throw new Error('Cannot adjust prize pool during winner display')
  }

  show.prizePool = Math.round(value * 1000) / 1000
  show.prizePoolManualOverride = true
  syncShow()
  return show
}

export function clearPrizePoolOverride() {
  show.prizePoolManualOverride = false
  syncShow()
  return refreshPrizePoolFromMarket()
}

export function resetShowToDefaults() {
  sessionTimerSeconds = DEFAULT_TIMER_SECONDS
  show = {
    phase: 'timer',
    countdown: DEFAULT_TIMER_SECONDS,
    winnerWallet: null,
    winnerCountdown: null,
    prizePool: 0,
    prizePoolAtEnd: null,
    marketCapUsd: null,
    prizePoolManualOverride: false,
  }
  syncShow()
}

syncShow()
