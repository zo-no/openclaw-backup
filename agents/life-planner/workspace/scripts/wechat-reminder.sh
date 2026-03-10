#!/bin/bash

STATE_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/user-state.json"
# 优先使用全局配置 ~/.openclaw/voice-alarm.json；不存在则回退到本工作区路径
GLOBAL_CFG="$HOME/.openclaw/voice-alarm.json"
LOCAL_CFG="$HOME/.openclaw/agents/life-planner/workspace/data/wechat-reminder.json"
if [ -f "$GLOBAL_CFG" ]; then
    CONFIG_FILE="$GLOBAL_CFG"
else
    CONFIG_FILE="$LOCAL_CFG"
fi
LOG_FILE="$HOME/.openclaw/agents/life-planner/workspace/memory/reminder.log"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
    echo "$1"
}

ensure_config() {
    if [ ! -f "$CONFIG_FILE" ]; then
        mkdir -p "$(dirname "$CONFIG_FILE")"
        # 若本地旧配置存在则迁移为全局首选
        if [ "$CONFIG_FILE" = "$GLOBAL_CFG" ] && [ -f "$LOCAL_CFG" ]; then
            cp "$LOCAL_CFG" "$GLOBAL_CFG" 2>/dev/null || true
        fi
        if [ ! -f "$CONFIG_FILE" ]; then
            cat > "$CONFIG_FILE" <<'EOF'
{
  "enabled": true,
  "mode": "hourly",
  "every_minutes": 60,
  "at_times": [],
  "quiet": { "start": "23:00", "end": "08:00" },
  "message": "指挥官，整点了！该看一眼微信了！",
  "state_key": "focus.reminder_wechat"
}
EOF
        fi
    fi
}

get_json() {
    local path="$1"
    python3 - <<PY 2>/dev/null
import json,sys
cfg=json.load(open("$CONFIG_FILE"))
val=cfg
for p in "$path".split("."):
    if isinstance(val,dict): val=val.get(p,None)
    else: val=None
print('' if val is None else ( 'true' if val is True else 'false' if val is False else json.dumps(val,ensure_ascii=False) if not isinstance(val,str) else val))
PY
}

set_json() {
    local path="$1"
    local value="$2"
    python3 - <<PY 2>/dev/null
import json,sys
cfg=json.load(open("$CONFIG_FILE"))
keys="$path".split(".")
obj=cfg
for k in keys[:-1]:
    obj=obj.setdefault(k,{})
val="$value"
if val=="true": obj[keys[-1]]=True
elif val=="false": obj[keys[-1]]=False
elif val.isdigit(): obj[keys[-1]]=int(val)
else:
    if val.startswith('JSON:'):
        obj[keys[-1]]=json.loads(val[5:])
    else:
        obj[keys[-1]]=val
open("$CONFIG_FILE","w").write(json.dumps(cfg,indent=2,ensure_ascii=False))
print("OK")
PY
}

get_state() {
    local key="$1"
    python3 - <<PY 2>/dev/null
import json
try:
    data=json.load(open("$STATE_FILE"))
    v=data
    for k in "$key".split("."):
        v=v.get(k,None) if isinstance(v,dict) else None
    print('true' if v is True else 'false' if v is False else v)
except:
    print('')
PY
}

