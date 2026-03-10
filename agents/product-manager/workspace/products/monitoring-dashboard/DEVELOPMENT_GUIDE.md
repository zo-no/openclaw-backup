# 监控面板开发指南

## 🐨🚀 产品工程师模式

### 项目概述
这是一个全栈监控面板项目，包含：
- **前端**：React + TypeScript + Ant Design + ECharts
- **后端**：Node.js + Express + TypeScript
- **数据库**：SQLite + Prisma
- **监控**：systeminformation库

### 开发环境准备

#### 1. 安装Node.js
确保已安装Node.js 18+：
```bash
node --version
```

#### 2. 安装依赖
```bash
# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install
```

#### 3. 配置环境变量
```bash
# 复制后端环境变量模板
cp backend/.env.example backend/.env

# 编辑.env文件，设置必要的配置
# 注意：在开发环境中，可以将SKIP_AUTH设置为true以跳过认证
```

### 开发流程

#### 1. 启动开发服务器

**前端开发服务器**：
```bash
cd frontend
npm run dev
```
访问：http://localhost:3000

**后端开发服务器**：
```bash
cd backend
npm run dev
```
API地址：http://localhost:3001

#### 2. 代码质量检查
```bash
# 前端代码检查和格式化
cd frontend
npm run lint
npm run format

# 后端代码检查和格式化
cd backend
npm run lint
npm run format
```

#### 3. 运行测试
```bash
# 后端测试
cd backend
npm test
```

### 项目结构

```
monitoring-dashboard/
├── frontend/                    # 前端代码
│   ├── src/
│   │   ├── components/         # React组件
│   │   ├── pages/             # 页面组件
│   │   ├── hooks/             # 自定义hooks
│   │   ├── utils/             # 工具函数
│   │   ├── types/             # TypeScript类型
│   │   └── styles/            # 样式文件
│   └── package.json
├── backend/                    # 后端代码
│   ├── src/
│   │   ├── controllers/       # 控制器
│   │   ├── services/          # 业务逻辑
│   │   ├── models/            # 数据模型
│   │   ├── routes/            # 路由定义
│   │   ├── middleware/        # 中间件
│   │   └── utils/             # 工具函数
│   └── package.json
├── shared/                     # 共享代码
└── docs/                      # 文档
```

### 技术栈学习资源

#### 前端技术
1. **React** - [官方文档](https://react.dev/)
2. **TypeScript** - [官方手册](https://www.typescriptlang.org/docs/)
3. **Ant Design** - [组件库](https://ant.design/)
4. **ECharts** - [图表库](https://echarts.apache.org/)

#### 后端技术
1. **Express.js** - [官方指南](https://expressjs.com/)
2. **Prisma** - [ORM文档](https://www.prisma.io/docs/)
3. **systeminformation** - [系统信息库](https://systeminformation.io/)

### 开发规范

#### 代码规范
1. **命名规范**：
   - 组件：PascalCase (如：`SystemMonitor.tsx`)
   - 函数/变量：camelCase (如：`getSystemMetrics`)
   - 常量：UPPER_SNAKE_CASE (如：`API_BASE_URL`)

2. **TypeScript**：
   - 所有新代码必须使用TypeScript
   - 避免使用`any`类型
   - 为API响应定义明确的类型

3. **组件设计**：
   - 保持组件小而专注
   - 使用自定义hooks处理逻辑
   - 遵循单一职责原则

#### Git工作流
1. **分支策略**：
   ```
   main         - 生产环境
   develop      - 开发分支
   feature/*    - 功能分支
   bugfix/*     - 修复分支
   ```

2. **提交规范**：
   ```
   type(scope): description
   
   类型：
   - feat: 新功能
   - fix: 修复bug
   - docs: 文档更新
   - style: 代码格式
   - refactor: 重构
   - test: 测试
   - chore: 构建/工具
   
   示例：
   feat(frontend): 添加系统监控图表
   fix(backend): 修复内存泄漏
   docs: 更新开发指南
   ```

### 调试技巧

#### 前端调试
1. **React DevTools** - 安装Chrome扩展
2. **网络请求** - 使用浏览器开发者工具
3. **状态管理** - 使用Zustand DevTools

#### 后端调试
1. **日志查看**：
   ```bash
   tail -f backend/logs/combined.log
   ```
2. **API测试** - 使用Postman或curl
3. **调试器** - 使用VSCode调试配置

### 常见问题解决

#### 1. 前端启动失败
```bash
# 清理缓存并重新安装
rm -rf frontend/node_modules frontend/package-lock.json
cd frontend
npm install
```

#### 2. 后端启动失败
```bash
# 检查端口占用
lsof -i :3001

# 清理并重新安装
rm -rf backend/node_modules backend/package-lock.json
cd backend
npm install
```

#### 3. 数据库问题
```bash
# 重置数据库
cd backend
npx prisma migrate reset

# 生成Prisma客户端
npx prisma generate
```

### 性能优化

#### 前端优化
1. **代码分割** - 使用React.lazy进行路由懒加载
2. **图片优化** - 使用WebP格式，适当压缩
3. **缓存策略** - 合理设置HTTP缓存头

#### 后端优化
1. **数据库索引** - 为常用查询字段添加索引
2. **查询优化** - 避免N+1查询问题
3. **缓存策略** - 使用Redis缓存频繁查询的数据

### 监控和告警

#### 系统监控
1. **指标收集**：每5秒收集一次系统指标
2. **告警规则**：
   - CPU > 80%: 警告
   - CPU > 90%: 严重
   - 内存 > 80%: 警告
   - 内存 > 90%: 严重
   - 磁盘 > 85%: 警告
   - 磁盘 > 95%: 严重

#### 日志管理
1. **错误日志**：`backend/logs/error.log`
2. **访问日志**：`backend/logs/combined.log`
3. **监控日志**：实时输出到控制台

### 部署指南

#### 开发环境
```bash
# 使用Docker Compose
docker-compose up -d

# 或手动部署
cd backend && npm run build && npm start
cd frontend && npm run build
```

#### 生产环境
1. 使用Nginx作为反向代理
2. 配置SSL证书
3. 设置系统服务（systemd）
4. 配置监控和告警

### 与墨子协作

#### 协作模式
1. **每日站会**：同步进展和问题
2. **代码审查**：互相review代码
3. **技术分享**：定期分享技术经验

#### 任务分配
1. **观微负责**：
   - 产品规划和需求分析
   - 前端界面开发
   - 数据可视化
   - 用户体验优化

2. **墨子负责**：
   - 后端核心逻辑
   - 系统监控实现
   - 性能优化
   - 安全加固

---

**最后更新**：2026-03-08
**维护者**：观微 🐨🚀（产品工程师）