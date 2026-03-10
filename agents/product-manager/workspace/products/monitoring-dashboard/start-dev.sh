#!/bin/bash

# 监控面板开发启动脚本
# 作者：观微 🐨🚀

echo "🐨🚀 启动监控面板开发环境..."

# 检查是否安装了Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装Node.js"
    exit 1
fi

# 检查Node.js版本
NODE_VERSION=$(node --version | cut -d'v' -f2)
MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1)

if [ $MAJOR_VERSION -lt 18 ]; then
    echo "⚠️  检测到Node.js版本: v$NODE_VERSION"
    echo "推荐使用Node.js 18+版本"
    read -p "是否继续？(y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 设置颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}监控面板开发环境启动${NC}"
echo -e "${BLUE}========================================${NC}"

# 创建日志目录
mkdir -p logs

# 函数：检查并安装依赖
check_and_install_deps() {
    local dir=$1
    local name=$2
    
    echo -e "${YELLOW}检查 $name 依赖...${NC}"
    
    if [ ! -d "$dir/node_modules" ]; then
        echo -e "${YELLOW}安装 $name 依赖...${NC}"
        cd "$dir" && npm install
        if [ $? -ne 0 ]; then
            echo -e "${RED}❌ $name 依赖安装失败${NC}"
            exit 1
        fi
        echo -e "${GREEN}✅ $name 依赖安装完成${NC}"
    else
        echo -e "${GREEN}✅ $name 依赖已安装${NC}"
    fi
}

# 检查后端依赖
check_and_install_deps "backend" "后端"

# 检查前端依赖
check_and_install_deps "frontend" "前端"

# 检查后端环境变量
if [ ! -f "backend/.env" ]; then
    echo -e "${YELLOW}创建后端环境变量文件...${NC}"
    cp backend/.env.example backend/.env
    
    # 生成随机API密钥
    API_KEY=$(openssl rand -hex 32 2>/dev/null || echo "dev-api-key-$(date +%s)")
    sed -i '' "s/your-secret-api-key-here/$API_KEY/" backend/.env 2>/dev/null || \
    sed -i "s/your-secret-api-key-here/$API_KEY/" backend/.env
    
    echo -e "${GREEN}✅ 后端环境变量文件已创建${NC}"
    echo -e "${YELLOW}生成的API密钥: $API_KEY${NC}"
    echo -e "${YELLOW}请将API密钥添加到前端配置中${NC}"
fi

# 启动后端服务
echo -e "${BLUE}启动后端服务...${NC}"
cd backend
npm run dev &
BACKEND_PID=$!
echo -e "${GREEN}✅ 后端服务已启动 (PID: $BACKEND_PID)${NC}"

# 等待后端启动
echo -e "${YELLOW}等待后端服务启动...${NC}"
sleep 5

# 检查后端是否正常运行
if curl -s http://localhost:3001/health > /dev/null; then
    echo -e "${GREEN}✅ 后端服务运行正常${NC}"
else
    echo -e "${RED}❌ 后端服务启动失败${NC}"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# 启动前端服务
echo -e "${BLUE}启动前端服务...${NC}"
cd ../frontend
npm run dev &
FRONTEND_PID=$!
echo -e "${GREEN}✅ 前端服务已启动 (PID: $FRONTEND_PID)${NC}"

# 等待前端启动
echo -e "${YELLOW}等待前端服务启动...${NC}"
sleep 5

# 显示启动信息
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}🎉 监控面板开发环境启动完成！${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "${YELLOW}前端地址: ${GREEN}http://localhost:3000${NC}"
echo -e "${YELLOW}后端API: ${GREEN}http://localhost:3001${NC}"
echo -e "${YELLOW}健康检查: ${GREEN}http://localhost:3001/health${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "${YELLOW}监控日志:${NC}"
echo -e "  tail -f backend/logs/combined.log"
echo -e "${YELLOW}错误日志:${NC}"
echo -e "  tail -f backend/logs/error.log"
echo -e "${BLUE}========================================${NC}"

# 创建停止脚本
cat > stop-dev.sh << 'EOF'
#!/bin/bash
echo "🐨🚀 停止监控面板开发环境..."
pkill -f "npm run dev"
pkill -f "node.*monitoring"
echo "✅ 开发环境已停止"
EOF
chmod +x stop-dev.sh

echo -e "${YELLOW}使用以下命令停止开发环境:${NC}"
echo -e "  ${GREEN}./stop-dev.sh${NC}"

# 保持脚本运行，等待Ctrl+C
trap 'echo -e "\n${YELLOW}正在停止服务...${NC}"; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT

echo -e "\n${YELLOW}按 Ctrl+C 停止所有服务${NC}"
echo -e "${BLUE}========================================${NC}"

# 显示实时日志
tail -f backend/logs/combined.log 2>/dev/null &

# 等待
wait