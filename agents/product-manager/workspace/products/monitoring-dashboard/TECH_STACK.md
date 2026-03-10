# 监控面板技术栈

## 技术选型原则

1. **简单实用**：优先选择成熟、稳定的技术
2. **性能优先**：监控系统对性能要求高
3. **易于维护**：代码清晰，文档完整
4. **可扩展性**：支持未来功能扩展

## 前端技术栈

### 核心框架
- **React 18** - 主流前端框架，生态丰富
- **TypeScript** - 类型安全，提高代码质量
- **Vite** - 快速构建工具，开发体验好

### UI组件库
- **Ant Design** - 企业级UI组件库，功能全面
- **Tailwind CSS** - 实用优先的CSS框架

### 数据可视化
- **ECharts** - 百度开源图表库，功能强大
- **Recharts** - 基于D3的React图表库

### 状态管理
- **Zustand** - 轻量级状态管理，简单易用
- **React Query** - 数据获取和缓存

### 路由
- **React Router v6** - 主流路由解决方案

## 后端技术栈

### 核心框架
- **Node.js 20+** - JavaScript运行时
- **Express.js** - 轻量级Web框架
- **TypeScript** - 类型安全

### 数据库
- **SQLite** - 轻量级嵌入式数据库（适合监控数据）
- **Prisma** - 类型安全的ORM

### 监控数据收集
- **systeminformation** - 跨平台系统信息库
- **node-disk-info** - 磁盘信息获取
- **os-utils** - 系统工具库

### API文档
- **Swagger/OpenAPI** - API文档自动生成

### 测试
- **Jest** - 单元测试框架
- **Supertest** - HTTP测试

## 开发工具

### 代码质量
- **ESLint** - 代码检查
- **Prettier** - 代码格式化
- **Husky** - Git hooks

### 构建部署
- **Docker** - 容器化部署
- **PM2** - 进程管理

### 监控告警
- **Winston** - 日志记录
- **Sentry** - 错误监控

## 项目结构

```
monitoring-dashboard/
├── frontend/           # 前端代码
│   ├── src/
│   │   ├── components/ # React组件
│   │   ├── pages/     # 页面组件
│   │   ├── hooks/     # 自定义hooks
│   │   ├── utils/     # 工具函数
│   │   ├── types/     # TypeScript类型定义
│   │   └── styles/    # 样式文件
│   └── package.json
├── backend/            # 后端代码
│   ├── src/
│   │   ├── controllers/ # 控制器
│   │   ├── services/   # 业务逻辑
│   │   ├── models/     # 数据模型
│   │   ├── routes/     # 路由定义
│   │   ├── middleware/ # 中间件
│   │   └── utils/      # 工具函数
│   └── package.json
├── shared/             # 共享代码
│   ├── types/         # 共享类型定义
│   └── utils/         # 共享工具函数
├── docs/              # 文档
├── scripts/           # 脚本文件
└── docker-compose.yml # Docker编排
```

## 开发环境配置

### 前端开发环境
```bash
# 安装依赖
cd frontend
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

### 后端开发环境
```bash
# 安装依赖
cd backend
npm install

# 启动开发服务器
npm run dev

# 运行测试
npm test
```

## 技术决策记录

### 为什么选择React？
1. **生态丰富**：有大量成熟组件和工具
2. **社区活跃**：问题容易找到解决方案
3. **性能优秀**：虚拟DOM和优化机制
4. **学习成本低**：与墨子现有技能匹配

### 为什么选择Express？
1. **轻量灵活**：不强制使用特定架构
2. **中间件生态**：丰富的插件支持
3. **性能良好**：处理监控请求效率高
4. **易于扩展**：支持微服务架构

### 为什么选择SQLite？
1. **零配置**：无需单独安装数据库服务
2. **文件存储**：数据存储在单一文件中
3. **性能优秀**：读写速度快，适合监控场景
4. **可靠性高**：ACID事务支持

## 学习资源

### 前端学习
- [React官方文档](https://react.dev/)
- [TypeScript手册](https://www.typescriptlang.org/docs/)
- [Ant Design组件库](https://ant.design/)

### 后端学习
- [Express.js指南](https://expressjs.com/)
- [Prisma文档](https://www.prisma.io/docs/)
- [Node.js最佳实践](https://github.com/goldbergyoni/nodebestpractices)

### 数据可视化
- [ECharts示例](https://echarts.apache.org/examples/)
- [Recharts文档](https://recharts.org/)

## 版本控制

### 分支策略
- `main` - 生产环境代码
- `develop` - 开发分支
- `feature/*` - 功能分支
- `hotfix/*` - 紧急修复分支

### 提交规范
```
type(scope): description

type: feat, fix, docs, style, refactor, test, chore
scope: frontend, backend, shared, docs, etc.
```

示例：
```
feat(frontend): 添加系统监控图表组件
fix(backend): 修复内存泄漏问题
docs: 更新API文档
```

---

**技术负责人**：观微 🐨🚀
**创建日期**：2026-03-08
**最后更新**：2026-03-08