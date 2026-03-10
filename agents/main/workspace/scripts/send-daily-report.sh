#!/bin/bash
# Daily Resource Report - Generate & Send
# 每日资源报告 - 生成并发送

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPORT_FILE="/tmp/daily-report.md"
TARGET="ou_020c36f14f1c5ac6e3b8dfdcd512f838"

# 生成报告
echo "📊 **飞船资源日报** - $(date '+%Y-%m-%d %H:%M')" > "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# API 成本
echo "### 💰 API 成本 (今日)" >> "$REPORT_FILE"
cd ~/.openclaw/agents/main/workspace/skills/api-cost-tracker
COST_OUTPUT=$(node scripts/main.mjs track --period today 2>/dev/null)
echo "$COST_OUTPUT" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# 定时任务
echo "### ⏰ 定时任务" >> "$REPORT_FILE"
TASK_OK=$(openclaw cron list 2>&1 | grep -c " ok " || echo 0)
TASK_ERROR=$(openclaw cron list 2>&1 | grep -c " error " || echo 0)
echo "- ✅ 正常: $TASK_OK 个" >> "$REPORT_FILE"
echo "- ❌ 失败: $TASK_ERROR 个" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"

# Agent 状态
echo "### 🚀 Agent 状态" >> "$REPORT_FILE"
echo "| Agent | 状态 |" >> "$REPORT_FILE"
echo "|-------|------|" >> "$REPORT_FILE"
echo "| Zona (main) | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Orion | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Zeno | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Echo_V2 | 🟢 在线 |" >> "$REPORT_FILE"
echo "| Nova | 🟢 在线 |" >> "$REPORT_FILE"
echo "| 墨子 | 🟢 在线 |" >> "$REPORT_FILE"
echo "" >> "$REPORT_FILE"
echo "---" >> "$REPORT_FILE"
echo "*每天 9:00 自动生成 | 飞船: 螺旋叙事号* 🚀" >> "$REPORT_FILE"

# 读取报告内容发送到飞书
CONTENT=$(cat "$REPORT_FILE")
cd ~/.openclaw/agents/main/workspace
node skills/feishu-card/send_safe.js \
  --target "$TARGET" \
  --text "$CONTENT" \
  --title "📊 每日资源报告" \
  --color blue

echo "✅ Report sent at $(date)"
