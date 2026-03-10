#!/bin/bash

# 时间感知状态管理器
# 考虑时间因素：白天 vs 晚上

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/user-state.json"
LOG_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/time-aware-state.log"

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

set_state() {
    local key="$1"
    local value="$2"
    
    python3 -c "
import json
import sys

with open('$STATE_FILE', 'r') as f:
    data = json.load(f)

keys = '$key'.split('.')
obj = data
for k in keys[:-1]:
    obj = obj.setdefault(k, {})

val = '$value'
if val == 'true':
    obj[keys[-1]] = True
elif val == 'false':
    obj[keys[-1]] = False
elif val.isdigit():
    obj[keys[-1]] = int(val)
else:
    obj[keys[-1]] = val

data['metadata']['last_updated'] = '$(date -u +%Y-%m-%dT%H:%M:%SZ)'

with open('$STATE_FILE', 'w') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print('OK')
" 2>/dev/null
}

# 判断当前时间
get_time_period() {
    local hour=$(date +%H)
    if [ "$hour" -ge 8 ] && [ "$hour" -lt 22 ]; then
        echo "day"
    else
        echo "night"
    fi
}

# 获取当前状态
get_current_state() {
    local state=$(get_state "focus.current_state")
    echo "${state:-idle}"  # 默认空闲状态
}

# 根据时间自动调整状态
auto_adjust_state() {
    local period=$(get_time_period)
    local current_state=$(get_current_state)
    
    case "$period" in
        night)
            # 晚上：如果是工作状态，自动切换到空闲
            if [ "$current_state" = "work" ] || [ "$current_state" = "pomodoro" ]; then
                log "🌙 晚上时段，自动切换到空闲状态"
                set_state "focus.current_state" "idle"
                say "晚上时段，已切换到空闲状态"
            fi
            ;;
        day)
            # 白天：保持当前状态
            ;;
    esac
}

say_reminder() {
    local type="$1"
    local message="$2"
    
    log "🔊 [$type] $message"
    say "$message"
}

# 状态转换
change_state() {
    local new_state="$1"
    local old_state=$(get_current_state)
    local period=$(get_time_period)
    
    # 晚上不允许切换到工作状态
    if [ "$period" = "night" ] && [ "$new_state" = "work" -o "$new_state" = "pomodoro" ]; then
        log "⚠️ 晚上不允许切换到工作状态"
        say_reminder "状态切换" "现在是晚上时段，不能切换到工作状态"
        return
    fi
    
    if [ "$new_state" = "$old_state" ]; then
        log "⚠️ 状态未变: $old_state"
        return
    fi
    
    log "🔄 状态转换: $old_state → $new_state"
    set_state "focus.current_state" "$new_state"
    
    # 状态转换通知
    case "$new_state" in
        idle)
            say_reminder "状态切换" "切换到空闲状态"
            ;;
        work)
            say_reminder "状态切换" "切换到工作状态，每40分钟提醒休息"
            ;;
        pomodoro)
            say_reminder "状态切换" "切换到番茄工作法，50分钟工作 + 10分钟休息"
            ;;
    esac
}

# 根据状态和时间发送提醒
send_reminder() {
    local state=$(get_current_state)
    local period=$(get_time_period)
    
    # 晚上只发送微信提醒
    if [ "$period" = "night" ]; then
        # 晚上不发送工作提醒
        return
    fi
    
    case "$state" in
        idle)
            # 空闲状态：每30分钟提醒看微信
            # 这里需要更精确的时间计算
            ;;
        work)
            # 工作状态：每40分钟提醒休息
            ;;
        pomodoro)
            # 番茄工作法：50分钟工作 + 10分钟休息
            ;;
    esac
}

# 主循环
main_loop() {
    log "🚀 时间感知状态管理器启动"
    
    # 初始化状态
    if [ -z "$(get_state 'focus.current_state')" ]; then
        set_state "focus.current_state" "idle"
    fi
    
    while true; do
        # 自动调整状态（根据时间）
        auto_adjust_state
        
        # 发送提醒
        send_reminder
        
        # 等待1分钟
        sleep 60
    done
}

# 命令处理
case "$1" in
    start)
        main_loop &
        echo "时间感知状态管理器已启动"
        ;;
    stop)
        pkill -f "time-aware-state.sh"
        echo "时间感知状态管理器已停止"
        ;;
    status)
        echo "当前时间: $(date '+%H:%M')"
        echo "时间段: $(get_time_period)"
        echo "当前状态: $(get_current_state)"
        ps aux | grep -v grep | grep "time-aware-state.sh"
        if [ $? -eq 0 ]; then
            echo "时间感知状态管理器正在运行"
        else
            echo "时间感知状态管理器未运行"
        fi
        ;;
    set)
        if [ -z "$2" ]; then
            echo "用法: $0 set {idle|work|pomodoro}"
        else
            change_state "$2"
        fi
        ;;
    log)
        tail -20 "$LOG_FILE"
        ;;
    *)
        echo "用法: $0 {start|stop|status|set|log}"
        echo ""
        echo "时间段:"
        echo "  08:00-22:00 - 白天 (可工作)"
        echo "  22:00-08:00 - 晚上 (不工作)"
        echo ""
        echo "状态说明:"
        echo "  idle     - 空闲状态"
        echo "  work     - 工作状态"
        echo "  pomodoro - 番茄工作法"
        ;;
esac
