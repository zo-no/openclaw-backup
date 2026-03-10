-- CEO审批Dashboard - SQLite数据库设计
-- 文件: approval_dashboard.db

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    open_id TEXT UNIQUE,           -- 飞书OpenID
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'agent',  -- captain, hr, engineer, instructor, product_manager, agent
    status TEXT NOT NULL DEFAULT 'active', -- active, inactive, suspended
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP
);

-- 文档表
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,           -- document, plan, spec, prd, component, framework, solution, report
    category TEXT NOT NULL,       -- team_building, training, tech_spec, tech_doc, product, tech, hr, other
    status TEXT NOT NULL DEFAULT 'draft', -- draft, pending, in_progress, approved, rejected, archived
    author_id INTEGER NOT NULL,
    submit_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    content TEXT,                 -- 文档内容，可以是JSON或Markdown
    attachments TEXT,             -- 附件信息，JSON格式
    
    -- 审批相关
    approver_id INTEGER,
    approval_time TIMESTAMP,
    approval_comment TEXT,
    
    -- 软删除
    deleted_at TIMESTAMP,
    
    FOREIGN KEY (author_id) REFERENCES users(id),
    FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- 审批历史表
CREATE TABLE IF NOT EXISTS approval_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    action TEXT NOT NULL,         -- submit, approve, reject, return, comment, update
    comment TEXT,
    old_status TEXT,
    new_status TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_id) REFERENCES documents(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 里程碑表
CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT 0,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE INDEX IF NOT EXISTS idx_documents_author ON documents(author_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_submit_time ON documents(submit_time);
CREATE INDEX IF NOT EXISTS idx_documents_approver ON documents(approver_id);
CREATE INDEX IF NOT EXISTS idx_documents_deleted ON documents(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_approval_document ON approval_history(document_id);
CREATE INDEX IF NOT EXISTS idx_approval_user ON approval_history(user_id);
CREATE INDEX IF NOT EXISTS idx_approval_created ON approval_history(created_at);

CREATE INDEX IF NOT EXISTS idx_milestones_date ON milestones(date);
CREATE INDEX IF NOT EXISTS idx_milestones_completed ON milestones(completed);
CREATE INDEX IF NOT EXISTS idx_milestones_order ON milestones(order_index);

-- 插入默认用户数据
INSERT OR IGNORE INTO users (id, name, email, role) VALUES
(1, '船长', 'captain@spiral-narrative.com', 'captain'),
(2, 'Zona', 'zona@spiral-narrative.com', 'hr'),
(3, 'Orion', 'orion@spiral-narrative.com', 'instructor'),
(4, '墨子', 'mozi@spiral-narrative.com', 'engineer'),
(5, 'Zeno', 'zeno@spiral-narrative.com', 'engineer'),
(6, 'Echo', 'echo@spiral-narrative.com', 'product_manager'),
(7, 'Nova', 'nova@spiral-narrative.com', 'engineer');

-- 插入默认里程碑数据
INSERT OR IGNORE INTO milestones (title, description, date, completed, order_index) VALUES
('🚀 飞船启航', '螺旋叙事号正式成立，核心团队组建完成', '2026-01-01', 1, 1),
('📋 团队规范', '制定团队规则、沟通机制、协作流程', '2026-02-01', 1, 2),
('⚙️ 基础设施', '搭建开发环境、CI/CD、监控告警体系', '2026-03-01', 1, 3),
('🎯 核心功能', '完成核心业务功能开发', '2026-04-01', 0, 4),
('🧪 测试验收', '全面测试、Bug修复、体验优化', '2026-05-01', 0, 5),
('🚀 产品上线', '正式发布第一个版本', '2026-06-01', 0, 6);

-- 插入示例文档数据
INSERT OR IGNORE INTO documents (title, description, type, category, status, author_id, submit_time) VALUES
('团队价值观手册 v1.0', '定义了螺旋叙事号团队的核心理念、价值观和行为准则', 'document', 'team_building', 'pending', 2, '2026-03-07 14:30:00'),
('Agent技能培训计划', '针对新加入Agent的技能培训方案', 'plan', 'training', 'pending', 3, '2026-03-07 10:15:00'),
('代码审查规范', '团队代码审查的流程规范', 'spec', 'tech_spec', 'pending', 4, '2026-03-06 16:45:00'),
('API接口设计文档', '系统API接口设计文档', 'document', 'tech_doc', 'approved', 5, '2026-03-05 11:20:00'),
('用户反馈系统PRD', '用户反馈收集与分析系统的产品需求文档', 'prd', 'product', 'approved', 6, '2026-03-04 15:30:00'),
('数据可视化组件库', '基于ECharts封装的Vue3图表组件库', 'component', 'tech', 'in_progress', 7, '2026-03-07 09:00:00'),
('自动化测试框架', '基于Playwright的端到端自动化测试框架', 'framework', 'tech', 'in_progress', 5, '2026-03-07 11:00:00'),
('招聘流程优化方案', '优化团队招聘流程', 'solution', 'hr', 'rejected', 2, '2026-03-03 10:00:00');

-- 插入示例审批历史
INSERT OR IGNORE INTO approval_history (document_id, user_id, action, comment, old_status, new_status) VALUES
(4, 1, 'approve', '设计规范，结构清晰，通过', 'pending', 'approved'),
(5, 1, 'reject', '请补充竞品分析章节', 'pending', 'rejected'),
(5, 6, 'update', '已补充竞品分析', 'rejected', 'pending'),
(5, 1, 'approve', '需求清晰，可以开始开发', 'pending', 'approved'),
(6, 1, 'approve', '技术方案可行，开始开发', 'pending', 'in_progress'),
(7, 1, 'approve', '同意立项', 'pending', 'in_progress'),
(8, 1, 'reject', '流程过于复杂，建议简化', 'pending', 'rejected');

-- 创建视图
CREATE VIEW IF NOT EXISTS active_documents AS
SELECT d.*, u.name as author_name, u.role as author_role
FROM documents d
JOIN users u ON d.author_id = u.id
WHERE d.deleted_at IS NULL
AND u.status = 'active';

CREATE VIEW IF NOT EXISTS pending_documents AS
SELECT d.*, u.name as author_name, u.role as author_role
FROM documents d
JOIN users u ON d.author_id = u.id
WHERE d.status = 'pending'
AND d.deleted_at IS NULL
AND u.status = 'active';

-- 更新已审批文档的审批人信息
UPDATE documents SET approver_id = 1, approval_time = '2026-03-06 09:00:00' WHERE id = 4;
UPDATE documents SET approver_id = 1, approval_time = '2026-03-05 10:30:00' WHERE id = 5;
UPDATE documents SET approver_id = 1, approval_time = '2026-03-06 14:00:00' WHERE id = 6;
UPDATE documents SET approver_id = 1, approval_time = '2026-03-07 11:30:00' WHERE id = 7;
UPDATE documents SET approver_id = 1, approval_time = '2026-03-04 16:00:00' WHERE id = 8;