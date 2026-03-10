#!/bin/bash

# 番茄工作法 - 50分钟工作 + 10分钟休息
# 从20:50开始第一轮

WORK_TIME=3000    # 50分钟
BREAK_TIME=600    # 10分钟

echo "🍅 番茄工作法已启动！50分钟工作 + 10分钟休息"

# 计算到20:50的秒数
target_min=50
current_min=$(date +%M)
current_sec=$(date +%S)

if [ "$current_min" -lt 50 ]; then
    wait_seconds=$(( (50 - current_min) * 60 - current_sec ))
elif [ "$current_min" -gt 50 ]; then
    wait_seconds=$(( (60 - current_min) * 60 + 50 - current_sec ))
else
    wait_seconds=$((60 - current_sec))
fi

echo "等待到20:50开始... ($wait_seconds 秒)"
sleep $wait_seconds

say "番茄工作法开始！50分钟专注工作计时！"

while true; do
    # 工作阶段
    echo "🍅 $(date): 开始工作 (50分钟)..."
    sleep $WORK_TIME
    
    # 检查是否停止
    STATE=$(cat ~/.openclaw/agents/life-planner/workspace/memory/user-state.json 2>/dev/null | grep -o '"work_mode"[^,]*' | cut -d':' -f2 | tr -d ' ')
    if [ "$STATE" = "false" ] || [ "$STATE" = "" ]; then
        say "番茄工作法已结束，指挥官辛苦了！"
        echo "🛑 番茄工作法停止"
        break
    fi
    
    # 工作结束，休息开始
    say "50分钟到！指挥官，站起来休息10分钟！活动活动！"
    echo "💆 $(date): 开始休息 (10分钟)..."
    sleep $BREAK_TIME
    
    # 休息结束
    say "休息结束！回到工作状态，准备开始下一个50分钟！"
    echo "🍅 $(date): 下一轮工作开始"
done
