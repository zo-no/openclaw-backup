#!/bin/bash
# 日记系统检查脚本
# 用于检查所有Agent的日记状态

echo "=== Agent日记系统检查报告 ==="
echo "检查时间: $(date)"
echo ""

AGENTS_DIR="/Users/kualshown/.openclaw/agents"
AGENTS=("main" "content-publisher" "life-planner" "news-broadcaster" "quant" "instructor" "product-manager" "mozi_e")

for agent in "${AGENTS[@]}"; do
    memory_dir="$AGENTS_DIR/$agent/workspace/memory"
    
    if [ -d "$memory_dir" ]; then
        # 检查是否有今天的日记
        today_file="$memory_dir/$(date +%Y-%m-%d).md"
        if [ -f "$today_file" ]; then
            echo "✅ $agent: 有今日日记"
        else
            echo "⚠️  $agent: 无今日日记"
        fi
        
        # 统计日记文件数量
        file_count=$(find "$memory_dir" -name "*.md" -type f | wc -l)
        echo "   日记文件数: $file_count"
    else
        echo "❌ $agent: 无memory目录"
    fi
    echo ""
done

echo "=== 检查完成 ==="