#!/usr/bin/env node

/**
 * Approval System CLI - 审批系统命令行工具
 * 
 * 用于测试和演示审批系统功能
 * 
 * @author 墨子 🦫
 */

const approval = require('./index.js');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
  bold: '\x1b[1m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

// 命令处理
const command = process.argv[2];

async function main() {
  log('📋 审批系统 CLI v1.0.0\n', 'bold');
  
  switch (command) {
    case 'stats':
      await showStats();
      break;
      
    case 'list':
      await listDocuments(process.argv[3]);
      break;
      
    case 'pending':
      await showPending();
      break;
      
    case 'submit':
      await submitDocument();
      break;
      
    case 'approve':
      await approveDoc();
      break;
      
    case 'reject':
      await rejectDoc();
      break;
      
    case 'search':
      await searchDocs();
      break;
      
    case 'health':
      await healthCheck();
      break;
      
    default:
      showHelp();
  }
}

async function showStats() {
  log('📊 获取审批统计...\n');
  
  try {
    const stats = await approval.getStats();
    
    log('审批统计:', 'bold');
    log(`  ⏳ 待审批: ${stats.pending || 0}`, 'yellow');
    log(`  ✅ 已通过: ${stats.approved || 0}`, 'green');
    log(`  🔄 进行中: ${stats.in_progress || 0}`, 'blue');
    log(`  ❌ 已驳回: ${stats.rejected || 0}`, 'red');
    
    const total = (stats.pending || 0) + (stats.approved || 0) + 
                  (stats.in_progress || 0) + (stats.rejected || 0);
    log(`\n  📈 总计: ${total} 个文档`);
    
  } catch (error) {
    logError(`获取统计失败: ${error.message}`);
  }
}

async function listDocuments(status = null) {
  log(`📝 获取文档列表${status ? ` (${status})` : ''}...\n`);
  
  try {
    const docs = await approval.getDocuments(status);
    
    if (!docs || docs.length === 0) {
      log('暂无文档');
      return;
    }
    
    docs.forEach(doc => {
      const statusIcon = {
        pending: '⏳',
        approved: '✅',
        in_progress: '🔄',
        rejected: '❌',
        draft: '📝',
      }[doc.status] || '📄';
      
      log(`${statusIcon} [${doc.id}] ${doc.title}`);
      log(`   提交人: ${doc.author_name} | 状态: ${doc.status}`);
      log(`   时间: ${new Date(doc.submit_time).toLocaleString('zh-CN')}`);
      log('');
    });
    
    log(`共 ${docs.length} 个文档`, 'bold');
    
  } catch (error) {
    logError(`获取文档列表失败: ${error.message}`);
  }
}

async function showPending() {
  log('⏳ 获取待审批文档...\n');
  
  try {
    const docs = await approval.getPendingDocuments();
    
    if (!docs || docs.length === 0) {
      log('✅ 暂无待审批文档');
      return;
    }
    
    log(`待审批文档 (${docs.length}):\n`, 'bold');
    
    docs.forEach((doc, index) => {
      log(`${index + 1}. ${doc.title}`);
      log(`   描述: ${doc.description || '无'}`);
      log(`   提交人: ${doc.author_name} (${doc.author_role})`);
      log(`   时间: ${new Date(doc.submit_time).toLocaleString('zh-CN')}`);
      log(`   ID: ${doc.id} | 操作: approve ${doc.id} / reject ${doc.id} <原因>`);
      log('');
    });
    
  } catch (error) {
    logError(`获取待审批文档失败: ${error.message}`);
  }
}

async function submitDocument() {
  const args = process.argv.slice(4);
  
  if (args.length < 2) {
    logError('用法: submit <标题> <描述> [类型] [分类]');
    return;
  }
  
  const [title, description, type = 'document', category = 'other'] = args;
  
  log(`📤 提交文档: ${title}`);
  
  try {
    const result = await approval.submitDocument({
      title,
      description,
      type,
      category,
      authorId: 1, // 默认用户
    });
    
    if (result.success) {
      logSuccess(`文档提交成功! ID: ${result.documentId}`);
    } else {
      logError(`提交失败: ${result.message}`);
    }
    
  } catch (error) {
    logError(`提交失败: ${error.message}`);
  }
}

