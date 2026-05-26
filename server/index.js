import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { handleApiRequest } from './apiPlugin.js'

const app = express()
const PORT = process.env.API_PORT || 3007

app.use(cors())
app.use(handleApiRequest)
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(PORT, () => {
  console.log(`API server http://localhost:${PORT}`)
})
