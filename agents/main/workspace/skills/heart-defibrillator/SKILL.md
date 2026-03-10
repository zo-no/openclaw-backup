---
name: heart-defibrillator
description: 心脏复苏器 - 远程执行 openclaw 修复命令。当用户说"心脏复苏"、"启动复苏器"、"openclaw 远程修复"时触发。这是一个独立服务，不依赖 OpenClaw 运行。
argument-hint: "[start|stop]"
allowed-tools: Bash
---

## 🚀 快速启动（推荐）

### 独立启动（不依赖 OpenClaw）

当 OpenClaw 无法使用时，使用独立启动脚本：

```bash
bash ~/.openclaw/agents/main/workspace/skills/heart-defibrillator/start-independent.sh
```

启动成功后会显示访问链接，如：
```
https://xxx.trycloudflare.com?token=xxx
```

### 停止服务

```bash
bash ~/.openclaw/agents/main/workspace/skills/heart-defibrillator/stop.sh
```

---

## 📋 详细说明

### 为什么需要独立启动？

心脏复苏器是用来修复 OpenClaw 的，所以它必须独立于 OpenClaw 运行。当 OpenClaw 本身出问题无法使用时，你仍然需要能够启动心脏复苏器来修复它。

### 依赖要求

| 依赖 | 安装方式 |
|------|----------|
| cloudflared | `brew install cloudflared` |
| node | `~/.openclaw/tools/node-v22.22.0/bin/node` |

### 启动流程

1. **独立脚本方式**（推荐）：
   ```bash
   bash ~/.openclaw/agents/main/workspace/skills/heart-defibrillator/start-independent.sh
   ```

2. **手动方式**：
   ```bash
   export PATH="$HOME/.openclaw/bin:$HOME/.openclaw/tools/node-v22.22.0/bin:$PATH"
   cd ~/.openclaw/agents/main/workspace/skills/heart-defibrillator
   TOKEN=$(openssl rand -hex 8)
   nohup env PORT=17701 TOKEN=$TOKEN node server.mjs > /tmp/hd.log 2>&1 &
   nohup cloudflared tunnel --url http://127.0.0.1:17701 > /tmp/hd-tunnel.log 2>&1 &
   sleep 10
   grep -o 'https://[^ ]*\.trycloudflare\.com' /tmp/hd-tunnel.log | head -1
   ```

### 使用方式

1. 打开显示的链接（需要 token 验证）
2. 在网页输入框中输入命令
3. 点击执行

### 预设命令

| 命令 | 说明 |
|------|------|
| `openclaw doctor` | 诊断检查 |
| `openclaw doctor --fix` | 自动修复 |
| `openclaw doctor --repair` | 修复（不询问） |
| `openclaw gateway status` | 网关状态 |
| `openclaw gateway start` | 启动网关 |
| `openclaw gateway restart` | 重启网关 |
| `openclaw gateway stop` | 停止网关 |
| `openclaw health` | 健康检查 |
| `openclaw status` | 状态检查 |
| `openclaw logs --tail 50` | 查看日志 |
| `openclaw update check` | 检查更新 |

---

## ⚠️ 重要说明

### PATH 问题

服务器执行命令时需要能找到 `openclaw`，所以必须设置 PATH：
```bash
export PATH="$HOME/.openclaw/bin:$HOME/.openclaw/tools/node-v22.22.0/bin:$PATH"
```

`start-independent.sh` 脚本已经自动处理了这个问题。

### 日志位置

- 服务器日志：`/tmp/hd.log`
- 隧道日志：`/tmp/hd-tunnel.log`
