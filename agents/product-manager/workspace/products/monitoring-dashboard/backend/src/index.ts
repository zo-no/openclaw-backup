import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { setupRoutes } from './routes'
import { setupMonitoring } from './services/monitoringService'
import { logger } from './utils/logger'

// 加载环境变量
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001
const HOST = process.env.HOST || 'localhost'

// 中间件配置
app.use(helmet())
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}))
app.use(compression())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 请求日志中间件
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    const duration = Date.now() - start
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`)
  })
  next()
})

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'monitoring-dashboard-backend',
    version: '0.1.0',
  })
})

// 设置路由
setupRoutes(app)

// 错误处理中间件
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err)
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
  })
})

// 404处理
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  })
})

// 创建HTTP服务器
const server = createServer(app)

// 启动服务器
server.listen(PORT, () => {
  logger.info(`🚀 监控面板后端服务已启动`)
  logger.info(`📡 地址: http://${HOST}:${PORT}`)
  logger.info(`🌍 环境: ${process.env.NODE_ENV || 'development'}`)
  
  // 启动监控服务
  setupMonitoring()
    .then(() => logger.info('📊 监控服务已启动'))
    .catch((err) => logger.error('监控服务启动失败:', err))
})

// 优雅关闭
const shutdown = () => {
  logger.info('正在关闭服务...')
  server.close(() => {
    logger.info('服务已关闭')
    process.exit(0)
  })
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

// 未捕获异常处理
process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝:', reason)
})

export { app }