import { useState, useEffect } from 'react'
import Logo from './components/Logo'
import SolIcon from './components/SolIcon'
import {
  useLiveConfig,
  publishConfig,
  refreshHolders,
  setTimer,
  endSession,
  publishWinner,
  clearRoundWinners,
  setPrizePool,
  resetPrizePoolToMarket,
  fullResetSite,
} from './hooks/useLiveConfig'

function formatMMSS(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export default function DevApp() {
  const { config, connected, error: connError, applyConfig } = useLiveConfig()
  const [mint, setMint] = useState('')
  const [partyCode, setPartyCode] = useState('')
  const [excludedWallets, setExcludedWallets] = useState('')
  const [timerInput, setTimerInput] = useState('06:00')
  const [winnerInput, setWinnerInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [showWinnerBox, setShowWinnerBox] = useState(false)
  const [poolSlider, setPoolSlider] = useState(0)
  const [poolDirty, setPoolDirty] = useState(false)
  const [configFormDirty, setConfigFormDirty] = useState(false)

  const livePool = Number(config?.prizePool ?? 0)
  const showPhase = config?.showPhase ?? 'timer'
  const poolLocked = showPhase === 'winner'
  const poolChanged = poolDirty && Math.abs(poolSlider - livePool) > 0.0005

  useEffect(() => {
    if (!config || configFormDirty) return
    setMint(config.mint ?? '')
    setPartyCode(config.partyCode ?? '')
    setExcludedWallets((config.excludedWallets ?? []).join('\n'))
    if (config.showPhase === 'calculating' || config.showPhase === 'winner') {
      setShowWinnerBox(true)
    }
  }, [config?.version, configFormDirty])

  useEffect(() => {
    if (!poolDirty && config?.prizePool != null) {
      setPoolSlider(Number(config.prizePool))
    }
  }, [config?.prizePool, config?.version, poolDirty])

  useEffect(() => {
    if (config?.showPhase === 'timer') {
      setShowWinnerBox(false)
    }
  }, [config?.showPhase])

  async function handlePublish(e) {
    e.preventDefault()
    const nextMint = mint.trim()
    const nextPartyCode = partyCode.trim()

    if (!nextMint) {
      setMessage({ type: 'err', text: 'Paste a token CA before publishing' })
      return
    }

    setSaving(true)
    setMessage({ type: 'ok', text: 'Publishing… fetching holders (can take up to 30s)' })
    try {
      const data = await publishConfig({
        mint: nextMint,
        partyCode: nextPartyCode,
        excludedWallets: excludedWallets.trim(),
      })
      applyConfig(data)
      setConfigFormDirty(false)
      setMint(data.mint ?? '')
      setPartyCode(data.partyCode ?? '')
      setExcludedWallets((data.excludedWallets ?? []).join('\n'))
      setPoolDirty(false)
      setPoolSlider(Number(data.prizePool ?? 0))
      setMessage({
        type: 'ok',
        text: `Published — ${data.holders?.holderCount ?? 0} eligible holders · pool ◎ ${Number(data.prizePool ?? 0).toFixed(3)}`,
      })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleSetTimer(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await setTimer(timerInput.trim())
      setShowWinnerBox(false)
      setMessage({ type: 'ok', text: 'Timer updated on live site' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleEndSession() {
    setSaving(true)
    setMessage(null)
    try {
      await endSession()
      setShowWinnerBox(true)
      setWinnerInput('')
      setMessage({ type: 'ok', text: 'Session ended — set winner below' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handlePublishWinner(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await publishWinner(winnerInput.trim())
      setMessage({ type: 'ok', text: 'Winner published to live site' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleRefreshHolders() {
    setSaving(true)
    setMessage(null)
    try {
      await refreshHolders()
      setMessage({ type: 'ok', text: 'Holders refreshed' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleClearWinners() {
    setSaving(true)
    setMessage(null)
    try {
      await clearRoundWinners()
      setMessage({ type: 'ok', text: 'Round winners board cleared' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmPrizePool(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await setPrizePool(poolSlider)
      setPoolDirty(false)
      setMessage({ type: 'ok', text: 'Prize pool updated on live site' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleFullReset() {
    const ok = window.confirm(
      'Full reset?\n\nThis clears the token CA, holders, round winners, sets the timer to 6:00, prize pool to 0, and returns the show to the default timer phase.',
    )
    if (!ok) return

    setSaving(true)
    setMessage(null)
    try {
      const data = await fullResetSite()
      applyConfig(data)
      setConfigFormDirty(false)
      setMint('')
      setPartyCode(data.partyCode ?? 'BEAN4729')
      setExcludedWallets('')
      setTimerInput('06:00')
      setWinnerInput('')
      setShowWinnerBox(false)
      setPoolDirty(false)
      setPoolSlider(0)
      setMessage({ type: 'ok', text: 'Site fully reset to defaults' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleResetPrizePool() {
    setSaving(true)
    setMessage(null)
    try {
      await resetPrizePoolToMarket()
      setPoolDirty(false)
      setMessage({ type: 'ok', text: 'Prize pool synced from market cap' })
    } catch (err) {
      setMessage({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const holderCount = config?.holders?.holderCount ?? 0
  const topN = config?.holders?.topN ?? 50
  const phaseLabel = showPhase.toUpperCase()

  return (
    <div className="app dev-app">
      <header className="dev-header">
        <div>
          <div className="dev-logo-row">
            <Logo />
            <span className="dev-title-suffix">· dev</span>
          </div>
          <p className="dev-subtitle">Control the live public site in real time</p>
        </div>
        <div className="dev-status">
          <span className={`dev-status-dot ${connected ? 'on' : ''}`} />
          {connected ? 'Live connected' : 'Reconnecting…'}
        </div>
      </header>

      <div className="card dev-form">
        <span className="dev-label">Show phase</span>
        <span className="dev-phase-badge">{phaseLabel}</span>
        {showPhase === 'timer' && (
          <span className="dev-preview-key">Countdown: {formatMMSS(config?.countdown ?? 0)}</span>
        )}
      </div>

      <form className="card dev-form" onSubmit={handleSetTimer}>
        <label className="dev-field">
          <span className="dev-label">Timer (MM:SS or minutes)</span>
          <input
            className="token-input dev-timer-input"
            value={timerInput}
            onChange={(e) => setTimerInput(e.target.value)}
            placeholder="06:00 or 8"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <button className="dev-publish-btn" type="submit" disabled={saving}>
          Apply timer to live site
        </button>
        <p className="dev-hint">Examples: 02:13 · 06:00 · 8 (= 8 minutes)</p>
      </form>

      <form className="card dev-form" onSubmit={handleConfirmPrizePool}>
        <div className="dev-field">
          <div className="dev-pool-head">
            <span className="dev-label">Prize pool (SOL)</span>
            <span className="dev-pool-live holder-pct holder-pct--sol">
              <SolIcon size={14} alt="" />
              Live: {livePool.toFixed(3)}
            </span>
          </div>
          <div className="dev-pool-value holder-pct holder-pct--sol">
            <SolIcon size={18} alt="" />
            <span className="dev-pool-slider-value">{poolSlider.toFixed(3)}</span>
          </div>
          <input
            className="dev-pool-slider"
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={poolSlider}
            disabled={saving || poolLocked}
            style={{ '--pool-pct': `${poolSlider}%` }}
            onChange={(e) => {
              setPoolSlider(Number(e.target.value))
              setPoolDirty(true)
            }}
          />
          <div className="dev-pool-range-labels">
            <span>0</span>
            <span>100 SOL</span>
          </div>
        </div>
        <div className="dev-actions">
          <button
            className="dev-publish-btn"
            type="submit"
            disabled={saving || poolLocked || !poolChanged}
          >
            Confirm prize pool
          </button>
          <button
            className="play-button"
            type="button"
            disabled={saving || poolLocked || !config?.prizePoolManualOverride}
            onClick={handleResetPrizePool}
          >
            Use market value
          </button>
        </div>
        <p className="dev-hint">
          {poolLocked
            ? 'Prize pool is locked during winner display'
            : config?.prizePoolManualOverride
              ? 'Manual override active — market auto-updates paused'
              : 'Synced from token market cap · drag to override'}
        </p>
      </form>

      <div className="card dev-form">
        <button
          className="dev-end-btn"
          type="button"
          disabled={saving || showPhase !== 'live'}
          onClick={handleEndSession}
        >
          END SESSION
        </button>
        {showPhase !== 'live' && (
          <p className="dev-hint">Available when the public site is LIVE</p>
        )}
      </div>

      {showWinnerBox && (
        <form className="card dev-form" onSubmit={handlePublishWinner}>
          <label className="dev-field">
            <span className="dev-label">Winner wallet</span>
            <input
              className="token-input"
              value={winnerInput}
              onChange={(e) => setWinnerInput(e.target.value)}
              placeholder="Paste Solana wallet address"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
          <button className="dev-publish-btn" type="submit" disabled={saving || !winnerInput.trim()}>
            Publish winner to live site
          </button>
        </form>
      )}

      <div className="card dev-form">
        <span className="dev-label">Round winners board</span>
        <button
          className="dev-clear-btn"
          type="button"
          disabled={saving || (config?.roundWinners?.length ?? 0) === 0}
          onClick={handleClearWinners}
        >
          Clear round winners
        </button>
        <p className="dev-hint">
          {(config?.roundWinners?.length ?? 0) === 0
            ? 'Board is empty'
            : `${config.roundWinners.length} winner${config.roundWinners.length === 1 ? '' : 's'} on board`}
        </p>
      </div>

      <form className="card dev-form" onSubmit={handlePublish}>
        <label className="dev-field">
          <span className="dev-label">Token CA (mint address)</span>
          <input
            className="token-input"
            value={mint}
            onChange={(e) => {
              setMint(e.target.value)
              setConfigFormDirty(true)
            }}
            placeholder="Paste pump.fun coin CA"
            spellCheck={false}
            autoComplete="off"
          />
        </label>

        <label className="dev-field">
          <span className="dev-label">lolbeans party code</span>
          <input
            className="token-input dev-party-input"
            value={partyCode}
            onChange={(e) => {
              setPartyCode(e.target.value.toUpperCase())
              setConfigFormDirty(true)
            }}
            placeholder="BEAN4729"
            spellCheck={false}
            autoComplete="off"
          />
        </label>

        <label className="dev-field">
          <span className="dev-label">Extra excluded wallets (optional)</span>
          <textarea
            className="token-input dev-textarea"
            value={excludedWallets}
            onChange={(e) => {
              setExcludedWallets(e.target.value)
              setConfigFormDirty(true)
            }}
            placeholder="One wallet per line — LP is auto-detected per token"
            spellCheck={false}
            rows={3}
          />
        </label>

        <div className="dev-actions">
          <button className="play-button" type="submit" disabled={saving}>
            {saving ? 'Publishing…' : 'Publish CA + party code'}
          </button>
          <button
            className="play-button"
            type="button"
            disabled={saving || !config?.mint}
            onClick={handleRefreshHolders}
          >
            Refresh holders
          </button>
        </div>

        <p className="dev-hint">Holders auto-refresh every 10–20 seconds on the server</p>

        {message && (
          <p className={message.type === 'ok' ? 'dev-message-ok' : 'token-error'}>
            {message.text}
          </p>
        )}
        {connError && <p className="token-error">{connError}</p>}
      </form>

      <div className="card dev-preview">
        <span className="dev-label">Live preview</span>
        <div className="dev-preview-row">
          <span className="dev-preview-key">Phase</span>
          <span className="holder-pct">{phaseLabel}</span>
        </div>
        <div className="dev-preview-row">
          <span className="dev-preview-key">Party code</span>
          <span className="party-code">{config?.partyCode || '—'}</span>
        </div>
        <div className="dev-preview-row">
          <span className="dev-preview-key">Prize pool</span>
          <span className="holder-pct holder-pct--sol">
            <SolIcon size={14} alt="" />
            {Number(config?.prizePool ?? 0).toFixed(3)}
            {config?.marketCapUsd
              ? ` · $${Math.round(config.marketCapUsd).toLocaleString()} mcap`
              : ''}
          </span>
        </div>
        <div className="dev-preview-row">
          <span className="dev-preview-key">Winner</span>
          <span className="wallet-address">{config?.winnerWallet || '—'}</span>
        </div>
        <div className="dev-preview-row">
          <span className="dev-preview-key">Eligible holders</span>
          <span className="holder-pct">
            {config?.holdersLoading
              ? 'Loading…'
              : config?.holdersError
                ? config.holdersError
                : config?.mint
                  ? `${holderCount} top ${topN}`
                  : '—'}
          </span>
        </div>
      </div>

      <div className="card dev-form dev-reset-card">
        <span className="dev-label">Full reset</span>
        <p className="dev-hint dev-reset-copy">
          Clears CA, holders, winners, match progress (6:00 timer), and prize pool (0 SOL). Party code
          returns to BEAN4729.
        </p>
        <button
          className="dev-reset-btn"
          type="button"
          disabled={saving}
          onClick={handleFullReset}
        >
          Full reset
        </button>
      </div>

      <a className="dev-site-link" href="/" target="_blank" rel="noopener noreferrer">
        Open public site →
      </a>

      <footer className="footer">
        Dev panel · timer runs server-side and syncs live
      </footer>
    </div>
  )
}
