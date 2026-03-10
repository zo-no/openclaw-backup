#!/bin/bash
# agent-monitor.sh - 监控所有Agent状态

echo '{"timestamp": "'$(date '+%Y-%m-%d %H:%M:%S')'",'

# 1. 系统状态
echo '"system": {'
echo '  "cpu": "'$(top -l1 | grep "CPU usage" | cut -d' ' -f3-6 | sed 's/,//g')'",'
echo '  "memory": "'$(top -l1 | grep "PhysMem" | cut -d' ' -f2-5 | sed 's/,//g')'",'
echo '  "disk": "'$(df -h / | tail -1 | awk '{print $5}')'"'
echo '},'

# 2. 子Agent状态
echo '"subagents": {'
openclaw subagents list --json 2>/dev/null | jq -r '
  "  \"active\": \(.active | length),",
  "  \"recent\": \(.recent | length)"
' 2>/dev/null || echo '  "active": 0,'
echo '  "recent": 0'
echo '},'

# 3. Agent列表状态
echo '"agents": ['
agents="main instructor news-broadcaster content-publisher life-planner mozi_e product-manager"
first=true
for agent in $agents; do
  if [ "$first" = true ]; then
    first=false
  else
    echo ','
  fi
  
  echo '  {'
  echo '    "id": "'$agent'",'
  
  # 检查workspace是否存在
  if [ -d "$HOME/.openclaw/agents/$agent/workspace" ]; then
    echo '    "workspace": true,'
    
    # 统计文件
    docs_count=$(find "$HOME/.openclaw/agents/$agent/workspace/docs" -type f 2>/dev/null | wc -l | tr -d ' ')
    skills_count=$(find "$HOME/.openclaw/agents/$agent/workspace/skills" -type f 2>/dev/null | wc -l | tr -d ' ')
    memory_count=$(find "$HOME/.openclaw/agents/$agent/workspace/memory" -type f 2>/dev/null | wc -l | tr -d ' ')
    
    echo '    "files": {'
    echo '      "docs": '$docs_count','
    echo '      "skills": '$skills_count','
    echo '      "memory": '$memory_count
    echo '    }'
  else
    echo '    "workspace": false,'
    echo '    "files": {}'
  fi
  
  echo '  }'
done
echo ']'
echo '}'
