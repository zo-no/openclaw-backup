# 新闻播报员架构设计 (更新版)

## 整体架构

```
news-broadcaster (我)
    │
    ├── Skill (能力) - 我直接调用
    │   ├── 消息发送
    │   ├── 文件读写
    │   └── web_fetch
    │
    └── Subagent (下属) - 通过sessions_spawn创建
        └── web-researcher (按需创建)
```

## Skill vs Subagent 设计原则

### Skill（能力）
- 我直接调用，无需等待
- 简单、明确的任务
- 例如：发消息、读文件、天气查询

### Subagent（子Agent/下属）
- 使用 `sessions_spawn` 创建
- 独立执行复杂任务
- 需要理解上下文和多步骤操作
- 完成后向我汇报

## 正确创建子Agent的方式

```python
# 使用 sessions_spawn 创建子Agent
sessions_spawn(
    task: """你是一个专业的网络信息收集专家...
    """,
    label: "web-researcher",
    mode: "run",  # 或 "session"
    runtime: "subagent"
)
```

## 管理命令

```bash
# 查看所有子Agent
/subagents list

# 发送消息
/subagents send <id> "消息"

# 指导调整
/subagents steer <id> "方向"

# 终止
/subagents kill <id>
```

## 当前状态

- ✅ 定时任务修复成功
- ⏳ 子Agent需要时创建
- 📝 架构设计完成
