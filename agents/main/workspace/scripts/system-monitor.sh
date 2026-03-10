#!/bin/bash
# system-monitor.sh - 监控系统状态

echo "=== 系统监控面板 ==="
echo "时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo ""

# 1. 子Agent状态
echo "📊 子Agent状态"
openclaw subagents list --json 2>/dev/null | jq -r '
  "活跃数: \(.active | length)",
  "最近完成: \(.recent | length)",
  "活跃任务:",
  (.active[] | "  - \(.label | split("\n")[0])")
' 2>/dev/null || echo "  无活跃子Agent"

echo ""

# 2. Token使用
echo "🔢 Token使用"
openclaw session-status --json 2>/dev/null | jq -r '
  "模型: \(.model)",
  "输入Token: \(.tokensIn)",
  "输出Token: \(.tokensOut)",
  "成本: \(.cost)",
  "上下文: \(.contextUsed)/\(.contextLimit) (\(.contextPercent)%)"
' 2>/dev/null || echo "  无法获取Token信息"

echo ""

# 3. 系统负载
echo "⚙️ 系统负载"
echo "CPU: $(top -l1 | grep "CPU usage" | cut -d' ' -f3-6)"
echo "内存: $(top -l1 | grep "PhysMem" | cut -d' ' -f2-5)"
echo "磁盘: $(df -h / | tail -1 | awk '{print $5}') 使用率"

echo ""
echo "=== 监控结束 ==="
