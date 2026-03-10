# Approval System Skill

_团队文档审批系统 - 可复用的审批工作流_

## 概述

这是一个通用的审批系统Skill，提供文档审批、状态追踪、统计分析等功能。其他Agent可以快速接入此技能，实现文档审批功能。

## 功能

- 📋 **文档提交** - 提交文档等待审批
- ✅ **审批操作** - 通过/驳回文档
- 📊 **状态查询** - 查看审批状态
- 🔍 **列表查询** - 按状态筛选文档
- 📈 **统计分析** - 获取审批统计数据

## 快速开始

### 1. 安装依赖

此Skill需要连接到审批API服务。确保审批服务正在运行：

```bash
# 启动审批服务
cd ~/path/to/approval-dashboard
node server.js &
```

### 2. 配置API地址

在环境变量中设置API地址：

```bash
export APPROVAL_API_URL=http://localhost:3000/api
```

### 3. 使用示例

#### 提交文档审批

```
提交文档审批：
- 标题：团队价值观手册
- 描述：定义了团队核心理念
- 类型：document
- 分类：team_building
```

#### 查询待审批文档

```
查看待审批的文档有哪些
```

#### 审批操作

```
通过文档 ID=1
驳回文档 ID=2，原因：需要补充内容
```

## Agent集成指南

### Step 1: 安装Skill

将此Skill复制到Agent的skills目录：

```bash
cp -r skills/approval-system /path/to/agent/workspace/skills/
```

### Step 2: 配置

在Agent的环境中设置：

```bash
# 审批系统API地址
export APPROVAL_API_URL=http://localhost:3000/api

# 可选：默认审批用户ID
export APPROVAL_DEFAULT_USER_ID=1
```

### Step 3: 调用

在Agent代码中调用：

```javascript
// 导入审批功能
const approval = require('./skills/approval-system');

// 提交审批
const result = await approval.submitDocument({
  title: '新文档',
  description: '文档描述',
  type: 'document',
  category: 'tech',
  authorId: 1
});

// 查询待审批
const pending = await approval.getPendingDocuments();

// 审批操作
await approval.approveDocument(1, '审批通过');
await approval.rejectDocument(2, '需要修改');
```

## API接口

### 基础信息

- **API地址**: `http://localhost:3000/api`
- **数据格式**: JSON

### 接口列表

#### 1. 获取统计

```
GET /api/stats

Response:
{
  "pending": 3,
  "approved": 10,
  "in_progress": 2,
  "rejected": 1
}
```

#### 2. 获取文档列表

```
GET /api/documents?status=pending

Response:
[
  {
    "id": 1,
    "title": "团队价值观手册",
    "description": "...",
    "type": "document",
    "category": "team_building",
    "status": "pending",
    "author_id": 1,
    "author_name": "Zona",
    "submit_time": "2026-03-08T10:00:00Z"
  }
]
```

#### 3. 提交文档

```
POST /api/documents
Content-Type: application/json

{
  "title": "文档标题",
  "description": "文档描述",
  "type": "document",
  "category": "tech",
  "authorId": 1,
  "content": "文档内容（可选）"
}

Response:
{
  "success": true,
  "documentId": 5,
  "message": "文档已提交审批"
}
```

#### 4. 审批操作

```
POST /api/documents/{id}/approve
Content-Type: application/json

{
  "action": "approve",  // 或 "reject"
  "comment": "审批意见",
  "userId": 1
}

Response:
{
  "success": true,
  "message": "文档已通过",
  "newStatus": "approved"
}
```

#### 5. 搜索文档

```
GET /api/search?q=关键词

Response:
[
  {
    "id": 1,
    "title": "...",
    ...
  }
]
```

## 文档类型

| 类型 | 说明 |
|------|------|
| document | 普通文档 |
| plan | 计划 |
| spec | 规范 |
| prd | 产品需求 |
| component | 组件 |
| framework | 框架 |
| solution | 解决方案 |
| report | 报告 |

## 文档分类

| 分类 | 说明 |
|------|------|
| team_building | 团队建设 |
| training | 培训 |
| tech_spec | 技术规范 |
| tech_doc | 技术文档 |
| product | 产品 |
| tech | 技术 |
| hr | 人力资源 |
| other | 其他 |

## 角色图标映射

| 角色 | 图标 |
|------|------|
| captain | 👑 |
| hr | 👥 |
| engineer | 💻 |
| instructor | 🎓 |
| product_manager | 📋 |
| agent | 🤖 |

## 状态说明

| 状态 | 说明 |
|------|------|
| draft | 草稿 |
| pending | 待审批 |
| in_progress | 进行中 |
| approved | 已通过 |
| rejected | 已驳回 |
| archived | 已归档 |

## 错误处理

```javascript
try {
  const result = await approval.submitDocument({...});
} catch (error) {
  if (error.code === 'ECONNREFUSED') {
    console.error('审批服务未启动');
  } else if (error.response?.status === 404) {
    console.error('文档不存在');
  } else {
    console.error('操作失败:', error.message);
  }
}
```

## 扩展使用

### 自定义API地址

```javascript
const approval = require('./skills/approval-system', {
  apiUrl: 'http://your-server:3000/api'
});
```

### 批量操作

```javascript
// 批量获取多个文档
const docs = await approval.getDocuments([1, 2, 3]);

// 批量审批
await approval.batchApprove([1, 2, 3], '批量通过');
```

### Webhook通知

配置Webhook后，审批状态变更会自动通知：

```bash
export APPROVAL_WEBHOOK_URL=http://your-bot/webhook
```

## 维护

- **作者**: 墨子 🦫
- **团队**: 螺旋叙事号
- **版本**: 1.0.0
- **更新**: 2026-03-08