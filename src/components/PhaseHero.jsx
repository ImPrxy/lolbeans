function CountdownDisplay({ seconds }) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <div className="countdown">
      <div className="countdown-unit">
        <div className="countdown-block">
          <span className="countdown-number">{mm}</span>
        </div>
        <span className="countdown-label">Minutes</span>
      </div>
      <span className="countdown-separator">:</span>
      <div className="countdown-unit">
        <div className="countdown-block">
          <span className="countdown-number">{ss}</span>
        </div>
        <span className="countdown-label">Seconds</span>
      </div>
    </div>
  )
}

function PreliveCountdown({ seconds }) {
  return (
    <>
      <span className="hero-eyebrow">Get ready</span>
      <span className="prelive-label">Lobby starts in</span>
      <span className="prelive-number">{seconds}</span>
    </>
  )
}

function LiveBanner() {
  return (
    <>
      <span className="hero-eyebrow hero-eyebrow--live">Match in progress</span>
      <div className="live-banner">
        <span className="live-dot live-dot--lg" />
        <span className="live-simple-text">LIVE</span>
      </div>
    </>
  )
}

function CalculatingBanner() {
  return (
    <>
      <span className="hero-eyebrow">Session ended</span>
      <span className="status-card-text">Calculating winner</span>
      <span className="status-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </>
  )
}

function WinnerBanner({ wallet, solscanUrl, winnerCountdown }) {
  return (
    <>
      <span className="hero-eyebrow hero-eyebrow--winner">Round complete</span>
      <span className="winner-label">Winner</span>
      <span className="wallet-address winner-wallet">{wallet}</span>
      {winnerCountdown > 0 ? (
        <div className="sending-rewards-block">
          <span className="sending-rewards">Sending rewards</span>
          <span className="sending-countdown">{winnerCountdown}</span>
        </div>
      ) : null}
      <a className="solscan-link" href={solscanUrl} target="_blank" rel="noopener noreferrer">
        Verify on Solscan →
      </a>
    </>
  )
}

export default function PhaseHero({
  phase,
  countdown,
  winnerWallet,
  winnerCountdown,
  partyCode,
  solscanUrl,
}) {
  const showJoin = phase === 'timer' || phase === 'prelive'

  return (
    <section className={`card hero-stage hero-stage--${phase}`}>
      {phase === 'timer' && (
        <>
          <span className="hero-eyebrow">Next lobby</span>
          <CountdownDisplay seconds={countdown} />
        </>
      )}

      {phase === 'prelive' && <PreliveCountdown seconds={countdown} />}

      {phase === 'live' && <LiveBanner />}

      {phase === 'calculating' && <CalculatingBanner />}

      {phase === 'winner' && winnerWallet && (
        <WinnerBanner
          wallet={winnerWallet}
          solscanUrl={solscanUrl}
          winnerCountdown={winnerCountdown ?? 0}
        />
      )}

      {showJoin && (
        <div className="join-section">
          <div className="join-divider" aria-hidden="true" />
          <span className="join-label">Party code</span>
          <span className="party-code">{partyCode}</span>

          <div className="join-warning" role="note">
            <span className="join-warning-icon" aria-hidden="true">
              !
            </span>
            <div className="join-warning-copy">
              <p className="join-warning-title">
                Set your Solana wallet address as your username
              </p>
              <p className="join-warning-sub">
                The game only allows the first 12 letters and numbers of your wallet — enough
                to identify you for rewards.
              </p>
            </div>
          </div>

          <a
            className="play-button play-button--primary"
            href={`https://lolbeans.io/#${partyCode}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Play on lolbeans
            <span className="play-button-arrow" aria-hidden="true">
              →
            </span>
          </a>
        </div>
      )}
    </section>
  )
}
