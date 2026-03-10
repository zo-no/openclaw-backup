#!/bin/bash
# 项目状态检查脚本 - 简洁版

PROJECTS_FILE="/Users/kualshown/.openclaw/agents/mozi_e/workspace/data/projects.json"

echo "📊 项目状态快照"
echo "时间: $(date '+%Y-%m-%d %H:%M')"
echo ""

# 读取JSON并显示状态
if [ -f "$PROJECTS_FILE" ]; then
    # 日记系统状态
    echo "📔 日记系统:"
    jq -r '.projects.journal_system.status' "$PROJECTS_FILE" | while read status; do
        echo "   状态: $status"
    done
    
    echo "   Agent状态:"
    jq -r '.projects.journal_system.agents | to_entries[] | "    \(.key): \(.value.status) (最后记录: \(.value.last_entry))"' "$PROJECTS_FILE"
    
    echo ""
    
    # 技能学习状态
    echo "🎓 技能学习:"
    jq -r '.projects.skill_learning.status' "$PROJECTS_FILE" | while read status; do
        echo "   状态: $status"
    done
    
    skill_count=$(jq '.projects.skill_learning.skills_learned | length' "$PROJECTS_FILE")
    echo "   已学技能数: $skill_count"
    
    echo ""
    
    # 其他项目
    echo "🛠️  其他项目:"
    jq -r '.projects | to_entries[] | select(.key != "journal_system" and .key != "skill_learning") | "   \(.key): \(.value.status)"' "$PROJECTS_FILE"
    
else
    echo "❌ 项目文件不存在"
fi

echo ""
echo "🔧 维护者: mozi_e (工程师海狸)"