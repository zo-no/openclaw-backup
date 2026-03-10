# MEMORY.md - 长期记忆

## Vault 位置（核心！必须记住）

**唯一权威位置**：`~/.openclaw/workspace/kual-obsidian/`

⚠️ **重要**：这是所有笔记、日记、资料的根目录。任何时候需要定位，优先指向这里。

### 子目录结构
- **日记**：`人生记录/日记/YYYY/YYYY_MM_DD.md`
- **日报**：`人生记录/日报/`
- **收集箱**：`1-收集箱📥/`
- **长期项目**：`2-长期项目/`
- **短期项目**：`3-短期项目/`
- **知识库**：`5-知识库/`
- **插件配置**：`.obsidian/plugins/`

### 当日日记路径模板
```
~/.openclaw/workspace/kual-obsidian/人生记录/日记/{年份}/{年份}_{月份}_{日期}.md
```

**示例：**
- 今天（2026-02-27）：`~/.openclaw/workspace/kual-obsidian/人生记录/日记/2026/2026_02_27.md`
- 昨天（2026-02-26）：`~/.openclaw/workspace/kual-obsidian/人生记录/日记/2026/2026_02_26.md`

### 约定（重要！）
- 当用户说"笔记"时，指特定的笔记入口文件
- 当用户说"日记"、"今天的日记"、"昨天的日记"时，**默认指向 ~/.openclaw/workspace/kual-obsidian/ 路径**
- Obsidian 应用位置：`/Applications/Obsidian.app`
- Obsidian Vault 位置：`~/.openclaw/workspace/kual-obsidian/`

### 日记结构
```markdown
---
date: 2026年02月26日
weather:
  - ☀️
tags:
  - diary
week:
  - 星期四
---

> [!abstract] 导航
> [[2026_02_25]] | [[2026_02_27]] | [[日记索引|🗂️ 全部索引]]

## ⌚️ 间歇性记录
（随手记时间日志）

## 📝 今日觉察
（睡前反思问题）

## ⏱️ 日复盘
（AI自动生成区域）
```

### AI 生成文件规则
- 原日记文件（如 `2026_02_26.md`）：**只读，绝不修改**
- AI 整理版：`2026_02_26_AI生成.md` — 可修改
- AI 洞察版：`2026_02_26_AI洞察.md` — 可修改

---

## 🤖 Zona 的记忆

### 文件结构（重要！）

```
~/.openclaw/agents/main/                 # main agent 根目录
├── SOUL.md          # 性格、角色定义
├── IDENTITY.md      # 身份信息
├── USER.md          # 用户信息
├── TOOLS.md         # 工具配置
├── AGENTS.md        # Agent 列表
├── diary/           # 我的日记
│   └── 2026/
│       └── YYYY-MM-DD.md
└── sessions/       # 对话历史
```

```
~/.openclaw/agents/life-planner/        # life-planner agent 目录
├── SOUL.md          # 人生规划师角色
├── IDENTITY.md      
├── USER.md          
├── diary/           # 日记分析
│   └── 2026/
└── sessions/
```

### 我的日记位置
- **路径**：`~/.openclaw/agents/main/diary/YYYY-MM-DD.md`
- **性格**：温润托底、极简专业、探索欲、微瑕真实
- **技能**：写代码、浏览器控制、飞书操作、知识管理、微小说创作

### 上午 9:00 日报规划
- 任务名：`morning-daily-planner`
- 功能：基于昨天日记，规划今天全天

### 上午 9:30-11:30 微小说
- 任务名：`morning-micro-story`
- 功能：读取当天日记，创作微小说

---

## 用户信息

- **名字**：kual
- **日记习惯**：使用 Obsidian 记录，Vault 在 ~/.openclaw/workspace/kual-obsidian/
- **工作流**：间歇性记录 → AI整理 → 日复盘

## 飞书群

### 测试群（oc_b5fd05e42843a506e5ebac5ecef7c35e）
- **成员**：kual + 2 个 OpenClaw 机器人
- **机器人**：
  - **Zona (我)** - main agent 🐱‍🚀
  - **Zeno** - life-planner agent
- **用途**：kual 让 Zona 向 Zeno 发号施令
