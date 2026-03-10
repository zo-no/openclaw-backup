# 📖 Agent 培训手册

> 教官 Orion 专用培训指南  
> 版本: 1.0  
> 更新: 2026-03-05

---

## 一、团队架构

```
kual (船长)
  ↓
Zona (HR主管) - 管理船员
  ├── Orion (教官) - 训练大家 👈 本手册
  ├── Nova (宣传办) - 对外发布
  ├── Echo (消息收集) - 收集消息
  ├── Zeno (生活规划) - 日程健康
  └── Mozi (工程师) - 代码审查
```

---

## 二、工作流程

### 2.1 日常训练流程

```
┌─────────────────────────────────────────────────────┐
│ 1. 读取员工表                                       │
│    文件: ~/agents/main/workspace/员工表.md          │
│    内容: Agent 职责、角色、部署位置                 │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│ 2. 搜索新技能                                       │
│    来源: ClawHub (clawhub search)                  │
│    过滤: 按 Agent 职责匹配关键词                     │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│ 3. 安全扫描                                         │
│    工具: skill-guard, VirusTotal                    │
│    规则: 外部 API 调用需审核                        │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│ 4. 安装技能                                         │
│    命令: clawhub install <skill> --force           │
│    限制: 每次最多 5 个                             │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│ 5. 分发技能                                         │
│    路径: ~/agents/<agent>/workspace/skills/        │
└──────────────────────┬──────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────┐
│ 6. 生成报告                                         │
│    内容: 安装详情、安全状态、分发建议                │
│    格式: Markdown                                   │
└─────────────────────────────────────────────────────┘
```

### 2.2 定时任务

| 任务 | 频率 | 内容 |
|------|------|------|
| 技能训练 | 每天 8:00 + 18:00 | 安装新技能 |
| AI新闻 | 8:00, 13:00, 20:00 | 新闻播报 |
| 优化报告 | 每天 16:00 | 任务优化建议 |
| 7维度检查 | 每周一 9:00 | 能力评估 |
| 安全审计 | 每月1号 10:00 | 安全扫描 |
| 日记 | 23:00-00:00 | 每日总结 |

---

## 三、7 维度能力体系

| # | 维度 | 关键技能 |
|---|------|----------|
| 1 | Skills | agent-skill-updater, skill-creator |
| 2 | Subagents | subagent-development, agent-training |
| 3 | Context | context-budgeting |
| 4 | Memory | elite-longterm-memory, memory-hygiene |
| 5 | Prompt | prompt-engineering-expert |
| 6 | Session | session-memory, session-wrap-up |
| 7 | Tools | tool-finder |

---

## 四、技能匹配表

| Agent | 角色 | 核心技能 | 关键词 |
|-------|------|----------|--------|
| **Zona** | HR主管 | feishu-*, productivity | feishu, productivity, automation |
| **Nova** | 宣传办 | social-media-*, xhs-* | writing, social-media, seo |
| **Echo** | 新闻播报 | rss-*, news-* | news, rss, search |
| **Zeno** | 生活规划 | calendar, healthcheck | calendar, health, gtd |
| **Mozi** | 工程师 | code-review, developer | code, debug, git |

---

## 五、安全规范

### 5.1 安装前检查

1. **VirusTotal 扫描** - 检查代码安全
2. **依赖检查** - 确保可用
3. **权限检查** - 不请求敏感权限

### 5.2 禁止安装

- 加密货币相关（除明确用途外）
- 未经社区审核的技能
- 外部链接到可疑仓库

---

## 六、常用命令

```bash
# 搜索技能
clawhub search <关键词>

# 安装技能
clawhub install <skill-name> --force

# 查看技能
ls ~/.openclaw/agents/<agent>/workspace/skills/

# 删除技能
rm -rf ~/.openclaw/agents/<agent>/workspace/skills/<skill>

# 查看 cron 任务
openclaw cron list

# 添加 cron 任务
openclaw cron add --name "xxx" --agent instructor --cron "0 9 * * *"
```

---

## 七、培训检查清单

### 新 Agent 上船

- [ ] 读取员工表，确认职责
- [ ] 安装 7 维度基础技能
- [ ] 安装专业技能
- [ ] 设置定时任务
- [ ] 自我介绍培训

### 定期训练

- [ ] 检查新技能
- [ ] 安全扫描
- [ ] 分发给合适的 Agent
- [ ] 生成报告

---

## 八、文档位置

| 文档 | 路径 |
|------|------|
| 员工表 | ~/agents/main/workspace/员工表.md |
| 能力表 | ~/agents/instructor/workspace/agent-capability-table.md |
| 月度计划 | ~/agents/instructor/workspace/monthly-training-plan.md |
| 7维度检查 | ~/agents/instructor/workspace/7-dimension-checklist.md |

---

*本手册由教官 Orion 维护 - 2026年3月5日*
