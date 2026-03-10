# ⏰ 定时任务优化建议报告

> 生成时间：2026-03-05 16:00 (UTC+8)
> 分析范围：全部 18 个定时任务

---

## 📊 总体概览

| 状态 | 数量 | 占比 |
|------|------|------|
| ✅ ok | 5 | 28% |
| ❌ error | 9 | 50% |
| 🔄 running | 1 | 6% |
| ⏸️ idle | 3 | 17% |

---

## 🔴 高优先级问题

### 1. 大量任务处于 error 状态 (9个)

以下任务最近执行失败，需要立即检查：

| 任务名 | Agent | 错误次数 |
|--------|-------|----------|
| daily-xhs-log | content-publisher | 20h |
| AI新闻推送 | news-broadcaster | 3h |
| 日记提醒 | default | 18h |
| 晚总结-day-reflection | default | 17h |
| main-diary | main | 17h |
| life-planner-diary | life-planner | 17h |
| 自己日记 | life-planner | 2d |
| morning-agent-growth... | instructor | 9h |
| 每日洞察+快速落地 | default | 8h |

**建议**：逐个运行 `openclaw cron run <id>` 排查失败原因

---

### 2. 日记任务高度重叠 (冲突风险)

| 时间 | 任务 | Agent |
|------|------|-------|
| 23:00 | 晚总结 | life-planner |
| 23:00 | main-diary | main |
| 23:15 | life-planner-diary | life-planner |
| 23:30 | 自己日记 | life-planner |
| 23:30 | content-publisher-diary | content-publisher |
| 23:45 | news-broadcaster-diary | news-broadcaster |

**问题**：
- 6个日记任务在45分钟内密集执行
- 可能造成资源竞争
- life-planner 有 3 个重叠任务

**优化建议**：
```
调整时间分布：
- main-diary: 23:00 → 22:30
- life-planner-diary: 23:15 → 22:45  
- 自己日记: 23:30 → 23:00
- content-publisher-diary: 保持 23:30
- news-broadcaster-diary: 保持 23:45
```

---

## 🟡 中优先级优化

### 3. 早间任务过于集中

| 时间 | 任务 | Agent |
|------|------|-------|
| 07:30 | morning-agent-growth-report | instructor (error) |
| 08:00 | 早报 | life-planner |
| 08:00 | AI新闻推送 | news-broadcaster |

**建议**：
- 错开执行时间，避免同时触发
- instructor 的 morning-agent-growth 处于 error 状态，需先修复

### 4. 晚间任务密度高

22:00-23:00 时段有 4 个任务：
- 日记提醒 (22:00)
- 晚总结 (23:00)
- 晚总结-day-reflection (23:00)

**建议**：考虑合并或精简

---

## 🟢 低优先级/建议

### 5. 空闲任务检查

以下任务状态为 idle，可能是预留任务或已停用：

| 任务名 | Agent |
|--------|-------|
| content-publisher-diary | content-publisher |
| news-broadcaster-diary | news-broadcaster |
| GTD整理 | default |
| instructor-7-dimension-... | instructor |
| instructor-security-audit | instructor |

**建议**：确认是否需要定期清理或启用

---

## 📋 行动清单

### 立即执行
- [ ] 修复 error 状态的任务（优先：AI新闻推送、晚总结相关）
- [ ] 调整日记任务时间分布，避免 23:00-23:45 拥堵

### 本周计划
- [ ] 检查 morning-agent-growth-report 失败原因
- [ ] 评估 idle 任务的必要性

### 长期优化
- [ ] 建立任务健康度监控（失败自动告警）
- [ ] 考虑任务分类：早间/午间/晚间均匀分布

---

## 📈 理想时间分布建议

```
🌅 早间 (7:00-9:00)
   - 早报 (08:00)
   - AI新闻推送 (08:00)
   
🌞 午间 (12:00-14:00)
   - 可安排轻量任务
   
🌆 傍晚 (18:00-20:00)
   - 可安排收集/整理任务
   
🌙 晚间 (22:00-23:00)
   - 日记提醒 (22:00)
   - 晚总结 (22:30)
   - 各Agent日记 (22:30-23:00 错开)
```

---

*报告生成：Orion (教官)* 🐿️👨‍🚀
