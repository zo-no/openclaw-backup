#!/bin/bash
# 产品需求提交脚本
# 用法: ./submit-request.sh "需求标题" "提交者" "优先级"

set -e

# 参数检查
if [ $# -lt 3 ]; then
    echo "用法: $0 \"需求标题\" \"提交者\" \"优先级(high/medium/low)\""
    exit 1
fi

TITLE="$1"
SUBMITTER="$2"
PRIORITY="$3"

# 生成需求ID
REQUEST_ID=$(date +"%Y%m%d%H%M%S")
DATE=$(date +"%Y-%m-%d")
TIME=$(date +"%H:%M")

# 优先级映射
case $PRIORITY in
    high|高|🔴)
        PRIORITY_EMOJI="🔴"
        PRIORITY_TEXT="高"
        ;;
    medium|中|🟡)
        PRIORITY_EMOJI="🟡"
        PRIORITY_TEXT="中"
        ;;
    low|低|🟢)
        PRIORITY_EMOJI="🟢"
        PRIORITY_TEXT="低"
        ;;
    *)
        PRIORITY_EMOJI="🟡"
        PRIORITY_TEXT="中"
        ;;
esac

# 创建需求文件
REQUEST_FILE="products/requests/${DATE}-${REQUEST_ID}.md"

cat > "$REQUEST_FILE" << EOF
# 产品需求文档

## 基本信息
- **需求标题**: ${TITLE}
- **需求ID**: PRD-${REQUEST_ID}
- **提交Agent**: ${SUBMITTER}
- **提交时间**: ${DATE} ${TIME}
- **优先级**: ${PRIORITY_EMOJI} ${PRIORITY_TEXT}
- **状态**: 🟡 待评审

## 需求概述
**一句话描述**: [请在此处填写]

**背景说明**: [请在此处填写]

**用户画像**: 
View 1: [主要用户]
View 2: [次要用户]

## 详细需求
### 功能描述
[请在此处填写]

### 用户场景
**场景1**: [典型使用场景]

### 界面设计建议
[请在此处填写]

### 技术考虑
[请在此处填写]

## 验收标准
### 功能验收
- [ ] 标准1
- [ ] 标准2

### 用户体验验收
- [ ] UI/UX验收点1

## 数据指标
### 成功指标
- 指标1

## 依赖关系
### 前置依赖
- [ ] 依赖项1

## 风险与缓解
### 技术风险
1. [风险描述] - [缓解措施]

## 资源需求
### 开发资源
- 预计工作量: [人天]

---

**请填写以上内容，完成后通知产品官(观微)进行评审**
EOF

echo "✅ 需求已提交!"
echo "📁 文件: ${REQUEST_FILE}"
echo "📋 需求ID: PRD-${REQUEST_ID}"
echo "⏰ 提交时间: ${DATE} ${TIME}"
echo "🎯 优先级: ${PRIORITY_EMOJI} ${PRIORITY_TEXT}"
echo ""
echo "请编辑文件填写详细内容，然后通知产品官进行评审。"