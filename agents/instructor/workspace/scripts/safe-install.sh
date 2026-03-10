#!/bin/bash

# 安全安装脚本 - 使用skill-guard检查技能安全性
# 用法: ./safe-install.sh <skill-name>

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 参数检查
if [ $# -eq 0 ]; then
    echo -e "${RED}错误: 请提供技能名称${NC}"
    echo "用法: $0 <skill-name> [--version <version>] [--force]"
    exit 1
fi

SKILL_NAME="$1"
VERSION=""
FORCE=""

# 解析参数
shift
while [[ $# -gt 0 ]]; do
    case $1 in
        --version)
            VERSION="$2"
            shift 2
            ;;
        --force)
            FORCE="--force"
            shift
            ;;
        *)
            echo -e "${YELLOW}警告: 未知参数 '$1'${NC}"
            shift
            ;;
    esac
done

echo -e "${BLUE}=== 开始安全安装: $SKILL_NAME ===${NC}"
echo "时间: $(date '+%Y-%m-%d %H:%M:%S')"

# 1. 检查skill-guard是否存在
echo -e "\n${BLUE}[1/5] 检查安全工具...${NC}"
if [ ! -f "skills/skill-guard/scripts/safe-install.sh" ]; then
    echo -e "${YELLOW}警告: skill-guard脚本未找到，将使用标准安装${NC}"
    SAFE_MODE=false
else
    SAFE_MODE=true
    echo -e "${GREEN}✓ 找到skill-guard安全工具${NC}"
fi

# 2. 检查技能是否已安装
echo -e "\n${BLUE}[2/5] 检查技能状态...${NC}"
if clawhub list | grep -q "^$SKILL_NAME\s"; then
    CURRENT_VERSION=$(clawhub list | grep "^$SKILL_NAME\s" | awk '{print $2}')
    echo -e "${YELLOW}⚠️  技能已安装 (版本: $CURRENT_VERSION)${NC}"
    
    if [ -z "$FORCE" ]; then
        echo -e "${YELLOW}请使用 --force 参数覆盖安装${NC}"
        exit 1
    else
        echo -e "${GREEN}✓ 使用强制覆盖模式${NC}"
    fi
else
    echo -e "${GREEN}✓ 技能未安装，准备安装${NC}"
fi

# 3. 搜索技能信息
echo -e "\n${BLUE}[3/5] 搜索技能信息...${NC}"
if [ -n "$VERSION" ]; then
    echo "搜索技能: $SKILL_NAME (版本: $VERSION)"
    SEARCH_CMD="clawhub search $SKILL_NAME --limit 1"
else
    echo "搜索技能: $SKILL_NAME"
    SEARCH_CMD="clawhub search $SKILL_NAME --limit 1"
fi

SEARCH_RESULT=$(eval $SEARCH_CMD 2>/dev/null || true)
if [ -z "$SEARCH_RESULT" ] || echo "$SEARCH_RESULT" | grep -q "Rate limit exceeded"; then
    echo -e "${YELLOW}⚠️  搜索受限，跳过安全检查${NC}"
    SAFE_MODE=false
else
    echo -e "${GREEN}✓ 找到技能信息${NC}"
    echo "$SEARCH_RESULT"
fi

# 4. 安全安装或标准安装
echo -e "\n${BLUE}[4/5] 执行安装...${NC}"
if [ "$SAFE_MODE" = true ]; then
    echo -e "${GREEN}使用安全安装模式${NC}"
    
    # 构建安装命令
    INSTALL_CMD="skills/skill-guard/scripts/safe-install.sh $SKILL_NAME"
    if [ -n "$VERSION" ]; then
        INSTALL_CMD="$INSTALL_CMD --version $VERSION"
    fi
    if [ -n "$FORCE" ]; then
        INSTALL_CMD="$INSTALL_CMD --force"
    fi
    
    echo "执行: $INSTALL_CMD"
    eval $INSTALL_CMD
    INSTALL_STATUS=$?
else
    echo -e "${YELLOW}使用标准安装模式${NC}"
    
    # 构建安装命令
    INSTALL_CMD="clawhub install $SKILL_NAME"
    if [ -n "$VERSION" ]; then
        INSTALL_CMD="$INSTALL_CMD --version $VERSION"
    fi
    if [ -n "$FORCE" ]; then
        INSTALL_CMD="$INSTALL_CMD --force"
    fi
    
    echo "执行: $INSTALL_CMD"
    eval $INSTALL_CMD
    INSTALL_STATUS=$?
fi

# 5. 验证安装
echo -e "\n${BLUE}[5/5] 验证安装...${NC}"
if [ $INSTALL_STATUS -eq 0 ]; then
    if clawhub list | grep -q "^$SKILL_NAME\s"; then
        NEW_VERSION=$(clawhub list | grep "^$SKILL_NAME\s" | awk '{print $2}')
        echo -e "${GREEN}✅ 安装成功!${NC}"
        echo -e "技能: $SKILL_NAME"
        echo -e "版本: $NEW_VERSION"
        echo -e "安装时间: $(date '+%Y-%m-%d %H:%M:%S')"
        
        # 记录安装日志
        echo "$(date '+%Y-%m-%d %H:%M:%S') | $SKILL_NAME | $NEW_VERSION | $INSTALL_STATUS" >> skill-install-log.csv
    else
        echo -e "${YELLOW}⚠️  安装完成但未在列表中检测到${NC}"
        INSTALL_STATUS=1
    fi
else
    echo -e "${RED}❌ 安装失败 (退出码: $INSTALL_STATUS)${NC}"
fi

echo -e "\n${BLUE}=== 安装完成 ===${NC}"
exit $INSTALL_STATUS