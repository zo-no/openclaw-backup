#!/bin/bash

echo "=== Agent 技能安装脚本 ==="
echo "执行时间: $(date)"
echo "安装员: Orion (教官)"
echo ""

echo "1. 为 main Agent (Zona) 安装 afrexai-productivity-system..."
npx clawhub install afrexai-productivity-system --dir ~/.openclaw/agents/main/skills/

echo ""
echo "2. 为 life-planner Agent (Zeno) 安装 productivity..."
npx clawhub install productivity --dir ~/.openclaw/agents/life-planner/skills/

echo ""
echo "3. 为 news-broadcaster Agent (Echo_V2) 安装 news-summary..."
npx clawhub install news-summary --dir ~/.openclaw/agents/news-broadcaster/skills/

echo ""
echo "4. 为 content-publisher Agent (Nova) 安装 content-marketing..."
npx clawhub install content-marketing --dir ~/.openclaw/agents/content-publisher/skills/

echo ""
echo "5. 为 instructor Agent (Orion) 安装 feishu-bridge..."
npx clawhub install feishu-bridge --dir ~/.openclaw/agents/instructor/skills/

echo ""
echo "=== 安装完成 ==="
echo "所有技能安装完毕。请各Agent测试新功能。"

echo ""
echo "技能安装摘要："
echo "Agent                | 技能名称                       | 热度"
echo "---------------------|--------------------------------|------"
echo "main (Zona)         | afrexai-productivity-system    | 3.274"
echo "life-planner (Zeno) | productivity                   | 3.562"
echo "news-broadcaster    | news-summary                   | 3.581"
echo "content-publisher   | content-marketing              | 3.352"
echo "instructor (Orion)  | feishu-bridge                  | 3.567"