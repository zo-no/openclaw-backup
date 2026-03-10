#!/bin/bash
# CEO审批Dashboard部署脚本

set -e  # 遇到错误时退出

echo "🚀 开始部署CEO审批Dashboard..."

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js未安装，请先安装Node.js"
    exit 1
fi

NODE_VERSION=$(node -v)
echo "✅ Node.js版本: $NODE_VERSION"

# 检查npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm未安装"
    exit 1
fi

# 进入项目目录
cd "$(dirname "$0")"

echo "📦 安装依赖..."
npm install

echo "🗄️  初始化数据库..."
if [ -f "approval_dashboard.db" ]; then
    echo "⚠️  数据库已存在，跳过初始化"
else
    npm run init-db
    echo "✅ 数据库初始化完成"
fi

echo "🔧 检查数据库..."
if [ -f "approval_dashboard.db" ]; then
    DB_SIZE=$(du -h approval_dashboard.db | cut -f1)
    echo "✅ 数据库文件: approval_dashboard.db ($DB_SIZE)"
    
    # 检查表是否存在
    if sqlite3 approval_dashboard.db ".tables" | grep -q users; then
        USER_COUNT=$(sqlite3 approval_dashboard.db "SELECT COUNT(*) FROM users")
        DOC_COUNT=$(sqlite3 approval_dashboard.db "SELECT COUNT(*) FROM documents")
        echo "✅ 数据库检查完成: $USER_COUNT 用户, $DOC_COUNT 文档"
    else
        echo "❌ 数据库表未正确创建"
        exit 1
    fi
else
    echo "❌ 数据库文件未创建"
    exit 1
fi

echo "🌐 启动服务器..."
echo "========================================"
echo "   CEO审批Dashboard已准备就绪"
echo "========================================"
echo "   访问地址: http://localhost:3000"
echo "   API地址: http://localhost:3000/api/stats"
echo "   健康检查: http://localhost:3000/api/health"
echo ""
echo "   按 Ctrl+C 停止服务器"
echo "========================================"

# 启动服务器
npm start