import si from 'systeminformation'
import { EventEmitter } from 'events'
import { logger } from '../utils/logger'

export interface SystemMetrics {
  timestamp: number
  cpu: {
    usage: number
    load: number[]
    temperature: number | null
  }
  memory: {
    total: number
    used: number
    free: number
    usage: number
  }
  disk: {
    total: number
    used: number
    free: number
    usage: number
  }[]
  network: {
    interfaces: Array<{
      name: string
      rx_bytes: number
      tx_bytes: number
      speed: number
    }>
  }
  processes: {
    total: number
    running: number
    sleeping: number
  }
  os: {
    platform: string
    release: string
    uptime: number
  }
}

export interface MonitoringConfig {
  interval: number // 数据收集间隔（毫秒）
  retentionDays: number // 数据保留天数
  enabled: boolean // 是否启用监控
}

class MonitoringService extends EventEmitter {
  private config: MonitoringConfig
  private intervalId: NodeJS.Timeout | null = null
  private metricsHistory: SystemMetrics[] = []
  private maxHistorySize: number

  constructor(config: Partial<MonitoringConfig> = {}) {
    super()
    this.config = {
      interval: parseInt(process.env.MONITORING_INTERVAL || '5000'),
      retentionDays: parseInt(process.env.DATA_RETENTION_DAYS || '30'),
      enabled: true,
      ...config,
    }
    
    // 计算最大历史记录大小（假设每5秒收集一次）
    const recordsPerDay = (24 * 60 * 60 * 1000) / this.config.interval
    this.maxHistorySize = Math.ceil(recordsPerDay * this.config.retentionDays)
    
    logger.info('监控服务初始化完成', {
      interval: this.config.interval,
      retentionDays: this.config.retentionDays,
      maxHistorySize: this.maxHistorySize,
    })
  }

  /**
   * 收集系统指标
   */
  async collectMetrics(): Promise<SystemMetrics> {
    try {
      const timestamp = Date.now()
      
      // 并行收集各项指标
      const [
        cpu,
        mem,
        fsSize,
        networkInterfaces,
        processes,
        osInfo,
      ] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.fsSize(),
        si.networkInterfaces(),
        si.processes(),
        si.osInfo(),
      ])

      // 计算磁盘使用情况
      const diskUsage = fsSize.map(fs => ({
        total: fs.size,
        used: fs.used,
        free: fs.available,
        usage: (fs.used / fs.size) * 100,
      }))

      // 计算内存使用率
      const memoryUsage = (mem.used / mem.total) * 100

      // 格式化网络接口数据
      const network = {
        interfaces: networkInterfaces.map(iface => ({
          name: iface.iface,
          rx_bytes: iface.rx_bytes,
          tx_bytes: iface.tx_bytes,
          speed: iface.speed,
        })),
      }

      const metrics: SystemMetrics = {
        timestamp,
        cpu: {
          usage: cpu.currentLoad,
          load: cpu.loadavg,
          temperature: await this.getCpuTemperature().catch(() => null),
        },
        memory: {
          total: mem.total,
          used: mem.used,
          free: mem.free,
          usage: memoryUsage,
        },
        disk: diskUsage,
        network,
        processes: {
          total: processes.all,
          running: processes.running,
          sleeping: processes.sleeping,
        },
        os: {
          platform: osInfo.platform,
          release: osInfo.release,
          uptime: osInfo.uptime,
        },
      }

      // 保存到历史记录
      this.addToHistory(metrics)

      // 触发指标收集事件
      this.emit('metrics', metrics)

      // 检查告警阈值
      this.checkAlerts(metrics)

      logger.debug('系统指标收集完成', {
        cpuUsage: metrics.cpu.usage,
        memoryUsage: metrics.memory.usage,
        timestamp: new Date(timestamp).toISOString(),
      })

