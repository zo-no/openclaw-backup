import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger'

// 简单的API密钥验证中间件
// 在实际生产环境中，应该使用更安全的认证方式（如JWT）

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // 健康检查端点不需要认证
  if (req.path === '/health') {
    return next()
  }

  // 开发环境下可以跳过认证
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_AUTH === 'true') {
    logger.debug('开发环境跳过认证')
    return next()
  }

  // 从请求头获取API密钥
  const apiKey = req.headers['x-api-key'] as string
  
  // 从环境变量获取预期的API密钥
  const expectedApiKey = process.env.API_KEY
  
  if (!expectedApiKey) {
    logger.warn('API_KEY环境变量未设置，请配置API密钥')
    return res.status(500).json({
      error: 'Server Configuration Error',
      message: 'API authentication is not properly configured',
    })
  }

  if (!apiKey) {
    logger.warn('未提供API密钥的请求', {
      method: req.method,
      path: req.path,
      ip: req.ip,
    })
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'API key is required',
    })
  }

  if (apiKey !== expectedApiKey) {
    logger.warn('无效的API密钥尝试', {
      method: req.method,
      path: req.path,
      ip: req.ip,
      providedKey: apiKey.substring(0, 8) + '...', // 只记录前8个字符
    })
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid API key',
    })
  }

  // 认证通过
  logger.debug('API请求认证通过', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  })
  
  next()
}

// 速率限制中间件（简单的内存缓存实现）
// 在实际生产环境中，应该使用Redis等分布式缓存

interface RateLimitEntry {
  count: number
  resetTime: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()
const RATE_LIMIT_WINDOW_MS = 60 * 1000 // 1分钟
const RATE_LIMIT_MAX_REQUESTS = 100 // 每分钟最多100次请求

export const rateLimitMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const clientIp = req.ip || 'unknown'
  const now = Date.now()
  
  let entry = rateLimitStore.get(clientIp)
  
  if (!entry || entry.resetTime < now) {
    // 创建新的限流记录
    entry = {
      count: 0,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    }
    rateLimitStore.set(clientIp, entry)
  }
  
  entry.count++
  
  // 设置响应头
  res.setHeader('X-RateLimit-Limit', RATE_LIMIT_MAX_REQUESTS)
  res.setHeader('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count))
  res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetTime / 1000))
  
  if (entry.count > RATE_LIMIT_MAX_REQUESTS) {
    logger.warn('速率限制触发', {
      ip: clientIp,
      path: req.path,
      count: entry.count,
    })
    
    return res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded',
      retryAfter: Math.ceil((entry.resetTime - now) / 1000),
    })
  }
  
  next()
}

// 清理过期的限流记录（每小时清理一次）
setInterval(() => {
  const now = Date.now()
  let cleaned = 0
  
  for (const [ip, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now - RATE_LIMIT_WINDOW_MS) {
      rateLimitStore.delete(ip)
      cleaned++
    }
  }
  
  if (cleaned > 0) {
    logger.debug(`清理了 ${cleaned} 个过期限流记录`)
  }
}, 60 * 60 * 1000) // 每小时清理一次