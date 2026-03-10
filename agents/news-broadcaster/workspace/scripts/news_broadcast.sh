#!/bin/bash
# 新闻自动化播报脚本
# 功能：采集新闻 -> 去重 -> 格式化 -> 语音播报 -> 推送飞书

cd ~/.openclaw/agents/news-broadcaster/workspace

# 1. 运行新闻采集 (使用 rss-aggregator skill)
echo "$(date): 开始采集新闻..."

# 2. 读取最新新闻文件
NEWS_FILE=$(ls -t ai_news_cron_*.md today_ai_news.md 2>/dev/null | head -1)

if [ -z "$NEWS_FILE" ]; then
    echo "没有找到新闻文件"
    exit 1
fi

echo "使用文件: $NEWS_FILE"

# 3. 提取新闻摘要用于语音播报
# 读取文件前3条新闻的标题
TITLES=$(head -100 "$NEWS_FILE" | grep "^## 新闻" | head -3 | sed 's/^## 新闻[0-9]*：//')

# 4. 格式化语音播报文本
BROADCAST_TEXT="Echo，呼叫船长。最新的AI科技新闻来了。"

while IFS= read -r line; do
    if [ -n "$line" ]; then
        BROADCAST_TEXT="$BROADCAST_TEXT $line。"
    fi
done <<< "$TITLES"

BROADCAST_TEXT="$BROADCAST_TEXT 详细内容和链接，请查看飞书消息。"

echo "播报内容: $BROADCAST_TEXT"

# 5. 语音播报 (使用 say 命令)
say -v "Ting-Ting" "$BROADCAST_TEXT"

echo "$(date): 播报完成"
