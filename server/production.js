import { existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import express from 'express'
import dotenv from 'dotenv'
import { handleApiRequest, initApiServices } from './apiPlugin.js'

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(rootDir, 'dist')

dotenv.config({ path: join(rootDir, '.env') })

const PORT = Number(process.env.PORT) || 3000

if (!existsSync(distDir)) {
  console.error('dist/ not found. Run `npm run build` before starting production.')
  process.exit(1)
}

const app = express()

app.use((req, res, next) => {
  handleApiRequest(req, res, next)
})

app.use(express.static(distDir, { index: false }))

app.get(['/dev', '/dev.html'], (_req, res) => {
  res.sendFile(join(distDir, 'dev.html'))
})

app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  res.sendFile(join(distDir, 'index.html'))
})

initApiServices()

app.listen(PORT, '0.0.0.0', () => {
  console.log(`lolbeans drops running on port ${PORT}`)
})
