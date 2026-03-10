#!/bin/bash

# 起床连环炮 - Wake Up Caller
# 持续催促直到用户说"起床了"

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/wake-up-state.json"
DIARY_DIR="$HOME/.openclaw/workspace/kual-obsidian/人生记录/日记/2026"

# 语音内容库
declare -a GENTLE=(
    "太阳都起来了，你还好意思躺着？"
    "新的一天开始了，快起来迎接！"
    "早上好，该起床啦！"
)

declare -a MEDIUM=(
    "再睡下去，你的梦想就要被别人实现了！"
    "优秀的人已经在工作了，而你还在床上"
    "再不起床，可就来不及了！"
)

declare -a HARSH=(
    "别装了，我知道你醒了，睁眼吧你！"
    "你的人生还要不要了？"
    "你想躺到什么时候？"
)

declare -a ANGRY=(
    "你是猪吗！给我起来！"
    "我最后说一次！起床！！！"
    "你在不起来，我就把你的晨间日记撕了！"
    "还在睡！你对得起你的梦想吗！"
)

get_voice() {
    local level=$1
    local arr_name=""
    
    case $level in
        1) arr_name="GENTLE" ;;
        2) arr_name="MEDIUM" ;;
        3) arr_name="HARSH" ;;
        *) arr_name="ANGRY" ;;
    esac
    
    local arr=("${!arr_name}")
    local idx=$((RANDOM % ${#arr[@]}))
    echo "${arr[$idx]}"
}

say_voice() {
    local text="$1"
    say "$text"
}

start_wakeup() {
    echo "🚀 起床连环炮启动！"
    say "起床连环炮启动！指挥官，该起来了！"
    
    # 初始化状态
    echo '{"level": 1, "running": true, "last_check": '$(date +%s)'}' > "$STATE_FILE"
    
    # 发送早报
    send_morning_report
}

send_morning_report() {
    # 读取最新日记
    local latest=$(ls -t "$DIARY_DIR"/*.md 2>/dev/null | head -1)
    
    if [ -n "$latest" ]; then
        say "这是你的早报：昨天过得怎么样？今天是新的一天，起来加油！"
    else
        say "早上好！新的一天开始了，起来迎接挑战！"
    fi
}

check_wake_status() {
    # 这里需要检查用户是否说"起床了"
    # 暂时返回false，让主循环处理
    return 1
}

run_wakeup_loop() {
    local level=1
    local interval=300  # 5分钟
    
    while true; do
        sleep $interval
        
        # 检查是否停止
        if [ ! -f "$STATE_FILE" ] || [ "$(cat "$STATE_FILE" | grep -o '"running":[^,]*' | cut -d':' -f2)" = " false" ]; then
            say "起床连环炮停止，指挥官继续休息吧"
            break
        fi
        
        # 获取催促语音
        local voice_text=$(get_voice $level)
        echo "🛑 Level $level: $voice_text"
        say_voice "$voice_text"
        
        # 升级
        if [ $level -lt 4 ]; then
            level=$((level + 1))
        fi
        
        # 更新状态
        echo "{\"level\": $level, \"running\": true, \"last_check\": $(date +%s)}" > "$STATE_FILE"
    done
}

# 根据参数执行
case "$1" in
    start)
        start_wakeup
        # 后台运行循环
        run_wakeup_loop &
        ;;
    stop)
        echo '{"level": 1, "running": false}' > "$STATE_FILE"
        say "起床连环炮已停止"
        ;;
    status)
        if [ -f "$STATE_FILE" ]; then
            cat "$STATE_FILE"
        else
            echo '{"running": false}'
        fi
        ;;
    *)
        echo "Usage: $0 {start|stop|status}"
        ;;
esac
