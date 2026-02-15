/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import documentRoutes from './routes/documents.js'
import consultationRoutes from './routes/consultations.js'
import settingsRoutes from './routes/settings.js'
import messagesRoutes from './routes/messages.js'
import promptRoutes from './routes/prompts.js'
import adminChatRoutes from './routes/admin_chat.js'
import userRoutes from './routes/users.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

// Add CORS before other middleware
app.use(cors({
  origin: 'http://localhost:5173', // Allow frontend
  credentials: true, // Allow cookies/auth headers
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/consultations', consultationRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/messages', messagesRoutes)
app.use('/api/prompts', promptRoutes)
app.use('/api/admin/chat', adminChatRoutes)
app.use('/api/users', userRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

// Handle API 404
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

// Serve static files
const distPath = path.join(__dirname, '../dist')
app.use(express.static(distPath))

// SPA fallback
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(distPath, 'index.html'))
})

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})



export default app
