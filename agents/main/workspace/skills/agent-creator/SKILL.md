---
name: agent-creator
description: "标准化的Agent创建流程，专门用于创建拥有飞书机器人的顶层Agent。包含团队架构理解、创建流程、飞书机器人配置、命名规范检查和入职培训。"
---

# Agent Creator - Agent创建流程

## 🎯 适用范围

本技能用于创建**拥有飞书机器人的顶层Agent**。

## ⚠️ 铁律（必须遵守）

**永远只使用官方命令修改配置，绝不直接修改配置文件**

- ✅ 允许：`openclaw agents add/bind`
- ✅ 允许：`openclaw config set`
- ✅ 允许：`openclaw cron add`
- ❌ 禁止：直接修改 `openclaw.json`
- ❌ 禁止：用 jq/sed 手动改配置

---

## 🚀 标准创建流程

### 第一步：需求确认
- 确认Agent角色和职责
- 确认动物形象（避免重复）
- 确认哲学名字

### 第二步：设计设定
创建以下文件：
- `SOUL.md` - 角色定义
- `IDENTITY.md` - 身份信息（包含动物形象）
- `USER.md` - 船长信息 + 顶层目标
- `ONBOARDING.md` - 入职培训

### 第三步：技能配置
- 调用 Orion (instructor) 获取技能建议
- 使用 `clawhub install` 安装技能

### 第四步：执行创建（必须使用官方命令）

```bash
# 1. 注册 Agent
openclaw agents add <agent-id> \
  --agent-dir ~/.openclaw/agents/<agent-id>/agent \
  --workspace ~/.openclaw/agents/<agent-id>/workspace \
  --non-interactive

# 2. 复制模型配置
cp ~/.openclaw/agents/<模板>/agent/models.json \
   ~/.openclaw/agents/<agent-id>/agent/
cp ~/.openclaw/agents/<模板>/agent/auth-profiles.json \
   ~/.openclaw/agents/<agent-id>/agent/

# 3. 设置身份（从 IDENTITY.md 读取）
openclaw agents set-identity --agent <agent-id> \
  --workspace ~/.openclaw/agents/<agent-id>/workspace \
  --from-identity

# 4. 添加到 subagents 允许列表（如需要）
openclaw config set 'agents.list.[0].subagents.allowAgents' '["xxx","yyy","<agent-id>"]'
```

### 第五步：入职培训
告知新Agent：
- 顶层目标（共同进步、探索未知）
- 权限分配
- 飞船信息
- 船员名单

---

## 🤖 教练Agent协作

### Orion (教官) 的角色：
- 提供技能建议
- 根据Agent职责推荐适合的技能

### 调用方式：
```
使用 sessions_spawn 调用 instructor Agent
```

---

## 📋 检查清单

创建完成后，检查：
- [ ] `openclaw agents list` 能看到新Agent
- [ ] 新Agent目录结构完整（agent/, workspace/, skills/, sessions/）
- [ ] 模型配置已复制
- [ ] TEAM.json 已更新

---

## 🔄 更新日志

- **2026-03-02** - 创建技能
- **2026-03-05** - 加入教练Agent协作流程
- **2026-03-05** - 强调必须使用官方命令行
