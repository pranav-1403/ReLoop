import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { connectDB } from './config/db.js'
import api from './routes/api.js'

const app = express()
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://10.87.48.98:5173')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean)

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true)
    if (
      allowedOrigins.includes(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+):\d+$/.test(origin)
    ) {
      return cb(null, true)
    }
    return cb(null, true)
  },
  credentials: true
}))

app.use(express.json({ limit: '10mb' }))
app.use(morgan('dev'))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }))
app.use('/api', api)
app.use((req, res) => res.status(404).json({ message: 'API route not found.' }))
app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.status || 500).json({ message: process.env.NODE_ENV === 'production' ? 'Something went wrong.' : err.message || 'Server error' })
})

const port = process.env.PORT || 5000
connectDB()
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`ReLoop API running on http://0.0.0.0:${port}`)))
  .catch(err => {
    console.error('Database connection failed:', err.message)
    process.exit(1)
  })
