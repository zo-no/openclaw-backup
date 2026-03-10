#!/bin/bash

# 技能分发脚本
# 将技能从中央库分发到各Agent目录

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 中央技能库路径
CENTRAL_SKILLS_DIR="$PWD/skills"

# Agent目录基础路径
AGENTS_BASE="$HOME/.openclaw/agents"

# 技能分发映射
declare -A SKILL_MAP

# main (Zona) - HR主管
SKILL_MAP["main"]="feishu-bridge feishu-card feishu-bitable feishu-doc-manager feishu-messaging"

# instructor (Orion) - 教官
SKILL_MAP["instructor"]="skill-guard web-search-free agent-directory agent-skill-updater"

# life-planner (Zeno) - 生活规划师
SKILL_MAP["life-planner"]="feishu-memory-recall calendar healthcheck"

# news-broadcaster (Echo_V2) - 新闻播报员
SKILL_MAP["news-broadcaster"]="cctv-news-fetcher news-summary ddg-web-search"

# content-publisher (Nova) - 内容发布者
SKILL_MAP["content-publisher"]="academic-writing writing social-media-scheduler"

echo -e "${BLUE}=== 开始技能分发 ===${NC}"
echo "时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo "中央技能库: $CENTRAL_SKILLS_DIR"
echo ""

# 检查中央技能库
if [ ! -d "$CENTRAL_SKILLS_DIR" ]; then
    echo -e "${RED}错误: 中央技能库不存在${NC}"
    exit 1
fi

# 遍历每个Agent
for AGENT in "${!SKILL_MAP[@]}"; do
    AGENT_DIR="$AGENTS_BASE/$AGENT/workspace/skills"
    SKILLS=${SKILL_MAP[$AGENT]}
    
    echo -e "\n${BLUE}处理 Agent: $AGENT${NC}"
    echo "目标目录: $AGENT_DIR"
    echo "分配技能: $SKILLS"
    
    # 创建目标目录（如果不存在）
    mkdir -p "$AGENT_DIR"
    
    # 计数器
    SUCCESS_COUNT=0
    FAIL_COUNT=0
    
    # 分发每个技能
    for SKILL in $SKILLS; do
        SOURCE_DIR="$CENTRAL_SKILLS_DIR/$SKILL"
        
        if [ -d "$SOURCE_DIR" ]; then
            echo -n "  $SKILL: "
            
            # 检查是否已存在
            if [ -d "$AGENT_DIR/$SKILL" ]; then
                echo -e "${YELLOW}已存在，跳过${NC}"
                continue
            fi
            
            # 复制技能
            cp -r "$SOURCE_DIR" "$AGENT_DIR/"
            
            if [ $? -eq 0 ]; then
                echo -e "${GREEN}✓ 成功${NC}"
                SUCCESS_COUNT=$((SUCCESS_COUNT + 1))
            else
                echo -e "${RED}✗ 失败${NC}"
                FAIL_COUNT=$((FAIL_COUNT + 1))
            fi
        else
            echo -e "  $SKILL: ${RED}未找到${NC}"
            FAIL_COUNT=$((FAIL_COUNT + 1))
        fi
    done
    
    echo "  结果: ${GREEN}成功 $SUCCESS_COUNT${NC} | ${RED}失败 $FAIL_COUNT${NC}"
done

echo -e "\n${BLUE}=== 技能分发完成 ===${NC}"
echo "总览:"
for AGENT in "${!SKILL_MAP[@]}"; do
    AGENT_DIR="$AGENTS_BASE/$AGENT/workspace/skills"
    SKILL_COUNT=$(ls -1 "$AGENT_DIR" 2>/dev/null | wc -l | tr -d ' ')
    echo "  $AGENT: $SKILL_COUNT 个技能"
done

# 记录分发日志
echo "$(date '+%Y-%m-%d %H:%M:%S') | 技能分发完成" >> skill-distribution-log.csv

echo -e "\n${GREEN}✅ 所有技能分发完成！${NC}"