# 定时任务优化建议报告

> 生成时间: 2026-03-04 10:00 (Asia/Shanghai)

## 📊 概览

| Agent | 定时任务数 | 正常运行 | 错误 | 空闲 |
|-------|-----------|---------|------|------|
| main | 1 | 1 | 0 | 0 |
| life-planner | 4 | 1 | 2 | 1 |
| news-broadcaster | 2 | 2 | 0 | 0 |
| content-publisher | 1 | 0 | 0 | 1 |
| instructor | 4 | 1 | 2 | 1 |
| default | 3 | 0 | 1 | 2 |
| **总计** | **15** | **5** | **5** | **5** |

---

## 🔴 需要关注的错误任务

### 1. life-planner-diary (life-planner)
- **调度**: `cron 30 23 * * * (exact)` 
- **状态**: error (最后执行 11h ago)
- **建议**: 检查日记模块是否正常工作，可能是飞书日历权限或工作流配置问题

### 2. 自己日记 (life-planner)
- **调度**: `cron 30 23 * * * @ Asia/Shanghai`
- **状态**: error (最后执行 10h ago)
- **建议**: 与上面是同类任务，建议合并或排查执行失败原因

### 3. instructor-diary (instructor)
- **调度**: `cron 30 23 * * * (exact)`
- **状态**: error (最后执行 10h ago)
- **建议**: 检查 instructor 的日记记录功能

### 4. morning-agent-growth-report (instructor)
- **调度**: `cron 30 7 * * * (exact)`
- **状态**: error (最后执行 3h ago)
- **建议**: 检查 Agent 成长报告生成逻辑，可能存在依赖问题

### 5. 日记洞察提取 (default)
- **调度**: `cron 0 7 * * * @ Asia/Shanghai`
- **状态**: error (最后执行 3h ago)
- **建议**: 检查日记洞察提取技能的输出格式或 API 依赖

---

## 🟡 优化建议

### 时间优化

| 任务名 | 当前时间 | 建议时间 | 理由 |
|--------|---------|---------|------|
| AI新闻推送 | 每小时 25 分 | 30-40 分 | 与其他整点任务错开，减少资源竞争 |
| 晚总结 | 23:00 | 22:30 | 避免太晚打扰用户，22:00-23:00 是更好的窗口 |
| 日记提醒 | 22:00 | 21:30 | 留出 30 分钟缓冲时间 |

### 频率优化

| 任务名 | 当前频率 | 建议频率 | 理由 |
|--------|---------|---------|------|
| instructor-optimization-report | 每 2 小时 | 每周 1 次 | 报告类任务不需要如此频繁，节省资源 |
| daily-xhs-log | 每天 20:00 | 保持 | 内容运营时间合理 |

### 任务合并建议

1. **life-planner 的两个日记任务 (`life-planner-diary` + `自己日记`)**
   - 当前: 23:30 分开执行
   - 建议: 合并为一个 `life-planner-diary` 任务

2. **各 Agent 的 diary 任务**
   - main, instructor, content-publisher, news-broadcaster, life-planner 都有 diary 任务
   - 建议: 统一为 23:30 执行，减少碎片化

---

## 🟢 正常运行的任务

| 任务名 | Agent | 调度 | 状态 |
|--------|-------|------|------|
| main-diary | main | 30 23 * * * | ✅ ok |
| 晚总结 | life-planner | 0 23 * * * | ✅ ok |
| 早报 | life-planner | 0 8 * * * | ✅ ok |
| AI新闻推送 | news-broadcaster | 25 * * * * | ✅ ok |
| news-broadcaster-diary | news-broadcaster | 30 23 * * * | ✅ ok |
| instructor-optimization-report | instructor | 0 */2 * * * | 🔄 running |

---

## 📋 后续行动

1. **立即处理**: 排查 5 个 error 状态任务的具体失败原因
2. **本周优化**: 将 `instructor-optimization-report` 频率调整为每周一次
3. **下周优化**: 统一日记任务执行时间，合并重复任务
4. **监控**: 建立 cron 任务成功率仪表盘，长期跟踪

---

*报告由 教官 (Orion) 自动生成*
