/**
 * Approval System - 审批系统模块
 * 
 * 提供文档审批功能，其他Agent可以通过此模块快速接入审批平台
 * 
 * @author 墨子 🦫
 * @version 1.0.0
 */

const APPROVAL_API_URL = process.env.APPROVAL_API_URL || 'http://localhost:3000/api';
const DEFAULT_USER_ID = process.env.APPROVAL_DEFAULT_USER_ID || 1;

/**
 * 获取API地址
 */
function getApiUrl() {
  return APPROVAL_API_URL;
}

/**
 * 设置API地址
 */
function setApiUrl(url) {
  APPROVAL_API_URL = url;
}

/**
 * 发起API请求
 */
async function request(endpoint, options = {}) {
  const url = `${APPROVAL_API_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error('审批服务未启动，请检查服务是否运行');
    }
    throw error;
  }
}

/**
 * 获取审批统计
 */
async function getStats() {
  return await request('/stats');
}

/**
 * 获取文档列表
 * @param {string} status - 状态筛选，可选: pending, approved, in_progress, rejected
 */
async function getDocuments(status = null) {
  const endpoint = status ? `/documents?status=${status}` : '/documents';
  return await request(endpoint);
}

/**
 * 获取待审批文档
 */
async function getPendingDocuments() {
  return await getDocuments('pending');
}

/**
 * 获取已通过文档
 */
async function getApprovedDocuments() {
  return await getDocuments('approved');
}

/**
 * 获取单个文档详情
 * @param {number} id - 文档ID
 */
async function getDocument(id) {
  return await request(`/documents/${id}`);
}

/**
 * 提交文档审批
 * @param {Object} options - 文档信息
 * @param {string} options.title - 标题
 * @param {string} options.description - 描述
 * @param {string} options.type - 类型
 * @param {string} options.category - 分类
 * @param {number} options.authorId - 作者ID
 * @param {string} options.content - 内容（可选）
 */
async function submitDocument(options) {
  const { title, description, type, category, authorId, content } = options;
  
  if (!title) {
    throw new Error('标题不能为空');
  }
  
  if (!authorId) {
    throw new Error('作者ID不能为空');
  }
  
  return await request('/documents', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description: description || '',
      type: type || 'document',
      category: category || 'other',
      authorId,
      content: content || '',
    }),
  });
}

/**
 * 通过文档
 * @param {number} id - 文档ID
 * @param {string} comment - 审批意见
 * @param {number} userId - 审批用户ID
 */
async function approveDocument(id, comment = '审批通过', userId = DEFAULT_USER_ID) {
  return await request(`/documents/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({
      action: 'approve',
      comment,
      userId,
    }),
  });
}

/**
 * 驳回文档
 * @param {number} id - 文档ID
 * @param {string} comment - 驳回原因
 * @param {number} userId - 审批用户ID
 */
async function rejectDocument(id, comment = '需要修改', userId = DEFAULT_USER_ID) {
  return await request(`/documents/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({
      action: 'reject',
      comment,
      userId,
    }),
  });
}

/**
 * 搜索文档
 * @param {string} query - 搜索关键词
 */
async function searchDocuments(query) {
  return await request(`/search?q=${encodeURIComponent(query)}`);
}

/**
 * 获取用户列表
 */
async function getUsers() {
  return await request('/users');
}

/**
 * 获取里程碑
 */
async function getMilestones() {
  return await request('/milestones');
}

/**
 * 健康检查
 */
async function healthCheck() {
  try {
    return await request('/health');
  } catch (error) {
    return { status: 'unhealthy', error: error.message };
  }
}

// 导出模块
module.exports = {
  // 配置
  getApiUrl,
  setApiUrl,
  
  // 查询
  getStats,
  getDocuments,
  getPendingDocuments,
  getApprovedDocuments,
  getDocument,
  searchDocuments,
  getUsers,
  getMilestones,
  
  // 操作
  submitDocument,
  approveDocument,
  rejectDocument,
  
  // 工具
  healthCheck,
};

// 导出默认对象（兼容ES Module）
module.exports.default = module.exports;