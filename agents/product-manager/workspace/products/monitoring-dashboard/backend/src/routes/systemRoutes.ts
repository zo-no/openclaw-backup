import { Router } from 'express'
import { getMonitoringService } from '../services/monitoringService'
import { logger } from '../utils/logger'

const router = Router()

/**
 * @route GET /api/system/metrics
 * @desc 获取当前系统指标
 * @access Private
 */
router.get('/metrics', async (req, res) => {
  try {
    const monitoringService = getMonitoringService()
    const metrics = monitoringService.getLatest()
    
    if (!metrics) {
      return res.status(404).json({
        error: 'No metrics available',
        message: 'System metrics have not been collected yet',
      })
    }
    
    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('获取系统指标失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve system metrics',
    })
  }
})

/**
 * @route GET /api/system/metrics/history
 * @desc 获取系统指标历史记录
 * @access Private
 */
router.get('/metrics/history', async (req, res) => {
  try {
    const { limit, from, to } = req.query
    const monitoringService = getMonitoringService()
    let history = monitoringService.getHistory()
    
    // 应用时间过滤
    if (from) {
      const fromTime = parseInt(from as string)
      history = history.filter(metric => metric.timestamp >= fromTime)
    }
    
    if (to) {
      const toTime = parseInt(to as string)
      history = history.filter(metric => metric.timestamp <= toTime)
    }
    
    // 应用数量限制
    if (limit) {
      const limitNum = parseInt(limit as string)
      history = history.slice(-limitNum)
    }
    
    res.json({
      success: true,
      data: history,
      count: history.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('获取历史指标失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve historical metrics',
    })
  }
})

/**
 * @route GET /api/system/info
 * @desc 获取系统基本信息
 * @access Private
 */
router.get('/info', async (req, res) => {
  try {
    const si = await import('systeminformation')
    
    const [cpuInfo, memInfo, osInfo, networkInfo] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.osInfo(),
      si.networkInterfaces(),
    ])
    
    const systemInfo = {
      cpu: {
        manufacturer: cpuInfo.manufacturer,
        brand: cpuInfo.brand,
        cores: cpuInfo.cores,
        physicalCores: cpuInfo.physicalCores,
        speed: cpuInfo.speed,
      },
      memory: {
        total: memInfo.total,
        free: memInfo.free,
        used: memInfo.used,
      },
      os: {
        platform: osInfo.platform,
        distro: osInfo.distro,
        release: osInfo.release,
        arch: osInfo.arch,
        kernel: osInfo.kernel,
      },
      network: {
        interfaces: networkInfo.map(iface => ({
          name: iface.iface,
          ip4: iface.ip4,
          ip6: iface.ip6,
          mac: iface.mac,
          speed: iface.speed,
        })),
      },
      uptime: osInfo.uptime,
    }
    
    res.json({
      success: true,
      data: systemInfo,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('获取系统信息失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve system information',
    })
  }
})

/**
 * @route GET /api/system/processes
 * @desc 获取进程列表
 * @access Private
 */
router.get('/processes', async (req, res) => {
  try {
    const { limit = '50', sort = 'cpu', order = 'desc' } = req.query
    const si = await import('systeminformation')
    
    const processes = await si.processes()
    
    // 排序进程
    let sortedProcesses = processes.list
    
    if (sort === 'cpu') {
      sortedProcesses.sort((a, b) => {
        return order === 'desc' ? b.cpu - a.cpu : a.cpu - b.cpu
      })
    } else if (sort === 'memory') {
      sortedProcesses.sort((a, b) => {
        return order === 'desc' ? b.mem - a.mem : a.mem - b.mem
      })
    }
    
    // 限制数量
    const limitNum = parseInt(limit as string)
    sortedProcesses = sortedProcesses.slice(0, limitNum)
    
    res.json({
      success: true,
      data: {
        total: processes.all,
        running: processes.running,
        sleeping: processes.sleeping,
        processes: sortedProcesses,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('获取进程列表失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve process list',
    })
  }
})

/**
 * @route POST /api/system/collect
 * @desc 手动触发指标收集
 * @access Private
 */
router.post('/collect', async (req, res) => {
  try {
    const monitoringService = getMonitoringService()
    const metrics = await monitoringService.collectMetrics()
    
    res.json({
      success: true,
      message: 'Metrics collected successfully',
      data: metrics,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('手动收集指标失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to collect metrics',
    })
  }
})

/**
 * @route GET /api/system/status
 * @desc 获取监控服务状态
 * @access Private
 */
router.get('/status', async (req, res) => {
  try {
    const monitoringService = getMonitoringService()
    const config = monitoringService.getConfig()
    const latest = monitoringService.getLatest()
    const history = monitoringService.getHistory(10) // 获取最近10条记录
    
    res.json({
      success: true,
      data: {
        config,
        latestMetrics: latest,
        recentHistory: history,
        serviceStatus: 'running',
        uptime: process.uptime(),
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('获取监控状态失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve monitoring status',
    })
  }
})

/**
 * @route POST /api/system/config
 * @desc 更新监控配置
 * @access Private
 */
router.post('/config', async (req, res) => {
  try {
    const { interval, retentionDays, enabled } = req.body
    const monitoringService = getMonitoringService()
    
    const newConfig: any = {}
    
    if (interval !== undefined) {
      newConfig.interval = parseInt(interval)
    }
    
    if (retentionDays !== undefined) {
      newConfig.retentionDays = parseInt(retentionDays)
    }
    
    if (enabled !== undefined) {
      newConfig.enabled = Boolean(enabled)
    }
    
    monitoringService.updateConfig(newConfig)
    
    res.json({
      success: true,
      message: 'Monitoring configuration updated',
      data: monitoringService.getConfig(),
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    logger.error('更新监控配置失败:', error)
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update monitoring configuration',
    })
  }
})

export default router