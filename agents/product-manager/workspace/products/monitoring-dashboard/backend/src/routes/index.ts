import { Express } from 'express'
import systemRoutes from './systemRoutes'
import fileRoutes from './fileRoutes'
import dashboardRoutes from './dashboardRoutes'
import { authMiddleware } from '../middleware/authMiddleware'
import { rateLimitMiddleware } from '../middleware/rateLimitMiddleware'
import { logger } from '../utils/logger'

export const setupRoutes = (app: Express): void => {
  // 应用全局中间件
  app.use(authMiddleware)
  app.use(rateLimitMiddleware)
  
  // API路由
  app.use('/api/system', systemRoutes)
  app.use('/api/files', fileRoutes)
  app.use('/api/dashboard', dashboardRoutes)
  
  // 路由注册日志
  logger.info('路由设置完成', {
    routes: ['/api/system', '/api/files', '/api/dashboard'],
  })
}