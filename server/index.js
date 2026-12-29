import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'

import { themesRouter, itemsRouter, agentRouter } from './routes/index.js'
import { errorHandler } from './errors.js'
import { requireUser } from './auth.js'
import { agentLimiter, writeLimiter } from './rateLimits.js'

const app = express()
const PORT = process.env.PORT || 5001

app.set('trust proxy', 1)

const ORIGINS = (process.env.ALLOWED_ORIGINS ?? '').split(',').map(o => o.trim()).filter(Boolean)

app.use(cors({ origin: ORIGINS.length ? ORIGINS : true, credentials: true }))
app.use(express.json())

const DB_RETRY_MS = 5000

const connectDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, { dbName: 'task-app' })
        console.log('Connected successfully.')
    } catch (err) {
        console.error(`Failed to connect, retrying in ${DB_RETRY_MS / 1000}s:`, err.message)
        setTimeout(connectDatabase, DB_RETRY_MS)
    }
}

connectDatabase()

const health = (_req, res) => {
    const connected = mongoose.connection.readyState === 1
    res.status(connected ? 200 : 503).json({ ok: connected, db: connected ? 'connected' : 'disconnected' })
}

app.get('/health', health)
app.get('/api/health', health)

app.use('/api/themes', requireUser, writeLimiter, themesRouter)
app.use('/api/items', requireUser, writeLimiter, itemsRouter)
app.use('/api/agent', requireUser, agentLimiter, agentRouter)

app.use(errorHandler)

app.listen(PORT, () => {
    console.log(`Task service running on port ${PORT} (${process.env.NODE_ENV ?? 'development'})`)
})
