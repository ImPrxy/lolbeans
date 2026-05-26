import { PublicKey } from '@solana/web3.js'

const PUMP_PROGRAM = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P')
const TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const ATA_PROGRAM = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')

const STATIC_EXCLUDED = [
  '9ayAQc4qtx76khnSmj4LiGbhkX15bhheK2beW933Rkzn',
]

function addPumpAddresses(mint, excluded) {
  if (!mint.toLowerCase().endsWith('pump')) return

  const mintPk = new PublicKey(mint)
  const [bondingCurve] = PublicKey.findProgramAddressSync(
    [Buffer.from('bonding-curve'), mintPk.toBuffer()],
    PUMP_PROGRAM,
  )
  const [associatedBondingCurve] = PublicKey.findProgramAddressSync(
    [bondingCurve.toBuffer(), TOKEN_PROGRAM.toBuffer(), mintPk.toBuffer()],
    ATA_PROGRAM,
  )

  excluded.add(bondingCurve.toBase58())
  excluded.add(associatedBondingCurve.toBase58())
}

async function addDexPoolAddresses(mint, excluded) {
  const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint}`)
  if (!res.ok) return

  const data = await res.json()
  for (const pair of data.pairs ?? []) {
    if (pair.pairAddress) excluded.add(pair.pairAddress)
  }
}

export async function getExcludedWallets(mint, extra = []) {
  const excluded = new Set([
    ...STATIC_EXCLUDED,
    ...extra.filter(Boolean),
  ])

  try {
    addPumpAddresses(mint, excluded)
  } catch {
    /* invalid mint for PDA derivation */
  }

  try {
    await addDexPoolAddresses(mint, excluded)
  } catch {
    /* dexscreener unavailable */
  }

  return excluded
}
