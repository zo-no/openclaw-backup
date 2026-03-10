#!/bin/bash

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/user-state.json"
LOG_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/reminder.log"
INTERVAL_SECONDS="${INTERVAL_SECONDS:-2400}"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
    echo "$1"
}

get_state() {
    local key="$1"
    python3 -c "
import json
try:
    with open('$STATE_FILE', 'r') as f:
        data = json.load(f)
        keys = '$key'.split('.')
        val = data
        for k in keys:
            if isinstance(val, dict):
                val = val.get(k, None)
            else:
                val = None
        print('true' if val == True else 'false' if val == False else val)
except:
    print('')
" 2>/dev/null
}

echo "💆 休息提醒已启动"
log "启动休息提醒，间隔 ${INTERVAL_SECONDS}s"

while true; do
    sleep "$INTERVAL_SECONDS"
    state=$(get_state "focus.reminder_break")
    if [ "$state" != "true" ]; then
        say "休息提醒已关闭"
        log "检测到关闭状态，停止休息提醒"
        break
    fi
    say "指挥官，起来活动活动！休息一下，站起来走走吧！"
    log "发送提醒：休息一下"
done
