# VOICE_ALARM - 极简语音闹钟 Skill 设计（Mac mini | OpenClaw 基础能力）

## 1. 背景与目标
- 为 OpenClaw 提供“开箱即用”的本地语音闹钟，专为 macOS（Mac mini）。
- 用户与 Agent 只需要维护一个 JSON 配置即可完成“何时说、说什么”的定时播报。
- Skill 命令提供最小化接口：配置、运行、立即播报。
- 先做极小 MVP，后续再扩展（定点时刻、模板变量、Agent 内容、Web 页）。

## 2. 作用范围（MVP）
- 支持两种时间模式：
  - hourly：整点播报
  - interval：每 N 分钟播报
- 支持固定文本播报（message）。
- 支持静音时段（默认 23:00→08:00）。
- 支持立即播报（不改配置）。
- 不含 Web 页与 Agent 生成内容（作为二期扩展）。

## 3. 文件布局（建议）
- 脚本（可执行）：`~/.openclaw/workspace/skills/voice-alarm/bin/voice-alarm`
- 配置（单文件）：`~/.openclaw/voice-alarm.json`
- 日志：`~/.openclaw/voice-alarm.log`
- 说明：`~/.openclaw/workspace/skills/voice-alarm/SKILL.md`

说明：当前仓库中已有演示脚本与结构，可在集成到 OpenClaw 主仓库时按以上布局落位。

## 4. 配置文件（单 JSON）
路径：`~/.openclaw/voice-alarm.json`

示例：
```json
{
  "enabled": true,
  "mode": "hourly",
  "every_minutes": 60,
  "message": "指挥官，整点了！",
  "quiet": { "start": "23:00", "end": "08:00" }
}
```

字段说明：
- enabled：是否启用技能（true/false）。
- mode：时间模式，"hourly" 或 "interval"。
- every_minutes：间隔分钟数，仅在 mode="interval" 时使用。
- message：要播报的固定文本。
- quiet.start / quiet.end：静音时段，处于该区间内跳过播报（仅记录日志）。

默认值：
- enabled=true，mode="hourly"，every_minutes=60，message="It's time!"，
  quiet: 23:00→08:00。

## 5. 命令接口（CLI）
以 `voice-alarm` 为例（Skill 可执行）：
- `voice-alarm start|run`：读取配置并进入调度循环。
- `voice-alarm status`：显示当前配置（enabled/mode/every/message/quiet）。
- `voice-alarm enable` / `voice-alarm disable`：开/关技能。
- `voice-alarm set message <text>`：更新 message。
- `voice-alarm set mode {hourly|interval}`：切换时间模式。
- `voice-alarm set every <minutes>`：设置间隔分钟。
- `voice-alarm speak "<text>"`：立即播报一次（不修改配置）。
- `voice-alarm test`：按当前配置播报一次（不进入循环）。

设计原则：
- 所有配置更改都直接写入同一个 JSON 文件，确保**单一事实来源**。
- 立即播报与测试不改变配置，方便联调与临时播报。

## 6. 调度与静音
- hourly：
  - 计算当前时间到下一整点秒数，sleep 到整点后执行，避免分钟轮询抖动。
- interval：
  - `sleep (every_minutes * 60)` 后执行一次。
- 静音策略：
  - 触发前判断当前是否落在静音窗口内，若是则跳过播报并记录日志（可见性）。

## 7. 播报实现（macOS say）
- 优先使用 macOS `say`：
  - `say "$message"`。
  - 二期可加入 voice/rate/volume 参数。
- 若系统不可用 `say`，降级 `echo` 并记录警告日志（保障可见输出）。

## 8. 日志与可观测性
- 路径：`~/.openclaw/voice-alarm.log`
- 记录内容：
  - 启动/停止、每次触发成功、静音跳过、错误与降级信息。
- `status` 命令用于快速查看配置现状。

## 9. 运行方式
- 手动：`voice-alarm start`（常驻）。
- 与 OpenClaw 集成（可选）：
  - HEARTBEAT 启动检测，若未运行则拉起。
  - 或用系统层面自启（登录项/launchd），不改变 Skill 本身。

## 10. MVP 范围与验收
MVP 包含：
- JSON 配置读写（单文件）。
- hourly/interval 两种调度。
- 静音窗口。
- speak/test/enable/disable/set/status 子命令。
- 日志记录（触发与静音跳过）。

验收要点：
- 修改 JSON 或用 set 命令后，生效可见。
- hourly 能在整点播报；interval 能按分钟间隔播报。
- 静音内不播报，但日志可见“跳过”记录。
- speak 与 test 正常工作。

## 11. 二期扩展（按需）
- times：`["09:00","14:00","20:00"]` 定点时刻数组。
- message_file：从文件读取播报文本（优先级高于 message）。
- 模板变量：`{time}/{date}/{weekday}`。
- Agent 内容：在 JSON 中加入 `source="agent"` 与参数（超时/重试/降级）。
- 极小 Web 页面：本地静态页 + 极简 API（增删改查 + 测试）。
- 与 state-manager 联动：根据 idle/work/pomodoro 自动调整模式。

## 12. 风险与权衡
- 长驻进程：MVP 采用脚本自调度，简单可靠；后续可由 OpenClaw 统一守护纳管。
- say 依赖：macOS 原生，若不存在则降级 echo。
- 单 JSON：简单直观，但多人改动需注意覆盖；可加写入锁（后续优化）。

## 13. 落地步骤（建议）
1) 在目标环境放置可执行脚本（voice-alarm）与默认 JSON。  
2) 运行 `voice-alarm status` 确认配置，`voice-alarm test` 验证播报。  
3) 运行 `voice-alarm start` 常驻。  
4) 如需在 OpenClaw 初装时即生效，写入安装流程：拷贝脚本、生成默认 JSON、首次拉起。  

——  
以上为“极简版语音闹钟 Skill”设计。确认无误后，将据此实现脚本与 SKILL.md，并准备默认 JSON 与日志位置，作为 OpenClaw 的基础能力随发行包分发。 

