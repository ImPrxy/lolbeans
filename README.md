# lolbeans drops

Prize distribution platform — every 5 minutes a lolbeans.io party runs and the top 5 winners get SOL distributed from a pumpfun dev wallet.

## Setup

1. Copy the env template and add your Helius key:

```bash
cp .env.example .env
```

Edit `.env`:

```
HELIUS_API_KEY=your_key_from_https://dashboard.helius.dev
```

2. Install and run:

```bash
npm install
npm run dev
```

## URLs

| Page | URL |
|------|-----|
| **Public site** (stream overlay) | [http://localhost:3006](http://localhost:3006) |
| **Dev panel** (control live) | [http://localhost:3006/dev.html](http://localhost:3006/dev.html) |

## Dev panel

Open `/dev.html` in a second tab. From there you can:

- Paste a **token CA** → public site loads eligible holders (≥ 0.1%) live
- Set the **lolbeans party code** → updates on the public site instantly
- Click **Publish to live site** to push changes

The public site listens over SSE and updates without a refresh. Config is saved to `data/live-config.json` so it survives server restarts.

## Game tracking (live start/end)

lolbeans.io has **no public API**, so the server runs a **party WebSocket observer** that joins your room as `DropsBot` and watches the same signals the game client uses:

| Signal | Phase |
|--------|-------|
| In party lobby, host hasn't started | **WAITING** |
| Host clicks Play / players marked "playing" | **LIVE** |
| Game ends, players return to lobby | **RESULTS** (14s) → **WAITING** |

This uses `wss://s.lolbeans.io/party` (reverse-engineered from the game client). When connected, the public site **replaces the demo countdown** with real lobby status. If the watcher can't connect, it falls back to the demo timer.

**You must use a real lolbeans party code** (typically 5–6 characters from Create Party in-game). Publish the code from the dev panel — the watcher reconnects automatically.

**Note:** The watcher detects start/end timing only. It does **not** read winner wallets or placements — that would require connecting to the binary game server. For payouts, you'll still map winners manually or build that as a next step.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with built-in API (port 3006) |
| `npm run dev:api` | Standalone API only (port 3007) |
| `npm run build` | Production build |

## How holders work

1. `getTokenSupply` — total minted supply
2. `getTokenAccounts` (Helius DAS) — paginated token accounts for the mint, summed by owner wallet
3. Wallets with ≥ 0.1% of supply are returned (liquidity pool excluded)

Large pump.fun tokens can take a few seconds to scan every holder page.
