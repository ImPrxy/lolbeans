import WebSocket from 'ws'
import { randomBytes } from 'crypto'

const PARTY_WS = 'wss://s.lolbeans.io/party'
const PING_MS = 30000
const RECONNECT_MS = 4000
const RESULTS_MS = 14000
const BOT_NAME = 'DropsBot'

export class PartyWatcher {
  constructor(onUpdate) {
    this.onUpdate = onUpdate
    this.ws = null
    this.partyCode = ''
    this.sessionId = randomBytes(12).toString('hex')
    this.pingTimer = null
    this.reconnectTimer = null
    this.resultsTimer = null
    this.phase = 'idle'
    this.intentionalClose = false
  }

  start(partyCode) {
    this.partyCode = partyCode?.trim().toUpperCase() ?? ''
    this.cleanup()

    if (!this.partyCode) {
      this.phase = 'idle'
      this.emit({
        gamePhase: 'idle',
        gameConnected: false,
        gameStatus: 'Set a party code in dev panel',
      })
      return
    }

    this.connect()
  }

  connect() {
    this.intentionalClose = false
    this.ws = new WebSocket(PARTY_WS)

    this.ws.on('open', () => {
      this.ws.send(`j ${BOT_NAME} ${this.sessionId} ${this.partyCode}`)
      this.pingTimer = setInterval(() => {
        if (this.ws?.readyState === WebSocket.OPEN) this.ws.send('p')
      }, PING_MS)
    })

    this.ws.on('message', (raw) => {
      this.handleMessage(raw.toString())
    })

    this.ws.on('close', () => {
      clearInterval(this.pingTimer)
      this.pingTimer = null
      this.emit({
        gameConnected: false,
        gameStatus: this.intentionalClose ? 'Stopped' : 'Reconnecting to party…',
      })
      if (!this.intentionalClose && this.partyCode) {
        this.reconnectTimer = setTimeout(() => this.connect(), RECONNECT_MS)
      }
    })

    this.ws.on('error', (err) => {
      console.error('party watcher:', err.message)
    })
  }

  handleMessage(msg) {
    const type = msg[0]

    switch (type) {
      case 'k':
        this.emit({ gameConnected: true, gameStatus: 'In party lobby' })
        this.setPhase('waiting')
        break
      case 'l':
        this.handleMemberList(msg)
        break
      case 'g':
        this.handleGameState(msg)
        break
      case 's':
        this.handleStart(msg)
        break
      case 'e':
        this.emit({ gameStatus: msg.slice(2).trim() || 'Party error' })
        break
      default:
        break
    }
  }

  handleStart(msg) {
    const payload = msg.slice(2).trim()
    if (payload.startsWith('ERROR')) {
      this.emit({ gameStatus: payload })
      return
    }
    clearTimeout(this.resultsTimer)
    this.setPhase('live', 'Round in progress')
  }

  handleGameState(msg) {
    const parts = msg.slice(2).trim().split(/\s+/)
    const state = Number(parts[2])
    const round = parts[3]

    if (Number.isNaN(state)) return

    if (state === 0) {
      if (this.phase === 'live') {
        this.beginResults('Game finished')
      } else {
        this.setPhase('waiting', 'Waiting for host to start')
      }
      return
    }

    clearTimeout(this.resultsTimer)
    const label = round ? `Round ${round} in progress` : 'Round in progress'
    this.setPhase('live', label)
  }

  handleMemberList(msg) {
    const lines = msg.split('\n').slice(1).filter(Boolean)
    const playing = lines.filter((line) => line[0] === 'P').length
    const members = lines.length

    this.emit({ partyMembers: members, partyPlaying: playing })

    if (playing > 0 && this.phase !== 'live') {
      clearTimeout(this.resultsTimer)
      this.setPhase('live', `${playing} player${playing === 1 ? '' : 's'} in game`)
      return
    }

    if (playing === 0 && this.phase === 'live') {
      this.beginResults('Game finished')
    }
  }

  beginResults(status) {
    this.setPhase('results', status)
    clearTimeout(this.resultsTimer)
    this.resultsTimer = setTimeout(() => {
      if (this.phase === 'results') {
        this.setPhase('waiting', 'Waiting for host to start')
      }
    }, RESULTS_MS)
  }

  setPhase(phase, status = '') {
    const changed = this.phase !== phase
    this.phase = phase
    this.emit({
      gamePhase: phase,
      gameConnected: true,
      gameStatus: status,
      gameRoundEnded: changed && phase === 'results',
    })
  }

  emit(partial) {
    this.onUpdate({
      gamePhase: this.phase,
      gameConnected: partial.gameConnected ?? this.phase !== 'idle',
      gameStatus: partial.gameStatus ?? '',
      partyMembers: partial.partyMembers ?? 0,
      partyPlaying: partial.partyPlaying ?? 0,
      gameRoundEnded: partial.gameRoundEnded ?? false,
    })
  }

  cleanup() {
    this.intentionalClose = true
    clearTimeout(this.reconnectTimer)
    clearTimeout(this.resultsTimer)
    clearInterval(this.pingTimer)
    this.reconnectTimer = null
    this.resultsTimer = null
    this.pingTimer = null
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}

let watcher = null

export function initPartyWatcher(onUpdate) {
  if (!watcher) watcher = new PartyWatcher(onUpdate)
  return watcher
}

export function restartPartyWatcher(partyCode) {
  if (!watcher) return
  watcher.start(partyCode)
}
