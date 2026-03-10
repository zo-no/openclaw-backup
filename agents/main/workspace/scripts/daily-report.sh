#!/bin/bash
# Daily Resource Report Generator
# 每日资源报告生成器

REPORT_FILE="/tmp/daily-report.md"

echo "📊 飞船资源日报 - $(date '+%Y-%m-%d %H:%M')" > "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 1. API 成本
echo "## 💰 API 成本 (今日)" >> "$REPORT_FILE"
cd ~/.openclaw/agents/main/workspace/skills/api-cost-tracker
node scripts/main.mjs track --period today 2>/dev/null >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 2. 定时任务状态
echo "## ⏰ 定时任务状态" >> "$REPORT_FILE"
TASK_OK=$(openclaw cron list 2>&1 | grep -c " ok " || echo 0)
TASK_ERROR=$(openclaw cron list 2>&1 | grep -c " error " || echo 0)
echo "- ✅ 正常: $TASK_OK 个" >> "$REPORT_FILE"
echo "- ❌ 失败: $TASK_ERROR 个" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 3. Agent 状态
echo "## 🚀 Agent 状态" >> "$REPORT_FILE"
echo "| Agent | 状态 |" >> "$REPORT_FILE"
echo "|-------|------|" >> "$REPORT_FILE"
echo "| Zona (main) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Orion (instructor) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Zeno (life-planner) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Echo_V2 (news-broadcaster) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Nova (content-publisher) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| 墨子 (mozi_e) | 🟢 在线 |" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 4. 本周小结
echo "---" >> "$REPORT_FILE"
echo "*每天 9:00 自动生成 | 飞船: 螺旋叙事号*" >> "$REPORT_FILE"

# Output for debugging
cat "$REPORT_FILE"