async function approveDoc() {
  const id = parseInt(process.argv[4]);
  
  if (!id) {
    logError('用法: approve <文档ID> [审批意见]');
    return;
  }
  
  const comment = process.argv[5] || '审批通过';
  
  log(`✅ 审批通过文档 #${id}: ${comment}`);
  
  try {
    const result = await approval.approveDocument(id, comment);
    
    if (result.success) {
      logSuccess(`文档 #${id} 已通过审批!`);
    } else {
      logError(`审批失败: ${result.message}`);
    }
    
  } catch (error) {
    logError(`审批失败: ${error.message}`);
  }
}

async function rejectDoc() {
  const id = parseInt(process.argv[4]);
  
  if (!id) {
    logError('用法: reject <文档ID> <原因>');
    return;
  }
  
  const comment = process.argv[5] || '需要修改';
  
  log(`❌ 驳回文档 #${id}: ${comment}`);
  
  try {
    const result = await approval.rejectDocument(id, comment);
    
    if (result.success) {
      logSuccess(`文档 #${id} 已驳回!`);
    } else {
      logError(`驳回失败: ${result.message}`);
    }
    
  } catch (error) {
    logError(`驳回失败: ${error.message}`);
  }
}

async function searchDocs() {
  const query = process.argv[4];
  
  if (!query) {
    logError('用法: search <关键词>');
    return;
  }
  
  log(`🔍 搜索: ${query}\n`);
  
  try {
    const docs = await approval.searchDocuments(query);
    
    if (!docs || docs.length === 0) {
      log('未找到相关文档');
      return;
    }
    
    log(`找到 ${docs.length} 个结果:\n`, 'bold');
    
    docs.forEach(doc => {
      log(`📄 [${doc.id}] ${doc.title}`);
      log(`   状态: ${doc.status} | 提交人: ${doc.author_name}`);
      log('');
    });
    
  } catch (error) {
    logError(`搜索失败: ${error.message}`);
  }
}

async function healthCheck() {
  log('🏥 健康检查...\n');
  
  try {
    const result = await approval.healthCheck();
    
    if (result.status === 'healthy') {
      logSuccess('审批服务运行正常!');
      log(`   数据库: ${result.database}`);
      log(`   时间: ${result.timestamp}`);
    } else {
      logError(`服务异常: ${result.error || '未知错误'}`);
    }
    
  } catch (error) {
    logError(`健康检查失败: ${error.message}`);
  }
}

function showHelp() {
  log('📋 审批系统 CLI - 使用帮助\n', 'bold');
  
  log('命令:');
  log('  stats          - 查看审批统计');
  log('  list [状态]     - 列出文档 (pending/approved/in_progress/rejected)');
  log('  pending        - 列出待审批文档');
  log('  submit <标题> <描述> [类型] [分类] - 提交新文档');
  log('  approve <ID> [意见] - 通过文档');
  log('  reject <ID> <原因> - 驳回文档');
  log('  search <关键词>  - 搜索文档');
  log('  health         - 健康检查');
  
  log('\n示例:');
  log('  node cli.js stats');
  log('  node cli.js pending');
  log('  node cli.js submit "新文档" "这是描述" document tech');
  log('  node cli.js approve 1 "审批通过"');
  log('  node cli.js reject 2 "需要补充内容"');
  log('  node cli.js search "团队"');
  
  log('\n环境变量:');
  log('  APPROVAL_API_URL     - API地址 (默认: http://localhost:3000/api)');
  log('  APPROVAL_DEFAULT_USER_ID - 默认用户ID (默认: 1)');
}

// 运行
main().catch(error => {
  logError(`执行失败: ${error.message}`);
  process.exit(1);
});