# 🚀 提醒系统设计文档

## 🎯 设计原则
1. **简单实用** - 功能聚焦，不复杂
2. **易于维护** - 我们一起维护
3. **可扩展** - 未来可以增加功能

## 📁 系统架构

### 1. 数据存储
```
~/.openclaw/agents/life-planner/workspace/reminders/
├── reminders.json          # 提醒配置文件
├── history/               # 提醒历史记录
│   ├── 2026-03-08.json
│   └── ...
└── logs/                  # 系统日志
    └── reminder-engine.log
```

### 2. 提醒配置文件格式
```json
{
  "version": 1,
  "reminders": [
    {
      "id": "reminder_001",
      "name": "晨间汇报",
      "time": "08:00",
      "content": "指挥官，晨间汇报时间到了！",
      "voice": true,
      "enabled": true,
      "created_at": "2026-03-08T13:15:00Z",
      "updated_at": "2026-03-08T13:15:00Z"
    },
    {
      "id": "reminder_002",
      "name": "微信提醒",
      "time": "every 30 minutes",
      "content": "指挥官，该看一眼微信了！",
      "voice": true,
      "enabled": true,
      "created_at": "2026-03-08T13:15:00Z",
      "updated_at": "2026-03-08T13:15:00Z"
    }
  ]
}
```

### 3. 时间格式支持
- **固定时间**：`"08:00"` - 每天8点
- **间隔时间**：`"every 30 minutes"` - 每30分钟
- **整点时间**：`"hourly"` - 每小时整点
- **相对时间**：`"after meal"` - 饭后（未来扩展）

## 🛠️ 核心组件

### 1. 提醒引擎主脚本 `reminder-engine.sh`
```
功能：
- 启动/停止引擎
- 添加/修改/删除提醒
- 查看提醒状态
- 触发提醒
```

### 2. 后台守护进程 `reminder-daemon.sh`
```
功能：
- 每分钟检查一次时间
- 判断是否需要触发提醒
- 记录触发历史
- 管理提醒状态
```

### 3. 命令行接口
```
命令格式：
reminder <command> [arguments]

可用命令：
- add <time> <content>      # 添加提醒
- list                      # 查看所有提醒
- edit <id> <time> <content> # 修改提醒
- delete <id>               # 删除提醒
- enable <id>               # 启用提醒
- disable <id>              # 禁用提醒
- status                    # 查看引擎状态
- logs                      # 查看日志
```

## 🔧 详细设计

### 1. 提醒触发逻辑
```bash
# 每分钟检查一次
while true; do
    current_time=$(date +%H:%M)
    
    # 检查每个提醒
    for reminder in $(cat reminders.json | ...); do
        if [ "$reminder_time" = "$current_time" ] && [ "$reminder_enabled" = "true" ]; then
            # 触发提醒
            say "$reminder_content"
            # 记录历史
            log_trigger "$reminder_id"
        fi
    done
    
    sleep 60  # 等待1分钟
done
```

### 2. 间隔时间处理
```bash
# 处理 "every 30 minutes" 格式
if [[ "$time" == "every "*" minutes" ]]; then
    minutes=$(echo "$time" | sed 's/every \(.*\) minutes/\1/')
    # 记录上次触发时间，计算下次触发
fi
```

### 3. 错误处理
- 无效的时间格式
- 重复的提醒
- 文件权限问题
- say命令失败

## 📋 使用流程

### 1. 初始设置
```bash
# 启动提醒引擎
reminder-engine start
```

### 2. 日常使用
```bash
# 添加晨间汇报提醒
reminder add "08:00" "指挥官，晨间汇报时间到了！"

# 添加每30分钟微信提醒
reminder add "every 30 minutes" "指挥官，该看一眼微信了！"

# 查看所有提醒
reminder list

# 修改提醒时间
reminder edit reminder_001 "09:00" "新的汇报时间"

# 删除提醒
reminder delete reminder_002
```

### 3. 维护
```bash
# 查看引擎状态
reminder status

# 查看日志
reminder logs

# 停止引擎
reminder stop
```

## 🔄 协作维护

### 1. 我负责
- 添加/修改提醒规则
- 监控提醒执行情况
- 根据反馈调整提醒

### 2. 你负责
- 查看提醒列表
- 提供反馈（太频繁/不够/内容不合适）
- 建议新的提醒

### 3. 工程师负责
- 实现引擎核心功能
- 修复技术问题
- 性能优化

## 🚀 开发计划

### 阶段1：基础功能（MVP）
- [ ] 基本提醒存储
- [ ] 固定时间触发
- [ ] 简单命令行接口

### 阶段2：增强功能
- [ ] 间隔时间支持
- [ ] 提醒历史记录
- [ ] 更好的日志系统

### 阶段3：高级功能
- [ ] 状态感知（空闲/工作/休息）
- [ ] 时间感知（白天/晚上）
- [ ] 智能提醒（基于用户状态）

## 📊 验收标准

1. ✅ 我可以创建提醒
2. ✅ 提醒按时触发
3. ✅ 我可以修改提醒
4. ✅ 我可以查看提醒列表
5. ✅ 我们一起维护

---

这个设计怎么样？需要调整什么？