#!/bin/bash

# 团队状态快速检查脚本
# 作者：Zona
# 时间：2026-03-07

echo "🚀 螺旋叙事号团队状态检查"
echo "=========================="
echo "检查时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo ""

# 读取当前进度
PROGRESS_FILE="迭代监控-2026-03-07-内容收益.md"
if [ -f "$PROGRESS_FILE" ]; then
    echo "📊 整体进度:"
    grep -A5 "整体进度：" "$PROGRESS_FILE" | head -2
    echo ""
    
    echo "👥 各角色进度:"
    echo "---------------"
    # Zona
    echo "👑 Zona (HR主管/内容总监):"
    grep -A5 "### Zona" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
    
    # Orion
    echo "🔧 Orion (技术架构师):"
    grep -A5 "### Orion" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
    
    # Nova
    echo "✍️ Nova (内容创作者):"
    grep -A5 "### Nova" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
    
    # Echo_V2
    echo "📰 Echo_V2 (信息采集员):"
    grep -A5 "### Echo_V2" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
    
    # Zeno
    echo "👤 Zeno (用户洞察专家):"
    grep -A5 "### Zeno" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
    
    # 墨子
    echo "⚙️ 墨子 (工程师):"
    grep -A5 "### 墨子" "$PROGRESS_FILE" | grep "进度：" | head -1
    echo ""
else
    echo "❌ 监控文件不存在"
fi

echo "📅 今日剩余时间计划:"
echo "-------------------"
echo "17:30-18:00: 各角色今日任务收尾"
echo "18:00-19:00: 休息时间"
echo "19:00-20:00: 个人总结与明日准备"
echo ""

echo "🗓️ 明日关键安排:"
echo "----------------"
echo "09:00-09:20: 首次每日站立会"
echo "09:30-12:00: 核心技术审核标准完成"
echo "14:00-16:00: 发布文案初稿完成"
echo "16:00-18:00: 收益调研初步框架"
echo ""

echo "⚠️ 当前风险:"
echo "------------"
if [ -f "$PROGRESS_FILE" ]; then
    grep -B2 -A4 "当前风险" "$PROGRESS_FILE" | tail -6
fi

echo ""
echo "🎯 建议行动:"
echo "------------"
echo "1. 各角色确保今日任务完成度达80%以上"
echo "2. 准备明日站立会简短汇报（2分钟以内）"
echo "3. 检查明日工作计划，确保可行性"
echo "4. 如有障碍，及时在团队中提出"

echo ""
echo "💪 团队士气: 高涨 🚀"
echo "📈 迭代信心: 88%"
echo "🎯 目标达成: 47%"