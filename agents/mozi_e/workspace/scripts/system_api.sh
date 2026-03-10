#!/bin/bash
# 系统状态API - 简洁版
# 其他Agent可以通过这个脚本来获取系统状态

ACTION="${1:-status}"

case "$ACTION" in
    "status")
        # 显示系统状态
        STATUS_FILE="/Users/kualshown/.openclaw/agents/mozi_e/workspace/data/system_status.json"
        if [ -f "$STATUS_FILE" ]; then
            echo "🔄 系统状态"
            echo "=========="
            jq -r '.system_status | "维护模式: \(.maintenance_mode)\n最后检查: \(.last_health_check)\n活跃Agent: \(.active_agents)\n系统负载: \(.system_load)"' "$STATUS_FILE"
            
            echo ""
            echo "📢 通知"
            echo "======"
            jq -r '.notifications[] | "\(.type): \(.message) (\(.timestamp))"' "$STATUS_FILE" | head -5
        else
            echo "系统状态文件未找到"
        fi
        ;;
        
    "projects")
        # 显示项目状态
        /Users/kualshown/.openclaw/agents/mozi_e/workspace/scripts/project_status.sh
        ;;
        
    "journals")
        # 检查日记状态
        /Users/kualshown/.openclaw/agents/mozi_e/workspace/scripts/check_journals.sh
        ;;
        
    "help")
        echo "可用命令:"
        echo "  status    - 显示系统状态"
        echo "  projects  - 显示项目状态"
        echo "  journals  - 检查日记状态"
        echo "  help      - 显示帮助"
        ;;
        
    *)
        echo "未知命令: $ACTION"
        echo "使用: $0 [status|projects|journals|help]"
        ;;
esac