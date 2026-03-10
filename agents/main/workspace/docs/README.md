# Zona 工作区目录

> 快速定位文件指南

## 快速定位

| 需求 | 路径 |
|------|------|
| 我是谁 | `docs/SOUL.md` |
| 我的形象 | `docs/IDENTITY.md` |
| 船长信息 | `docs/USER.md` |
| 今天日记 | `memory/2026-03-08.md` |
| 工作日报 | `memory/work-2026-03-08.md` |
| 技能列表 | `skills/` |
| 团队状态 | `team_status_*.md` |

## 完整结构

```
workspace/
├── docs/              # 核心文档
│   ├── SOUL.md       # 角色定义
│   ├── IDENTITY.md   # 身份信息
│   ├── USER.md       # 船长信息
│   └── AGENTS.md     # 工作区指南
│
├── skills/           # 自定义技能
│   ├── agent-creator/
│   ├── emotional-diary/
│   └── work-daily/
│
├── memory/          # 记忆系统
│   ├── 2026-03-08.md
│   └── work-2026-03-08.md
│
├── data/            # 结构化数据
├── scripts/         # 脚本
├── tasks/          # 任务
├── temp/           # 临时文件（可清理）
├── 周报/           # 周报
│
└── CATALOG.json    # 本文件（机器可读）
```

## 注意事项

- 临时文件定期清理
- 日记自动按日期归档
- 技能分第三方和自定义
