#!/bin/bash
# 独立启动心脏复苏器 - 不依赖OpenClaw

# 设置PATH
export PATH="$HOME/.openclaw/bin:$HOME/.openclaw/tools/node-v22.22.0/bin:/opt/homebrew/bin:$PATH"

# 停止旧进程
pkill -f "heart-defibrillator/server.mjs" 2>/dev/null
pkill -f "cloudflared tunnel" 2>/dev/null
sleep 1

cd ~/.openclaw/agents/main/workspace/skills/heart-defibrillator

# 生成token
TOKEN=$(openssl rand -hex 8)
echo "Token: $TOKEN"

# 启动服务器
nohup env PORT=17701 TOKEN=$TOKEN node server.mjs > /tmp/hd.log 2>&1 &
sleep 2

# 启动隧道
nohup cloudflared tunnel --url http://127.0.0.1:17701 > /tmp/hd-tunnel.log 2>&1 &
sleep 10

# 获取URL
URL=$(grep -o 'https://[^ ]*\.trycloudflare\.com' /tmp/hd-tunnel.log | head -1)

echo ""
echo "======================================"
echo "  ⚡ 心脏复苏器已就绪"
echo "======================================"
echo ""
echo "$URL?token=$TOKEN"
echo ""
echo "停止: ./stop.sh"
echo "======================================"
