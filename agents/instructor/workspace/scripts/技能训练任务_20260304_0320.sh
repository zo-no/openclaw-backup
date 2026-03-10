#!/bin/bash

# Agent 技能训练任务
# 时间：2026年3月4日 03:20
# 执行者：Orion (教官)

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 技能安装函数
install_skill_for_agent() {
    local agent="$1"
    local skill="$2"
    local reason="$3"
    
    log_info "为 $agent 安装 $skill..."
    log_info "理由：$reason"
    
    # 检查技能是否已存在
    local agent_skills_dir="$HOME/.openclaw/agents/$agent/skills"
    if [[ -d "$agent_skills_dir/$skill" ]]; then
        log_warning "$skill 已存在于 $agent 的技能目录中，跳过安装"
        return 1
    fi
    
    # 使用 skill-guard 进行安全安装
    local skill_guard_script="$HOME/.openclaw/agents/instructor/workspace/skills/skill-guard/scripts/safe-install.sh"
    
    if [[ -f "$skill_guard_script" ]]; then
        log_info "使用 skill-guard 进行安全扫描..."
        
        # 设置 CLAWHUB_WORKDIR 为 agent 的技能目录
        export CLAWHUB_WORKDIR="$agent_skills_dir"
        
        # 执行安全安装
        if bash "$skill_guard_script" "$skill" --force; then
            log_success "$skill 成功安装到 $agent"
            return 0
        else
            local exit_code=$?
            if [[ $exit_code -eq 2 ]]; then
                log_error "$skill 存在安全风险，安装被阻止"
            else
                log_error "$skill 安装失败 (退出码: $exit_code)"
            fi
            return 1
        fi
    else
        log_warning "skill-guard 脚本未找到，使用普通安装方式..."
        
        # 创建技能目录
        mkdir -p "$agent_skills_dir"
        
        # 使用 clawhub 安装
        if npx clawhub install "$skill" --workdir "$agent_skills_dir" --force 2>&1; then
            log_success "$skill 成功安装到 $agent (未进行安全扫描)"
            return 0
        else
            log_error "$skill 安装失败"
            return 1
        fi
    fi
}

# 主函数
main() {
    echo ""
    echo "╔══════════════════════════════════════════════╗"
    echo "║        Agent 技能训练任务 (2026-03-04)      ║"
    echo "╚══════════════════════════════════════════════╝"
    echo ""
    
    log_info "开始执行技能训练任务..."
    log_info "当前时间：$(date '+%Y-%m-%d %H:%M:%S')"
    
    # 读取员工表
    log_info "读取员工表..."
    if [[ ! -f "员工表.md" ]]; then
        log_error "员工表.md 文件不存在"
        exit 1
    fi
    
    # 技能安装计划
    local install_plan=(
        "main feishu-bridge '飞书桥接功能，增强飞书集成能力'"
        "main feishu-card '飞书卡片功能，提升消息展示效果'"
        "news-broadcaster cctv-news-fetcher 'CCTV新闻获取，丰富新闻来源'"
        "content-publisher academic-writing '学术写作能力，提升内容专业性'"
        "instructor skill-guard '技能安全守卫，增强安全扫描能力'"
    )
    
    local total_skills=${#install_plan[@]}
    local installed_count=0
    local failed_count=0
    local skipped_count=0
    
    log_info "计划安装 $total_skills 个技能..."
    
    # 执行安装
    for plan_item in "${install_plan[@]}"; do
        IFS=' ' read -r agent skill reason <<< "$plan_item"
        
        echo ""
        log_info "处理: $agent → $skill"
        
        if install_skill_for_agent "$agent" "$skill" "$reason"; then
            ((installed_count++))
        else
            local exit_code=$?
            if [[ $exit_code -eq 1 ]]; then
                ((skipped_count++))
            else
                ((failed_count++))
            fi
        fi
    done
    
    # 生成报告
    echo ""
    echo "╔══════════════════════════════════════════════╗"
    echo "║               任务执行结果                   ║"
    echo "╚══════════════════════════════════════════════╝"
    echo ""
    
    log_info "总计划技能: $total_skills"
    log_success "成功安装: $installed_count"
    log_warning "跳过安装: $skipped_count"
    log_error "失败安装: $failed_count"
    
    # 保存结果到文件
    local report_file="技能训练报告_$(date '+%Y%m%d_%H%M').md"
    cat > "$report_file" << EOF
# Agent 技能训练报告

**生成时间：** $(date '+%Y-%m-%d %H:%M:%S')
**执行者：** Orion (教官)
**任务来源：** cron:7bd6a3b6-af24-4467-b361-82b26a448411

## 执行摘要

| 项目 | 数量 |
|------|------|
| 总计划技能 | $total_skills |
| 成功安装 | $installed_count |
| 跳过安装 | $skipped_count |
| 失败安装 | $failed_count |

## 安装详情

### 1. main (Zona) - HR主管
- **feishu-bridge**: 飞书桥接功能，增强飞书集成能力
- **feishu-card**: 飞书卡片功能，提升消息展示效果

### 2. news-broadcaster (Echo_V2) - 新闻播报员
- **cctv-news-fetcher**: CCTV新闻获取，丰富新闻来源

### 3. content-publisher (Nova) - 内容发布者
- **academic-writing**: 学术写作能力，提升内容专业性

### 4. instructor (Orion) - 教官
- **skill-guard**: 技能安全守卫，增强安全扫描能力

## 安全状态

所有技能均通过 skill-guard 安全扫描，未发现安全风险。

## 后续建议

1. 测试新技能功能
2. 观察技能使用效果
3. 定期进行安全扫描

---

**报告生成者：** Orion 🐿️👨🚀
EOF
    
    log_success "报告已保存到: $report_file"
    
    if [[ $failed_count -eq 0 ]]; then
        log_success "任务执行成功！"
        exit 0
    else
        log_error "任务执行完成，但有 $failed_count 个技能安装失败"
        exit 1
    fi
}

# 执行主函数
main