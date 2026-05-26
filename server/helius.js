import { getExcludedWallets } from './exclusions.js'

const ELIGIBLE_TOP_N = 50
const PAGE_LIMIT = 1000
const MAX_PAGES = 500

export async function fetchTokenHolders(mint, apiKey, extraExcluded = []) {
  const rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${apiKey}`
  const excluded = await getExcludedWallets(mint, extraExcluded)

  const supply = await heliusRpc(rpcUrl, 'getTokenSupply', [mint, { commitment: 'confirmed' }])
  const totalSupply = BigInt(supply.value.amount)
  const decimals = supply.value.decimals

  if (totalSupply === 0n) {
    return {
      mint,
      decimals,
      totalSupply: '0',
      holders: [],
      topN: ELIGIBLE_TOP_N,
      holderCount: 0,
    }
  }

  const holderMap = await fetchHolderBalances(rpcUrl, mint, excluded)

  const holders = [...holderMap.entries()]
    .filter(([wallet]) => !excluded.has(wallet))
    .map(([wallet, balance]) => ({
      wallet,
      balance: balance.toString(),
      uiBalance: formatUiAmount(balance, decimals),
      pct: Number((balance * 10000n) / totalSupply) / 100,
    }))
    .sort((a, b) => (BigInt(b.balance) > BigInt(a.balance) ? 1 : -1))
    .slice(0, ELIGIBLE_TOP_N)
    .map((holder, index) => ({ ...holder, rank: index + 1 }))

  return {
    mint,
    decimals,
    totalSupply: totalSupply.toString(),
    topN: ELIGIBLE_TOP_N,
    holderCount: holders.length,
    totalWalletsScanned: holderMap.size,
    excludedCount: excluded.size,
    holders,
  }
}

async function fetchHolderBalances(rpcUrl, mint, excluded) {
  const holderMap = new Map()
  let page = 1

  while (page <= MAX_PAGES) {
    const result = await heliusRpc(rpcUrl, 'getTokenAccounts', {
      mint,
      page,
      limit: PAGE_LIMIT,
    })

    const accounts = result?.token_accounts ?? []
    if (accounts.length === 0) break

    for (const account of accounts) {
      const amount = BigInt(account.amount ?? 0)
      if (amount === 0n) continue

      const owner = account.owner
      if (!owner || excluded.has(owner)) continue

      holderMap.set(owner, (holderMap.get(owner) ?? 0n) + amount)
    }

    if (accounts.length < PAGE_LIMIT) break
    page++
  }

  return holderMap
}

function formatUiAmount(raw, decimals) {
  const str = raw.toString().padStart(decimals + 1, '0')
  const whole = str.slice(0, -decimals) || '0'
  const frac = str.slice(-decimals).replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : whole
}

async function heliusRpc(rpcUrl, method, params) {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: '1', method, params }),
  })

  if (!res.ok) {
    throw new Error(`Helius HTTP ${res.status}`)
  }

  const data = await res.json()
  if (data.error) {
    throw new Error(data.error.message || 'Helius RPC error')
  }

  return data.result
}
