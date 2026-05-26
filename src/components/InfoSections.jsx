export default function InfoSections() {
  return (
    <section className="info-sections">
      <article className="card info-card">
        <h2 className="info-title">How to participate</h2>
        <ul className="info-list">
          <li>
            To participate in the current phase, you must be ranked within the top 50
            holders. This requirement may be relaxed as higher market caps are reached.
          </li>
          <li>Join the active lobby shown on the page.</li>
          <li>
            <strong>Important:</strong> Set your Solana wallet address as your username when
            joining. The game supports the first 12 characters only, which is enough for
            wallet identification.
          </li>
          <li>Play and compete for the win.</li>
          <li>
            <strong>Note:</strong> If a winning player is found to be ineligible for rewards,
            the prize will be awarded to the next highest eligible finisher instead.
          </li>
        </ul>
      </article>

      <article className="card info-card">
        <h2 className="info-title">How it works</h2>
        <ol className="info-list info-list--steps">
          <li>
            lolbeanscasino automatically creates a game lobby and starts a countdown timer.
          </li>
          <li>
            Once the timer reaches zero, the match begins after a short countdown.
          </li>
          <li>
            The app tracks the session live in real time and waits for the game to finish.
          </li>
          <li>
            When the session ends, the winner is determined automatically, and all developer
            fees are sent directly to the winner&apos;s Solana wallet.
          </li>
        </ol>
      </article>
    </section>
  )
}
