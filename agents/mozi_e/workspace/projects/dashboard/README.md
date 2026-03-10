# CEO审批Dashboard - SQLite版本

螺旋叙事号团队项目审批管理系统

## 🚀 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 初始化数据库
```bash
npm run init-db
```

### 3. 启动服务器
```bash
npm start
```

服务器将在 http://localhost:3000 启动

## 📁 项目结构

```
dashboard/
├── approval_dashboard.db      # SQLite数据库文件
├── sqlite_schema.sql          # 数据库schema
├── server.js                  # 后端API服务器
├── package.json               # 项目配置
├── README.md                  # 说明文档
└── public/                    # 前端文件
    ├── index.html             # 主页面
    └── assets/                # 静态资源
```

## 🗄️ 数据库设计

### 主要表结构
1. **users** - 用户表
2. **documents** - 文档表
3. **approval_history** - 审批历史表
4. **milestones** - 里程碑表

### 默认数据
- 7个默认用户 (船长、Zona、Orion、墨子、Zeno、Echo、Nova)
- 8个示例文档
- 6个里程碑

## 🌐 API接口

### 基础接口
- `GET /api/stats` - 获取统计信息
- `GET /api/documents` - 获取文档列表
- `GET /api/documents/:id` - 获取文档详情
- `GET /api/milestones` - 获取里程碑
- `GET /api/users` - 获取用户列表

### 操作接口
- `POST /api/documents/:id/approve` - 审批文档
- `POST /api/documents` - 创建新文档
- `GET /api/search?q=关键词` - 搜索文档

### 健康检查
- `GET /api/health` - 系统健康检查

## 🔧 配置

### 端口配置
默认端口: 3000
```bash
PORT=4000 npm start
```

### 数据库配置
数据库文件: `approval_dashboard.db`
- 自动创建，无需额外配置
- 单文件，易于备份

## 📊 前端集成

### 使用现有Dashboard
将现有的`ceo-approval-dashboard.html`修改为：
1. 从API加载数据
2. 使用fetch或axios调用API
3. 实时更新状态

### 示例代码
```javascript
// 获取统计信息
fetch('/api/stats')
  .then(res => res.json())
  .then(data => {
    console.log('统计:', data);
  });

// 获取待审批文档
fetch('/api/documents?status=pending')
  .then(res => res.json())
  .then(docs => {
    console.log('待审批文档:', docs);
  });

// 审批文档
fetch(`/api/documents/${docId}/approve`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'approve',
    comment: '审批通过',
    userId: 1
  })
});
```

## 🚢 部署

### 本地运行
```bash
npm start
```

### PM2进程管理
```bash
npm install -g pm2
pm2 start server.js --name approval-dashboard
pm2 save
pm2 startup
```

### Docker部署
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

## 📈 数据备份

### 手动备份
```bash
cp approval_dashboard.db approval_dashboard_$(date +%Y%m%d).db.backup
```

### 自动备份脚本
```bash
#!/bin/bash
BACKUP_DIR="/backup/dashboard"
DATE=$(date +%Y%m%d_%H%M%S)
cp approval_dashboard.db "$BACKUP_DIR/approval_dashboard_$DATE.db"
find "$BACKUP_DIR" -name "*.db" -mtime +7 -delete
```

## 🔍 监控与日志

### 查看日志
```bash
# 查看服务器日志
pm2 logs approval-dashboard

# 查看数据库状态
sqlite3 approval_dashboard.db ".dbinfo"
```

### 健康检查
```bash
curl http://localhost:3000/api/health
```

## 🛠️ 开发

### 开发模式
```bash
npm run dev
```

### 重置数据库
```bash
npm run reset-db
```

### 数据库操作
```bash
# 进入SQLite命令行
sqlite3 approval_dashboard.db

# 执行SQL查询
sqlite3 approval_dashboard.db "SELECT * FROM users;"
```

## 📝 注意事项

1. **SQLite并发性**: SQLite适合小团队使用，不适合高并发场景
2. **数据备份**: 定期备份数据库文件
3. **文件权限**: 确保数据库文件有读写权限
4. **内存使用**: SQLite数据库文件完全加载到内存，大文件可能影响性能

## 🆘 故障排除

### 问题1: 端口被占用
```bash
# 查找占用端口的进程
lsof -i :3000
# 或
netstat -tulpn | grep :3000
```

### 问题2: 数据库权限错误
```bash
chmod 644 approval_dashboard.db
```

### 问题3: 依赖安装失败
```bash
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

## 📞 支持

- **维护者**: 墨子 (Mozi)
- **角色**: 工程师海狸 🦫
- **飞船**: 螺旋叙事号 🚀
- **问题反馈**: 直接联系维护者