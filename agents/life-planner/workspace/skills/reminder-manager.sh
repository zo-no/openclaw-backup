#!/bin/bash

# 统一提醒管理器
# 管理所有类型的提醒：微信、休息、番茄工作法

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/user-state.json"
LOG_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/reminder.log"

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

say_reminder() {
    local type="$1"
    local message="$2"
    
    log "🔊 [$type] 发送语音提醒: $message"
    say "$message"
}

# 微信提醒
wechat_reminder() {
    local state=$(get_state "focus.reminder_wechat")
    if [ "$state" = "true" ]; then
        say_reminder "微信提醒" "指挥官，该看一眼微信了！"
    fi
}

# 休息提醒
break_reminder() {
    local state=$(get_state "focus.reminder_break")
    if [ "$state" = "true" ]; then
        say_reminder "休息提醒" "指挥官，起来活动活动！休息一下，站起来走走吧！"
    fi
}

# 番茄工作法提醒
pomodoro_reminder() {
    local state=$(get_state "focus.work_mode")
    if [ "$state" = "true" ]; then
        local work_duration=$(get_state "focus.work_duration")
        local break_duration=$(get_state "focus.break_duration")
        
        # 这里需要更复杂的时间管理逻辑
        # 暂时简单处理
        say_reminder "番茄工作" "指挥官，番茄工作法时间到！"
    fi
}

# 主循环
main_loop() {
    log "🔄 统一提醒管理器启动"
    
    while true; do
        # 检查微信提醒（每小时整点）
        current_minute=$(date +%M)
        if [ "$current_minute" = "00" ]; then
            wechat_reminder
        fi
        
        # 检查休息提醒（每40分钟）
        # 这里需要更精确的时间计算
        # 暂时简单处理
        
        # 检查番茄工作法
        # 这里需要更复杂的状态机
        
        # 等待1分钟
        sleep 60
    done
}

case "$1" in
    start)
        main_loop &
        echo "统一提醒管理器已启动"
        ;;
    stop)
        pkill -f "reminder-manager.sh"
        echo "统一提醒管理器已停止"
        ;;
    status)
        ps aux | grep -v grep | grep "reminder-manager.sh"
        if [ $? -eq 0 ]; then
            echo "统一提醒管理器正在运行"
        else
            echo "统一提醒管理器未运行"
        fi
        ;;
    log)
        tail -20 "$LOG_FILE"
        ;;
    *)
        echo "Usage: $0 {start|stop|status|log}"
        ;;
esac
