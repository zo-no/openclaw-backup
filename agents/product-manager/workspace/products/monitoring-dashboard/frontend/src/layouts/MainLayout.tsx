import { useState } from 'react'
import { Layout, Menu, Button, theme } from 'antd'
import {
  DashboardOutlined,
  DesktopOutlined,
  FolderOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons'
import { useNavigate, useLocation } from 'react-router-dom'

const { Header, Sider, Footer } = Layout

interface MainLayoutProps {
  children: React.ReactNode
}

const MainLayout = ({ children }: MainLayoutProps) => {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const {
    token: { colorBgContainer },
  } = theme.useToken()

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
    },
    {
      key: '/system-monitor',
      icon: <DesktopOutlined />,
      label: '系统监控',
    },
    {
      key: '/file-browser',
      icon: <FolderOutlined />,
      label: '文件浏览',
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: '设置',
    },
  ]

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{
          background: colorBgContainer,
          borderRight: '1px solid #333',
        }}
      >
        <div style={{ padding: '16px', textAlign: 'center' }}>
          {collapsed ? (
            <div style={{ fontSize: '20px', fontWeight: 'bold' }}>🐨</div>
          ) : (
            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>观微监控</div>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: 0,
            background: colorBgContainer,
            borderBottom: '1px solid #333',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingRight: '24px',
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{
              fontSize: '16px',
              width: 64,
              height: 64,
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.65)' }}>
              产品工程师模式 🐨🚀
            </span>
          </div>
        </Header>
        {children}
        <Footer style={{ textAlign: 'center', background: colorBgContainer, borderTop: '1px solid #333' }}>
          观微监控面板 ©2026 由 🐨🚀 产品工程师开发
        </Footer>
      </Layout>
    </Layout>
  )
}

export default MainLayout