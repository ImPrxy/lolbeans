const MCAP_PER_SOL = 10_000 // e.g. $20k mcap ≈ 2 SOL prize pool

export function prizePoolFromMarketCap(marketCapUsd) {
  if (!marketCapUsd || marketCapUsd <= 0) return 0
  return marketCapUsd / MCAP_PER_SOL
}

function pickBestPair(pairs) {
  const solana = pairs.filter((p) => p.chainId === 'solana')
  if (!solana.length) return null

  return [...solana].sort((a, b) => {
    const aPump = a.dexId === 'pumpfun' ? 1 : 0
    const bPump = b.dexId === 'pumpfun' ? 1 : 0
    if (bPump !== aPump) return bPump - aPump
    return (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
  })[0]
}

export async function fetchTokenMarketData(mint) {
  if (!mint?.trim()) return null

  const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint.trim()}`)
  if (!res.ok) return null

  const data = await res.json()
  const pair = pickBestPair(data.pairs ?? [])
  if (!pair) return null

  const marketCapUsd = pair.marketCap ?? pair.fdv ?? null
  if (!marketCapUsd) return null

  return {
    marketCapUsd,
    prizePoolSol: prizePoolFromMarketCap(marketCapUsd),
  }
}
