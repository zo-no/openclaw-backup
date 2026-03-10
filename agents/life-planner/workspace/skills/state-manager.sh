#!/bin/bash

# 状态管理器
# 管理用户状态：空闲、工作、番茄

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/user-state.json"
LOG_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/state-manager.log"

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

say_reminder() {
    local type="$1"
    local message="$2"
    
    log "🔊 [$type] $message"
    say "$message"
}

# 获取当前状态
get_current_state() {
    local state=$(get_state "focus.current_state")
    echo "${state:-idle}"  # 默认空闲状态
}

# 状态转换
change_state() {
    local new_state="$1"
    local old_state=$(get_current_state)
    
    if [ "$new_state" = "$old_state" ]; then
        log "⚠️ 状态未变: $old_state"
        return
    fi
    
    log "🔄 状态转换: $old_state → $new_state"
    set_state "focus.current_state" "$new_state"
    
    # 状态转换通知
    case "$new_state" in
        idle)
            say_reminder "状态切换" "切换到空闲状态，每30分钟提醒看微信"
            ;;
        work)
            say_reminder "状态切换" "切换到工作状态，每40分钟提醒休息"
            ;;
        pomodoro)
            say_reminder "状态切换" "切换到番茄工作法，50分钟工作 + 10分钟休息"
            ;;
    esac
}

# 根据状态发送提醒
send_state_reminder() {
    local state=$(get_current_state)
    
    case "$state" in
        idle)
            # 空闲状态：每30分钟提醒看微信
            say_reminder "微信提醒" "指挥官，该看一眼微信了！"
            ;;
        work)
            # 工作状态：每40分钟提醒休息
            say_reminder "休息提醒" "指挥官，起来活动活动！休息一下，站起来走走吧！"
            ;;
        pomodoro)
            # 番茄工作法：50分钟工作 + 10分钟休息
            # 这里需要更复杂的时间管理
            say_reminder "番茄提醒" "指挥官，番茄工作法时间到！"
            ;;
    esac
}

# 主循环
main_loop() {
    log "🚀 状态管理器启动"
    
    # 初始化状态
    if [ -z "$(get_state 'focus.current_state')" ]; then
        set_state "focus.current_state" "idle"
    fi
    
    while true; do
        # 根据当前状态决定提醒逻辑
        state=$(get_current_state)
        
        case "$state" in
            idle)
                # 空闲状态：每30分钟提醒
                # 这里需要更精确的时间计算
                # 暂时简单处理
                ;;
            work)
                # 工作状态：每40分钟提醒
                ;;
            pomodoro)
                # 番茄工作法：复杂状态机
                ;;
        esac
        
        # 等待1分钟
        sleep 60
    done
}

# 命令处理
case "$1" in
    start)
        main_loop &
        echo "状态管理器已启动"
        ;;
    stop)
        pkill -f "state-manager.sh"
        echo "状态管理器已停止"
        ;;
    status)
        echo "当前状态: $(get_current_state)"
        ps aux | grep -v grep | grep "state-manager.sh"
        if [ $? -eq 0 ]; then
            echo "状态管理器正在运行"
        else
            echo "状态管理器未运行"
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
        echo "状态说明:"
        echo "  idle     - 空闲状态 (微信提醒)"
        echo "  work     - 工作状态 (休息提醒)"
        echo "  pomodoro - 番茄工作法 (50+10分钟)"
        ;;
esac
