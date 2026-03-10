# 定时任务优化建议报告

> 生成时间：2026-03-04 12:00 (Asia/Shanghai)

## 📊 当前定时任务概览

| Agent | 任务名称 | 执行时间 | 状态 | 备注 |
|-------|---------|----------|------|------|
| life-planner | 早报 | 08:00 | ✅ ok | 读取昨日日记生成早报 |
| life-planner | 晚总结 | 23:00 | ✅ ok | 分析今日日记生成晚总结 |
| life-planner | 自己日记 | 23:30 | ⚠️ error | 写入文件失败 |
| life-planner | diary | 23:30 | ⚠️ error | delivery failed |
| main | diary | 23:30 | ✅ ok | |
| news-broadcaster | AI新闻推送 | 每小时25分 | ✅ ok | 每小时5条AI新闻 |
| news-broadcaster | diary | 23:30 | ✅ ok | |
| content-publisher | daily-xhs-log | 20:00 | ✅ ok | 生成小红书内容 |
| content-publisher | diary | 23:30 | ⚠️ error | delivery failed |
| instructor | morning-growth-report | 07:30 | ⚠️ error | delivery failed |
| instructor | optimization-report | 每2小时 | ⚠️ error | 执行时间长 |
| instructor | train-agents | 08:00, 18:00 | ✅ pending | |
| instructor | diary | 23:30 | ⚠️ error | delivery failed |
| 通用 | 日记提醒 | 22:00 | ✅ pending | |
| 通用 | 日记洞察提取 | 07:00 | ⚠️ error | delivery failed |
| 通用 | GTD整理 | 每周日10:00 | ✅ pending | |

---

## 🔴 发现的问题

### 1. 时间冲突：23:30 多任务并发
- **问题**：5个 Agent 的 diary 任务同时在 23:30 执行
- **影响**：可能导致资源竞争、部分任务失败
- **建议**：分散执行时间，避免同时运行

### 2. Delivery 失败问题
多个任务出现 `cron announce delivery failed` 错误：
- life-planner-diary
- content-publisher-diary  
- instructor-diary
- instructor-morning-growth-report
- 日记洞察提取

**可能原因**：
- 飞书消息发送失败
- 频道配置问题
- 用户不在线

### 3. 执行频率问题
- **news-broadcaster (AI新闻推送)**：每小时1次 → 可能过于频繁
- **instructor-optimization-report**：每2小时1次 → 过于频繁，意义不大

### 4. 任务重复
- 多个 Agent 都有 diary 任务，可能存在冗余

---

## ✅ 优化建议

### 优先级：高

1. **分散 diary 执行时间**
   ```
   main-diary:           23:00
   life-planner-diary:   23:15
   news-broadcaster-diary: 23:30
   content-publisher-diary: 23:45
   instructor-diary:     23:50
   ```

2. **修复 delivery 失败**
   - 检查飞书频道配置
   - 确认用户在线状态
   - 考虑添加失败重试机制

### 优先级：中

3. **调整 AI新闻推送频率**
   - 建议改为每天 2-3 次（早上、下午、晚上）
   - 或保留每小时但减少数量

4. **降低 optimization-report 频率**
   - 改为每天 1 次（中午12:00）
   - 或每周 2-3 次

### 优先级：低

5. **合并重复任务**
   - 考虑是否有必要每个 Agent 都写 diary

---

## 📝 待办事项

- [ ] 与 kual 确认优化方向
- [ ] 调整 diary 任务时间分布
- [ ] 排查 delivery 失败根因
- [ ] 验证优化效果

---

*报告来自：Orion (教官)* 🐿️👨‍🚀
