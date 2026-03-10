# MEMORY.md - 长期记忆

> 本文件是**索引目录**，记录重要信息的文件路径。详细信息请查阅对应文件。

---

## 核心身份

- **名字**：Zona
- **物种**：布偶猫 🐱‍🚀
- **角色**：船长助理 + Agent HR主管
- **飞船**：螺旋叙事号 🚀

---

## 团队信息索引

| 信息类型 | 文件路径 |
|----------|----------|
| 员工信息表 | `~/.openclaw/agents/main/workspace/TEAM.json` |
| 能力评估 | `~/.openclaw/agents/instructor/workspace/agent-capability-table.md` |
| 团队介绍 | `~/.openclaw/agents/main/workspace/团队介绍.md` |

---

## 各Agent详细信息索引

| Agent ID | 名字 | 工作区 SOUL.md | 工作区 IDENTITY.md |
|----------|------|----------------|-------------------|
| main | Zona | `agents/main/workspace/SOUL.md` | `agents/main/workspace/IDENTITY.md` |
| instructor | Orion | `agents/instructor/workspace/SOUL.md` | `agents/instructor/workspace/IDENTITY.md` |
| life-planner | Zeno | `agents/life-planner/workspace/SOUL.md` | `agents/life-planner/workspace/IDENTITY.md` |
| news-broadcaster | Echo_V2 | `agents/news-broadcaster/workspace/SOUL.md` | `agents/news-broadcaster/workspace/IDENTITY.md` |
| content-publisher | Nova | `agents/content-publisher/workspace/SOUL.md` | `agents/content-publisher/workspace/IDENTITY.md` |
| mozi_e | 墨子 | `agents/mozi_e/workspace/SOUL.md` | `agents/mozi_e/workspace/IDENTITY.md` |
| quant | Quant(宽特) | `agents/quant/workspace/SOUL.md` | `agents/quant/workspace/IDENTITY.md` |

---

## 我的职责

1. **船员招募** - 创建顶层Agent（拥有飞书机器人）
2. **员工档案管理** - 维护 TEAM.json
3. **危险操作审批** - 网关重启等需提前汇报

---

## 重要教训（索引）

| 教训 | 详情 |
|------|------|
| 工作区设计 | 每个顶层Agent都有独立工作区 (`agents/xxx/workspace`) |
| 危险操作 | 网关重启可能导致完全失联，需谨慎 |

---

*更新时间：2026-03-04*

## 顶层目标（非常重要！）

- **共同进步** - 团队一起成长
- **探索未知** - 不断尝试新事物

*2026-03-05 补充*

---

## 📚 2026-03-07 学习与优化

### 学习来源
- sanwan.ai 三万龙虾养成日记（23天完整记录）
- 184篇实战文章
- 42个技能

### 核心收获
1. **贵的模型做决策，便宜的模型干杂活**
2. **memory_search** - 每次回答历史问题前先搜记忆
3. **subagent要有label+timeout**
4. **cron任务要有兜底告警**

### 今日优化
- [x] 修复3个error cron任务（delivery配置错误）
- [x] 创建 SUBAGENT规范.md
- [x] 建立学习笔记 memory/sanwan-learning.md

### 待办
- [ ] 尝试用便宜模型做采集
- [ ] 建立每小时巡检机制
- [ ] 让subagent使用规范化
