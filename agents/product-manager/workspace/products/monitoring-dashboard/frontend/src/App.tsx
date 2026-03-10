import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from 'antd'
import MainLayout from './layouts/MainLayout'
import DashboardPage from './pages/Dashboard'
import SystemMonitorPage from './pages/SystemMonitor'
import FileBrowserPage from './pages/FileBrowser'
import SettingsPage from './pages/Settings'
import './App.css'

const { Content } = Layout

function App() {
  return (
    <Router>
      <Layout style={{ minHeight: '100vh' }}>
        <MainLayout>
          <Content style={{ padding: '24px', background: '#0a0a0a' }}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/system-monitor" element={<SystemMonitorPage />} />
              <Route path="/file-browser" element={<FileBrowserPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </Content>
        </MainLayout>
      </Layout>
    </Router>
  )
}

export default App