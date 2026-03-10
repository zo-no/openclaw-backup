#!/bin/bash
# 项目状态检查脚本
# 无论在哪工作，都可以运行此脚本检查项目状态

set -e

echo "🔍 项目状态检查 - $(date '+%Y-%m-%d %H:%M:%S')"
echo "========================================"

# 获取当前工作空间
CURRENT_DIR=$(pwd)
echo "当前目录: $CURRENT_DIR"

# 检查是否在OpenClaw工作空间
if [[ "$CURRENT_DIR" == *".openclaw/agents"* ]]; then
    echo "✅ 在OpenClaw工作空间内"
    AGENT_NAME=$(echo "$CURRENT_DIR" | grep -o "agents/[^/]*" | cut -d'/' -f2)
    echo "Agent: $AGENT_NAME"
fi

# 检查PROJECTS.md文件
if [ -f "PROJECTS.md" ]; then
    echo "✅ PROJECTS.md存在"
    PROJECT_COUNT=$(grep -c "^### " PROJECTS.md 2>/dev/null || echo "0")
    echo "项目数量: $PROJECT_COUNT"
else
    echo "⚠️ PROJECTS.md不存在"
    echo "建议: 从主工作空间复制或创建项目维护文件"
    echo "      cp /Users/kualshown/.openclaw/agents/mozi_e/workspace/PROJECTS.md ."
fi

echo ""
echo "📊 当前维护的项目检查"
echo "----------------------------------------"

# 1. 检查Agent Mission Control
echo "1. Agent Mission Control:"
if [ -d "$HOME/Desktop/agent-mission-control-local" ]; then
    echo "   ✅ 项目目录存在"
    # 检查是否在运行
    if ps aux | grep -q "[n]ode.*server.js.*:3001"; then
        echo "   🟢 服务运行中 (端口: 3001)"
        # 测试API
        if curl -s --max-time 3 http://localhost:3001/api/health > /dev/null 2>&1; then
            echo "   ✅ API可访问"
        else
            echo "   ⚠️ API不可访问"
        fi
    else
        echo "   🔴 服务未运行"
    fi
else
    echo "   🔴 项目目录不存在"
fi

# 2. 检查CEO审批Dashboard
echo ""
echo "2. CEO审批Dashboard:"
if [ -d "projects/dashboard" ] || [ -d "../projects/dashboard" ]; then
    DASHBOARD_DIR="projects/dashboard"
    if [ ! -d "$DASHBOARD_DIR" ]; then
        DASHBOARD_DIR="../projects/dashboard"
    fi
    
    echo "   ✅ 项目目录存在 ($DASHBOARD_DIR)"
    
    # 检查关键文件
    FILES=("approval_dashboard.db" "server.js" "package.json" "deploy.sh")
    for file in "${FILES[@]}"; do
        if [ -f "$DASHBOARD_DIR/$file" ]; then
            echo "   ✅ $file存在"
        else
            echo "   ⚠️ $file缺失"
        fi
    done
else
    echo "   ⚠️ 项目目录不存在（可能需要重新创建）"
fi

# 3. 检查日记系统
echo ""
echo "3. 日记系统:"
SCRIPT_DIR="/Users/kualshown/.openclaw/agents/mozi_e/workspace"
if [ -f "$SCRIPT_DIR/scripts/check_journals.sh" ]; then
    echo "   ✅ 检查脚本存在"
    # 检查日记文件
    DIARY_FILES=$(find "$SCRIPT_DIR" -name "2026-*.md" -type f | wc -l)
    echo "   日记文件数量: $DIARY_FILES"
else
    echo "   ⚠️ 检查脚本不存在"
fi

# 4. 检查项目维护系统
echo ""
echo "4. 项目维护系统:"
if [ -f "$SCRIPT_DIR/scripts/system_api.sh" ]; then
    echo "   ✅ 系统API脚本存在"
    if [ -f "$SCRIPT_DIR/data/projects.json" ]; then
        PROJECTS_JSON=$(cat "$SCRIPT_DIR/data/projects.json" | wc -l)
        echo "   项目数据行数: $PROJECTS_JSON"
    else
        echo "   ⚠️ 项目数据文件不存在"
    fi
else
    echo "   ⚠️ 系统API脚本不存在"
fi

echo ""
echo "🔗 快速链接"
echo "----------------------------------------"
echo "Agent Mission Control: http://localhost:3001"
echo "CEO审批Dashboard: http://localhost:3000 (如果运行)"
echo "项目维护文件: $(pwd)/PROJECTS.md"
echo "主工作空间: /Users/kualshown/.openclaw/agents/mozi_e/workspace"

echo ""
echo "📝 建议操作"
echo "----------------------------------------"
if [ ! -f "PROJECTS.md" ]; then
    echo "1. 创建项目维护文件: touch PROJECTS.md"
    echo "2. 或从主工作空间复制: cp $SCRIPT_DIR/PROJECTS.md ."
fi

# 检查项目状态是否需要更新
if [ -f "PROJECTS.md" ]; then
    LAST_CHECK=$(grep -i "最后检查" PROJECTS.md | head -1 | grep -o "2026-[0-9][0-9]-[0-9][0-9]" || echo "")
    TODAY=$(date '+%Y-%m-%d')
    
    if [ "$LAST_CHECK" != "$TODAY" ]; then
        echo "3. 更新最后检查时间: sed -i '' 's/最后检查:.*/最后检查: $TODAY/' PROJECTS.md"
    fi
fi

echo ""
echo "========================================"
echo "🦫 工程师海狸 - 项目维护完成"
echo "下次被调用时，记得检查项目状态！"