      return metrics
    } catch (error) {
      logger.error('收集系统指标失败:', error)
      throw error
    }
  }

  /**
   * 获取CPU温度（如果支持）
   */
  private async getCpuTemperature(): Promise<number | null> {
    try {
      const temp = await si.cpuTemperature()
      return temp.main
    } catch {
      return null
    }
  }

  /**
   * 添加指标到历史记录
   */
  private addToHistory(metrics: SystemMetrics): void {
    this.metricsHistory.push(metrics)
    
    // 限制历史记录大小
    if (this.metricsHistory.length > this.maxHistorySize) {
      this.metricsHistory = this.metricsHistory.slice(-this.maxHistorySize)
    }
  }

  /**
   * 检查告警阈值
   */
  private checkAlerts(metrics: SystemMetrics): void {
    const alerts = []

    // CPU告警检查
    if (metrics.cpu.usage > 90) {
      alerts.push({
        type: 'cpu',
        level: 'critical',
        message: `CPU使用率过高: ${metrics.cpu.usage.toFixed(1)}%`,
        value: metrics.cpu.usage,
      })
    } else if (metrics.cpu.usage > 80) {
      alerts.push({
        type: 'cpu',
        level: 'warning',
        message: `CPU使用率较高: ${metrics.cpu.usage.toFixed(1)}%`,
        value: metrics.cpu.usage,
      })
    }

    // 内存告警检查
    if (metrics.memory.usage > 90) {
      alerts.push({
        type: 'memory',
        level: 'critical',
        message: `内存使用率过高: ${metrics.memory.usage.toFixed(1)}%`,
        value: metrics.memory.usage,
      })
    } else if (metrics.memory.usage > 80) {
      alerts.push({
        type: 'memory',
        level: 'warning',
        message: `内存使用率较高: ${metrics.memory.usage.toFixed(1)}%`,
        value: metrics.memory.usage,
      })
    }

    // 磁盘告警检查
    for (const disk of metrics.disk) {
      if (disk.usage > 95) {
        alerts.push({
          type: 'disk',
          level: 'critical',
          message: `磁盘空间不足: ${disk.usage.toFixed(1)}%`,
          value: disk.usage,
        })
      } else if (disk.usage > 85) {
        alerts.push({
          type: 'disk',
          level: 'warning',
          message: `磁盘空间紧张: ${disk.usage.toFixed(1)}%`,
          value: disk.usage,
        })
      }
    }

    // 触发告警事件
    if (alerts.length > 0) {
      this.emit('alerts', alerts)
      logger.warn('系统告警触发', { alerts })
    }
  }

  /**
   * 启动监控服务
   */
  start(): void {
    if (this.intervalId) {
      logger.warn('监控服务已经在运行')
      return
    }

    if (!this.config.enabled) {
      logger.info('监控服务已禁用')
      return
    }

    // 立即收集一次指标
    this.collectMetrics().catch(err => {
      logger.error('初始指标收集失败:', err)
    })

    // 设置定期收集
    this.intervalId = setInterval(() => {
      this.collectMetrics().catch(err => {
        logger.error('定期指标收集失败:', err)
      })
    }, this.config.interval)

    logger.info('监控服务已启动', { interval: this.config.interval })
  }

  /**
   * 停止监控服务
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
      logger.info('监控服务已停止')
    }
  }

  /**
   * 获取历史指标
   */
  getHistory(limit?: number): SystemMetrics[] {
    const history = [...this.metricsHistory]
    if (limit && limit > 0) {
      return history.slice(-limit)
    }
    return history
  }

  /**
   * 获取最新指标
   */
  getLatest(): SystemMetrics | null {
    if (this.metricsHistory.length === 0) {
      return null
    }
    return this.metricsHistory[this.metricsHistory.length - 1]
  }

  /**
   * 清空历史记录
   */
  clearHistory(): void {
    this.metricsHistory = []
    logger.info('监控历史记录已清空')
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig: Partial<MonitoringConfig>): void {
    const wasRunning = !!this.intervalId
    
    // 停止服务
    if (wasRunning) {
      this.stop()
    }
    
    // 更新配置
    this.config = { ...this.config, ...newConfig }
    
    // 重新计算最大历史记录大小
    const recordsPerDay = (24 * 60 * 60 * 1000) / this.config.interval
    this.maxHistorySize = Math.ceil(recordsPerDay * this.config.retentionDays)
    
    // 重新启动服务
    if (wasRunning && this.config.enabled) {
      this.start()
    }
    
    logger.info('监控配置已更新', this.config)
  }

  /**
   * 获取当前配置
   */
  getConfig(): MonitoringConfig {
    return { ...this.config }
  }
}

// 创建单例实例
let monitoringService: MonitoringService | null = null

export const getMonitoringService = (config?: Partial<MonitoringConfig>): MonitoringService => {
  if (!monitoringService) {
    monitoringService = new MonitoringService(config)
  }
  return monitoringService
}

export const setupMonitoring = async (): Promise<void> => {
  const service = getMonitoringService()
  service.start()
  
  // 监听指标事件
  service.on('metrics', (metrics: SystemMetrics) => {
    // 这里可以添加额外的处理逻辑，比如存储到数据库
    logger.debug('新的监控指标', {
      timestamp: new Date(metrics.timestamp).toISOString(),
      cpuUsage: metrics.cpu.usage,
      memoryUsage: metrics.memory.usage,
    })
  })
  
  // 监听告警事件
  service.on('alerts', (alerts) => {
    // 这里可以添加告警通知逻辑
    logger.warn('系统告警', { alerts })
  })
  
  return Promise.resolve()
}