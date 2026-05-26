# Deploying lolbeans drops

The full app (live API, timer, holders, dev panel) needs a **Node server**. Use **Railway** for production on `lolbeanscasino.lol`.

Vercel can host the static frontend only — the `/api` routes will not work there without a separate backend.

---

## 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/lolbeans-drops.git
git branch -M main
git push -u origin main
```

---

## 2. Deploy on Railway (recommended — full app)

1. Go to [railway.app](https://railway.app) and sign in with GitHub.
2. **New Project → Deploy from GitHub repo** → select `lolbeans-drops`.
3. Railway detects Node and runs:
   - **Build:** `npm run build`
   - **Start:** `npm run start`
4. Open the service → **Variables** → add:
   - `HELIUS_API_KEY` = your Helius API key
   - `PORT` is set automatically by Railway (do not override unless needed)
5. **Settings → Networking → Generate Domain** to get a `*.up.railway.app` URL.
6. Test: open the Railway URL — public site at `/`, dev panel at `/dev.html`.

### Custom domain (`lolbeanscasino.lol`)

1. In Railway: **Settings → Networking → Custom Domain** → add `lolbeanscasino.lol` (and `www.lolbeanscasino.lol` if you want).
2. Railway shows DNS records (usually a CNAME).
3. At your domain registrar (or Vercel DNS if you manage DNS there):
   - Remove the domain from the Vercel project (or it will conflict).
   - Add the CNAME Railway provides → point `@` or `www` to Railway.
4. Wait for DNS (often 5–30 minutes). Railway provisions HTTPS automatically.

### Optional: persist live config across redeploys

Config is stored in `data/live-config.json`. Railway’s disk is ephemeral by default. To keep settings between deploys:

1. Railway → your service → **Volumes** → add a volume mounted at `/app/data`.
2. Redeploy.

---

## 3. Vercel (static fallback only)

Use this for a read-only preview, or if Railway runs the API and you proxy later.

1. [vercel.com](https://vercel.com) → **Import** the GitHub repo.
2. Framework: **Vite** (defaults are fine).
3. Add env var `HELIUS_API_KEY` (unused for static pages unless you add serverless API later).
4. Deploy.

`vercel.json` is included for `/dev` routing and asset caching. **Live features require Railway.**

---

## 4. Local production test

```bash
npm run build
HELIUS_API_KEY=your_key npm run start
```

Open http://localhost:3000 and http://localhost:3000/dev.html

---

## URLs after deploy

| Path | Purpose |
|------|---------|
| `/` | Public live site |
| `/dev.html` | Dev control panel |
| `/api/health` | Health check |
