import { Row, Col, Card, Statistic, Space } from 'antd'
import { DashboardOutlined, DesktopOutlined, DatabaseOutlined, FileOutlined } from '@ant-design/icons'
import SystemMetricsChart from '../components/charts/SystemMetricsChart'
import DiskUsageChart from '../components/charts/DiskUsageChart'
import RecentAlerts from '../components/alerts/RecentAlerts'
import QuickActions from '../components/actions/QuickActions'

const DashboardPage = () => {
  // 模拟数据 - 实际应该从API获取
  const systemStats = {
    cpuUsage: 45.2,
    memoryUsage: 67.8,
    diskUsage: 78.3,
    activeProcesses: 128,
  }

  return (
    <div className="dashboard-page">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* 欢迎区域 */}
        <Card>
          <Space direction="vertical" size="small">
            <h1 style={{ margin: 0 }}>🐨🚀 监控面板</h1>
            <p style={{ color: 'rgba(255, 255, 255, 0.65)', margin: 0 }}>
              欢迎回来，船长！这里是您的系统监控中心。
            </p>
          </Space>
        </Card>

        {/* 系统概览统计 */}
        <Card title="系统概览">
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="CPU使用率"
                  value={systemStats.cpuUsage}
                  suffix="%"
                  prefix={<DashboardOutlined />}
                  valueStyle={{ color: systemStats.cpuUsage > 80 ? '#ff4d4f' : '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="内存使用率"
                  value={systemStats.memoryUsage}
                  suffix="%"
                  prefix={<DesktopOutlined />}
                  valueStyle={{ color: systemStats.memoryUsage > 80 ? '#ff4d4f' : '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="磁盘使用率"
                  value={systemStats.diskUsage}
                  suffix="%"
                  prefix={<DatabaseOutlined />}
                  valueStyle={{ color: systemStats.diskUsage > 85 ? '#ff4d4f' : '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="活跃进程"
                  value={systemStats.activeProcesses}
                  prefix={<FileOutlined />}
                  valueStyle={{ color: '#722ed1' }}
                />
              </Card>
            </Col>
          </Row>
        </Card>

        {/* 图表区域 */}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={16}>
            <Card title="系统性能趋势">
              <div style={{ height: 300 }}>
                <SystemMetricsChart />
              </div>
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card title="磁盘使用情况">
              <div style={{ height: 300 }}>
                <DiskUsageChart />
              </div>
            </Card>
          </Col>
        </Row>

        {/* 底部区域 */}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={16}>
            <Card title="最近告警">
              <RecentAlerts />
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card title="快捷操作">
              <QuickActions />
            </Card>
          </Col>
        </Row>
      </Space>
    </div>
  )
}

export default DashboardPage