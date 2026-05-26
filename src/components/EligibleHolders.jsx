export default function EligibleHolders({ data }) {
  if (!data) return null

  const { holders, holderCount, topN, mint, totalWalletsScanned } = data
  const limit = topN ?? 50

  return (
    <section className="card section-card">
      <div className="card-head">
        <div>
          <h2 className="section-title">Eligible Holders</h2>
          <p className="section-subtitle">Top {limit} wallets qualify each round</p>
        </div>
        <span className="section-badge section-badge--accent">
          {holderCount} active
        </span>
      </div>

      <p className="holders-mint" title={mint}>
        {mint}
      </p>

      {holders.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-text">
            {totalWalletsScanned
              ? `Scanned ${totalWalletsScanned} wallets — no eligible holders found`
              : 'No token accounts found for this mint.'}
          </p>
        </div>
      ) : (
        <>
          <div className="holders-table-head" aria-hidden="true">
            <span>Rank</span>
            <span>Wallet</span>
            <span>Holdings</span>
          </div>
          <div className="holders-rows">
            {holders.map((holder) => (
              <div
                key={holder.wallet}
                className={`holders-row ${holder.rank <= 3 ? `holders-row--top${holder.rank}` : ''}`}
              >
                <span className="holder-rank">#{holder.rank ?? '—'}</span>
                <span className="wallet-address" title={holder.wallet}>
                  {holder.wallet}
                </span>
                <span className="holder-pct">{holder.pct.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
