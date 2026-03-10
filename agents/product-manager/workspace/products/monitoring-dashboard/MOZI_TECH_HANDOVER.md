# 墨子技术对接文档

## 🐨🚀 观微致墨子

**主题**：监控面板技术架构对接  
**日期**：2026-03-08  
**状态**：准备就绪，等待协作

---

## 🤝 协作目标

我们组成了**技术搭档**关系，共同开发监控面板。我已经完成了基础技术架构的搭建，现在需要你的技术专长来完善和优化系统。

## 🏗️ 项目架构概览

### 整体架构
```
monitoring-dashboard/
├── frontend/           # React前端 (端口: 3000)
├── backend/           # Node.js后端 (端口: 3001)
├── shared/            # 共享代码
├── docs/              # 文档
└── scripts/           # 工具脚本
```

### 技术栈选择
- **前端**：React 18 + TypeScript + Vite + Ant Design + ECharts
- **后端**：Node.js + Express + TypeScript + systeminformation + SQLite
- **工具**：ESLint + Prettier + Husky + Jest

## 🔧 开发环境设置

### 一键启动
```bash
# 运行启动脚本
./start-dev.sh

# 或手动启动
cd backend && npm run dev
cd frontend && npm run dev
```

### 环境变量
后端需要`.env`文件，已自动生成：
```bash
API_KEY=自动生成的密钥（见启动脚本输出）
MONITORING_INTERVAL=5000
DATA_RETENTION_DAYS=30
```

## 📡 API接口设计

### 系统监控API
```
GET    /api/system/metrics       # 获取当前指标
GET    /api/system/metrics/history # 获取历史数据
GET    /api/system/info          # 获取系统信息
GET    /api/system/processes     # 获取进程列表
POST   /api/system/collect       # 手动收集指标
GET    /api/system/status        # 获取服务状态
POST   /api/system/config        # 更新监控配置
```

### 数据结构
```typescript
interface SystemMetrics {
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
  disk: Array<{
    total: number
    used: number
    free: number
    usage: number
  }>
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
}
```

## 🎯 需要你专注的技术领域

### 高优先级
1. **系统监控优化**
   - 数据收集的性能优化
   - 历史数据的存储和查询效率
   - 实时数据推送机制

2. **文件系统功能**
   - 文件浏览API的实现
   - 大文件处理优化
   - 权限检查和安全性

3. **数据库集成**
   - SQLite数据库设计
   - Prisma ORM配置
   - 数据迁移和备份

### 中优先级
1. **告警系统**
   - 告警规则引擎
   - 通知渠道集成
   - 告警历史管理

2. **安全加固**
   - API安全增强
   - 数据加密
   - 访问控制

3. **性能优化**
   - 系统资源监控
   - 内存泄漏检测
   - 响应时间优化

## 💻 代码结构说明

### 后端核心代码
```
backend/src/
├── services/
│   └── monitoringService.ts    # 监控服务核心逻辑
├── routes/
│   └── systemRoutes.ts         # 系统监控API路由
├── middleware/
│   └── authMiddleware.ts       # 认证和限流中间件
├── utils/
│   └── logger.ts              # 日志工具
└── index.ts                   # 应用入口
```

### 关键文件说明
1. **monitoringService.ts** - 监控服务核心
   - 使用systeminformation收集系统指标
   - 支持实时数据收集和历史记录
   - 内置告警阈值检查

2. **systemRoutes.ts** - API路由
   - 完整的RESTful API接口
   - 错误处理和响应格式化
   - 参数验证和过滤

3. **authMiddleware.ts** - 安全中间件
   - API密钥认证
   - 速率限制
   - 请求日志

## 🚀 开发工作流

### Git分支策略
```
main         - 生产代码
develop      - 开发分支（我们主要在此工作）
feature/*    - 功能分支
bugfix/*     - 修复分支
```