to_seconds() {
    local t="$1"
    local h="${t%%:*}"
    local m="${t#*:}"
    printf "%d" $((10#$h * 3600 + 10#$m * 60))
}

in_quiet_hours() {
    local start end now_hm now_s start_s end_s
    start="$(get_json quiet.start)"; end="$(get_json quiet.end)"
    [ -z "$start" ] && start="23:00"
    [ -z "$end" ] && end="08:00"
    now_hm="$(date +%H:%M)"
    now_s=$(to_seconds "$now_hm")
    start_s=$(to_seconds "$start")
    end_s=$(to_seconds "$end")
    if [ $start_s -le $end_s ]; then
        [ $now_s -ge $start_s ] && [ $now_s -lt $end_s ]
        return
    else
        if [ $now_s -ge $start_s ] || [ $now_s -lt $end_s ]; then
            return 0
        fi
        return 1
    fi
}

sleep_until_next_hour() {
    local now_epoch next_epoch
    now_epoch=$(date +%s)
    next_epoch=$(( ( (now_epoch / 3600) + 1 ) * 3600 ))
    sleep $(( next_epoch - now_epoch ))
}

sleep_until_next_time() {
    local list_json next_ts now
    list_json="$(get_json at_times)"
    now=$(date +%s)
    python3 - <<PY
import json,time,datetime
lst=json.loads($list_json) if "$list_json".startswith('[') else []
now=int($now)
def to_ts(hm,base):
    h,m=map(int,hm.split(':'))
    dt=base.replace(hour=h,minute=m,second=0,microsecond=0)
    return int(dt.timestamp())
base=datetime.datetime.fromtimestamp(now)
candidates=[]
for hm in lst:
    try:
        t=to_ts(hm,base)
        if t<=now:
            t=to_ts(hm,base+datetime.timedelta(days=1))
        candidates.append(t)
    except: pass
print(min(candidates)-now if candidates else 60)
PY
}

do_remind_once() {
    if in_quiet_hours; then
        log "静音时段，跳过本次提醒"
        return
    fi
    local msg
    msg="$(get_json message)"
    [ -z "$msg" ] && msg="指挥官，整点了！该看一眼微信了！"
    say "$msg"
    log "发送提醒：$msg"
}

run_loop() {
    ensure_config
    log "启动微信提醒"
    while true; do
        local enabled skey sflag
        enabled="$(get_json enabled)"
        skey="$(get_json state_key)"
        [ -z "$skey" ] && skey="focus.reminder_wechat"
        sflag="$(get_state "$skey")"
        if [ "$enabled" != "true" ] || [ "$sflag" != "true" ]; then
            say "微信提醒已关闭"
            log "检测到关闭状态，停止微信提醒"
            break
        fi
        local mode
        mode="$(get_json mode)"
        case "$mode" in
            hourly|"")
                sleep_until_next_hour
                do_remind_once
                ;;
            interval)
                local mins
                mins="$(get_json every_minutes)"
                [ -z "$mins" ] && mins=60
                sleep $(( mins * 60 ))
                do_remind_once
                ;;
            times)
                local sec
                sec="$(sleep_until_next_time)"
                sleep "$sec"
                do_remind_once
                ;;
            *)
                sleep 3600
                ;;
        esac
    done
}

show_status() {
    ensure_config
    echo "enabled: $(get_json enabled)"
    echo "mode:    $(get_json mode)"
    echo "every:   $(get_json every_minutes) minutes"
    echo "times:   $(get_json at_times)"
    echo "quiet:   $(get_json quiet.start) → $(get_json quiet.end)"
    echo "message: $(get_json message)"
}

case "$1" in
    start|run|"")
        run_loop
        ;;
    status)
        show_status
        ;;
    enable)
        ensure_config
        set_json enabled true
        echo "OK"
        ;;
    disable)
        ensure_config
        set_json enabled false
        echo "OK"
        ;;
    set)
        ensure_config
        case "$2" in
            message)
                shift 2
                set_json message "$*"
                ;;
            mode)
                set_json mode "$3"
                ;;
            every)
                set_json every_minutes "$3"
                ;;
            *)
                echo "用法: $0 set {message|mode|every} ..."
                ;;
        esac
        ;;
    add)
        ensure_config
        if [ "$2" = "time" ]; then
            current="$(get_json at_times)"
            new="$(python3 - <<PY 2>/dev/null
import json
arr=json.loads($current) if "$current".startswith('[') else []
arr.append("$3")
print(json.dumps(arr,ensure_ascii=False))
PY
)"
            set_json at_times "JSON:$new"
            echo "OK"
        else
            echo "用法: $0 add time HH:MM"
        fi
        ;;
    remove)
        ensure_config
        if [ "$2" = "time" ]; then
            current="$(get_json at_times)"
            new="$(python3 - <<PY 2>/dev/null
import json
arr=json.loads($current) if "$current".startswith('[') else []
try:
    arr.remove("$3")
except ValueError:
    pass
print(json.dumps(arr,ensure_ascii=False))
PY
)"
            set_json at_times "JSON:$new"
            echo "OK"
        else
            echo "用法: $0 remove time HH:MM"
        fi
        ;;
    quiet)
        ensure_config
        if [ "$2" = "set" ]; then
            set_json quiet.start "$3"
            set_json quiet.end "$4"
            echo "OK"
        elif [ "$2" = "clear" ]; then
            set_json quiet.start "23:00"
            set_json quiet.end "08:00"
            echo "OK"
        else
            echo "用法: $0 quiet {set START END|clear}"
        fi
        ;;
    *)
        echo "用法:"
        echo "  $0 start|run                 运行提醒循环"
        echo "  $0 status                    查看配置"
        echo "  $0 enable|disable            开关"
        echo "  $0 set message <text>        设置提醒文本"
        echo "  $0 set mode {hourly|interval|times}"
        echo "  $0 set every <minutes>       设置间隔分钟数"
        echo "  $0 add time HH:MM            添加固定时间"
        echo "  $0 remove time HH:MM         移除固定时间"
        echo "  $0 quiet set START END       设置静音时段"
        echo "  $0 quiet clear               恢复默认静音"
        ;;
esac
