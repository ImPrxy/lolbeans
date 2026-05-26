import { useState, useEffect, useRef } from 'react'
import EligibleHolders from './components/EligibleHolders'
import InfoSections from './components/InfoSections'
import Logo from './components/Logo'
import PhaseHero from './components/PhaseHero'
import SolIcon from './components/SolIcon'
import { useLiveConfig } from './hooks/useLiveConfig'

const DEFAULT_PARTY_CODE = 'BEAN4729'
const SOLSCAN_URL = 'https://solscan.io/'
const X_PROFILE_URL = 'https://x.com/lolbeanscasino'

function formatSol(value) {
  return Number(value).toFixed(3)
}

function RoundWinners({ winners, animateRound }) {
  return (
    <section className="card section-card">
      <div className="card-head">
        <div>
          <h2 className="section-title">Round Winners</h2>
          <p className="section-subtitle">Past round payouts</p>
        </div>
        <span className="section-badge">Winner takes all</span>
      </div>
      {winners.length === 0 ? (
        <div className="empty-state">
          <SolIcon className="empty-state-icon" size={28} alt="" />
          <p className="empty-state-text">No winners yet — first round is live</p>
        </div>
      ) : (
        <div className="leaderboard-rows">
          {winners.map((entry) => (
            <div
              key={`${entry.round}-${entry.wallet}`}
              className={`leaderboard-row winner-row ${animateRound === entry.round ? 'animate-in visible' : ''}`}
            >
              <span className="place-badge gold">#{entry.round}</span>
              <span className="wallet-address">{entry.wallet}</span>
              <span className="sol-amount">
                <SolIcon size={14} alt="" />
                {formatSol(entry.prize)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function App() {
  const { config } = useLiveConfig()
  const partyCode = config?.partyCode || DEFAULT_PARTY_CODE
  const holderData = config?.holders ?? null
  const phase = config?.showPhase ?? 'timer'
  const countdown = config?.countdown ?? 360
  const winnerWallet = config?.winnerWallet
  const round = config?.currentRound ?? 1
  const prizePool = config?.prizePool ?? 0
  const winnerCountdown = config?.winnerCountdown
  const roundWinners = config?.roundWinners ?? []
  const mint = config?.mint?.trim() ?? ''
  const chartUrl = mint ? `https://pump.fun/coin/${mint}` : null

  const [animateRound, setAnimateRound] = useState(null)
  const prevPhaseRef = useRef(null)

  const showLiveDot = phase === 'live'
  const displayPool =
    phase === 'winner' ? formatSol(0) : formatSol(prizePool)

  useEffect(() => {
    const prev = prevPhaseRef.current
    prevPhaseRef.current = phase

    if (phase === 'winner' && prev === 'calculating' && roundWinners.length > 0) {
      setAnimateRound(roundWinners[0].round)
    }
  }, [phase, roundWinners])

  return (
    <div className="app">
      <div className="ambient-glow" aria-hidden="true" />

      <header className="site-header">
        <Logo />
        <div className="header-right">
          <div className="header-stats">
            <div className="stat-pill">
              <span className="stat-label">Round</span>
              <span className="stat-value">#{round}</span>
            </div>
            {showLiveDot && (
              <div className="stat-pill stat-pill--live">
                <span className="live-dot" />
                <span className="stat-value">Live</span>
              </div>
            )}
            <div className={`stat-pill stat-pill--prize ${phase === 'winner' ? 'stat-pill--empty' : ''}`}>
              <span className="stat-label">Prize pool</span>
              <span className="stat-value stat-value--sol">
                <SolIcon size={15} alt="" />
                {displayPool}
              </span>
            </div>
          </div>
          <div className="header-actions">
            <a
              href={X_PROFILE_URL}
              className="header-x-link"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="lolbeans casino on X"
            >
              <img src="/x-icon.png" alt="" className="header-x-icon" />
            </a>
            {chartUrl ? (
              <a
                href={chartUrl}
                className="header-chart-btn"
                target="_blank"
                rel="noopener noreferrer"
              >
                View chart
              </a>
            ) : (
              <span
                className="header-chart-btn header-chart-btn--disabled"
                title="Set token CA in the dev panel"
              >
                View chart
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="page-body">
        <aside className="info-sidebar">
          <InfoSections />
        </aside>

        <div className="main-column">
          <PhaseHero
            phase={phase}
            countdown={countdown}
            winnerWallet={winnerWallet}
            winnerCountdown={winnerCountdown}
            partyCode={partyCode}
            solscanUrl={SOLSCAN_URL}
          />

          <RoundWinners winners={roundWinners} animateRound={animateRound} />

          {config?.holdersLoading && (
            <div className="card section-card loading-card">
              <span className="loading-spinner" aria-hidden="true" />
              <span>Loading eligible holders…</span>
            </div>
          )}

          {config?.holdersError && (
            <div className="card section-card error-card">{config.holdersError}</div>
          )}

          {!config?.holdersLoading && holderData && (
            <EligibleHolders data={holderData} />
          )}
        </div>
      </div>

      <footer className="site-footer">
        <p>Prizes distributed automatically</p>
        <p className="site-footer-sub">Powered by pump.fun developer fees</p>
      </footer>
    </div>
  )
}