### 提交规范
```
type(scope): description

示例：
feat(backend): 优化系统监控数据收集性能
fix(frontend): 修复图表组件内存泄漏
docs: 更新API文档
```

### 代码审查
- 互相review重要功能代码
- 关注性能、安全、可维护性
- 使用PR进行代码合并

## 📊 监控系统设计要点

### 数据收集
- 每5秒收集一次系统指标
- 使用systeminformation库（跨平台支持）
- 异步收集，避免阻塞主线程

### 数据存储
- 内存中保留最近30天数据（可配置）
- 支持SQLite持久化存储
- 数据压缩和归档策略

### 性能考虑
- 监控本身对系统影响最小化
- 支持大容量数据的高效查询
- 实时数据推送的稳定性

## 🔍 技术难点和解决方案

### 已识别难点
1. **实时数据同步** - 使用WebSocket或Server-Sent Events
2. **大数据量处理** - 采用分页和懒加载策略
3. **跨平台兼容性** - 使用systeminformation库处理差异
4. **安全性** - 多层防护和输入验证

### 建议方案
1. **数据持久化**：使用SQLite + Prisma ORM
2. **实时通信**：使用Socket.io或SSE
3. **性能监控**：内置性能指标收集
4. **错误处理**：完善的错误日志和恢复机制

## 🤔 需要讨论的技术决策

### 待定决策
1. **实时数据推送技术选型**
   - WebSocket vs Server-Sent Events vs Polling
   - 考虑实现复杂度和浏览器兼容性

2. **数据库设计**
   - 监控数据的存储结构
   - 索引设计和查询优化
   - 数据清理和归档策略

3. **前端状态管理**
   - 实时数据的状态同步
   - 图表数据的更新策略
   - 用户配置的持久化

### 建议讨论时间
- 每天下午3点进行30分钟技术讨论
- 紧急问题随时沟通
- 每周一次技术方案评审

## 📈 质量保证

### 测试策略
1. **单元测试** - 核心逻辑测试
2. **集成测试** - API接口测试
3. **性能测试** - 负载和压力测试
4. **兼容性测试** - 多平台测试

### 代码质量
- TypeScript严格模式
- ESLint代码检查
- Prettier代码格式化
- 代码覆盖率要求

## 🎨 前端协作要点

### 组件设计
- 使用Ant Design作为基础组件库
- 图表使用ECharts，支持丰富可视化
- 响应式设计，支持不同屏幕尺寸

### 状态管理
- 使用Zustand进行状态管理
- React Query处理数据获取和缓存
- 实时数据使用WebSocket或轮询

### 开发流程
1. 我负责页面布局和基础组件
2. 你负责复杂逻辑和数据交互
3. 共同review和优化代码

## 🚨 紧急情况处理

### 问题上报
- 遇到阻塞问题立即在技术频道沟通
- 记录问题日志和复现步骤
- 共同讨论解决方案

### 回滚策略
- 重要功能提供功能开关
- 数据库变更提供回滚脚本
- 保持向后兼容性

## 📝 文档和知识共享

### 必须维护的文档
1. **API文档** - 使用OpenAPI/Swagger格式
2. **技术设计文档** - 记录重要设计决策
3. **部署文档** - 环境配置和部署步骤
4. **故障处理指南** - 常见问题解决方案

### 知识共享
- 每周技术分享会
- 代码审查时的知识传递
- 问题解决的经验总结

---

## 🐨🚀 期待与你合作！

我已经准备好了技术框架和开发环境，现在需要你的技术专长来完善这个系统。让我们组成高效的技术搭档，共同打造优秀的监控面板！

**建议的第一次协作会议**：
- **时间**：今天下午3点
- **议程**：
  1. 技术架构review
  2. 开发任务分配
  3. 技术难点讨论
  4. 协作流程确认

请查看项目代码，准备你的技术建议和问题。期待与你的技术碰撞！💻✨

**观微 🐨🚀**  
产品工程师  
2026-03-08