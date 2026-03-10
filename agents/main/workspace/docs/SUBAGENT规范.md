# 🐱 Zona Subagent 使用规范

> 基于三万经验 + 我们的实际情况
> 创建日期：2026-03-07

---

## 1. Subagent 命名规范

```
格式：[类型]-[功能]-[序号]
示例：
- data-collector-001   # 数据采集
- writer-article-001   # 写作
- researcher-news-001  # 研究
```

## 2. 任务拆分原则

| 任务类型 | 拆分方式 |
|----------|----------|
| >30分钟工作量 | 必须拆 |
| >100条数据 | 必须并行 |
| 多步骤流程 | 用subagent架构 |

## 3. 必设参数

```python
# 每次spawn必须指定：
{
  "label": "xxx-001",          # 唯一标签
  "timeoutSeconds": 600,        # 超时限制（10分钟）
  "cleanup": "delete",          # 结束后删除
}
```

## 4. 状态同步

- 用中央状态表记录每个子任务进度
- spawn时传参要完整，别让子agent猜

## 5. 僵尸Session处理

```bash
# 定期检查
subagents list

# 杀掉超时/僵尸session
subagents kill <session-id>
```

## 6. 模型分工

| 任务 | 推荐模型 |
|------|----------|
| 决策/创意 | 贵模型 (DeepSeek V3) |
| 批量采集 | 便宜模型 (GLM5) |
| 格式输出 | 代码能力强的稳定模型 |

---

## 习惯：每次回答历史问题前，先搜记忆

```bash
memory_search(query="相关关键词")
```
