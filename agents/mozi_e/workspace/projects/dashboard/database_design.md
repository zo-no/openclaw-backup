# CEO审批Dashboard - 数据库设计

## 数据库选型
- **数据库**: PostgreSQL 15+
- **连接池**: PgBouncer
- **备份**: WAL归档 + 定期快照
- **监控**: pg_stat_statements + pgBadger

## Schema设计

### 1. 用户表 (users)
```sql
CREATE TYPE user_role AS ENUM ('captain', 'hr', 'engineer', 'instructor', 'product_manager', 'agent');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  open_id VARCHAR(255) UNIQUE,  -- 飞书OpenID
  user_id VARCHAR(255) UNIQUE,  -- 飞书UserID
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'agent',
  status user_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMPTZ,
  
  CONSTRAINT users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- 索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_last_login ON users(last_login_at);
```

### 2. 文档表 (documents)
```sql
CREATE TYPE document_type AS ENUM ('document', 'plan', 'spec', 'prd', 'component', 'framework', 'solution', 'report');
CREATE TYPE document_status AS ENUM ('draft', 'pending', 'in_progress', 'approved', 'rejected', 'archived');
CREATE TYPE document_category AS ENUM ('team_building', 'training', 'tech_spec', 'tech_doc', 'product', 'tech', 'hr', 'other');

CREATE TABLE documents (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  type document_type NOT NULL,
  category document_category NOT NULL,
  status document_status NOT NULL DEFAULT 'draft',
  author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submit_time TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  update_time TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  content JSONB,  -- 文档内容，结构化存储
  attachments JSONB,  -- 附件信息
  metadata JSONB DEFAULT '{}',  -- 扩展元数据
  
  -- 审批相关
  approver_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  approval_time TIMESTAMPTZ,
  approval_comment TEXT,
  
  -- 软删除
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT documents_title_not_empty CHECK (LENGTH(TRIM(title)) > 0)
);

-- 索引
CREATE INDEX idx_documents_author ON documents(author_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_documents_submit_time ON documents(submit_time);
CREATE INDEX idx_documents_approver ON documents(approver_id);
CREATE INDEX idx_documents_deleted ON documents(deleted_at) WHERE deleted_at IS NULL;

-- 全文搜索
ALTER TABLE documents ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', COALESCE(title, '') || ' ' || COALESCE(description, ''))
  ) STORED;
CREATE INDEX idx_documents_search ON documents USING gin(search_vector);
```

### 3. 审批历史表 (approval_history)
```sql
CREATE TYPE approval_action AS ENUM ('submit', 'approve', 'reject', 'return', 'comment', 'update');

CREATE TABLE approval_history (
  id BIGSERIAL PRIMARY KEY,
  document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action approval_action NOT NULL,
  comment TEXT,
  old_status document_status,
  new_status document_status,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  
  -- 变更详情
  changes JSONB DEFAULT '{}'
);

-- 索引
CREATE INDEX idx_approval_document ON approval_history(document_id);
CREATE INDEX idx_approval_user ON approval_history(user_id);
CREATE INDEX idx_approval_created ON approval_history(created_at);
CREATE INDEX idx_approval_action ON approval_history(action);
```

### 4. 角色权限表 (role_permissions)
```sql
CREATE TYPE permission_action AS ENUM ('create', 'read', 'update', 'delete', 'approve', 'reject', 'manage');

CREATE TABLE role_permissions (
  id BIGSERIAL PRIMARY KEY,
  role user_role NOT NULL,
  resource VARCHAR(100) NOT NULL,  -- 'document', 'user', 'approval', etc.
  action permission_action NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(role, resource, action)
);

-- 默认权限数据
INSERT INTO role_permissions (role, resource, action) VALUES
-- 船长权限
('captain', 'document', 'read'),
('captain', 'document', 'approve'),
('captain', 'document', 'reject'),
('captain', 'user', 'read'),
('captain', 'user', 'update'),
('captain', 'approval', 'read'),

-- HR主管权限
('hr', 'document', 'create'),
('hr', 'document', 'read'),
('hr', 'document', 'update'),
('hr', 'document', 'delete'),
('hr', 'user', 'read'),

-- 工程师权限
('engineer', 'document', 'create'),
('engineer', 'document', 'read'),
('engineer', 'document', 'update'),
('engineer', 'document', 'delete'),

-- 所有角色基础权限
('captain', 'dashboard', 'read'),
('hr', 'dashboard', 'read'),
('engineer', 'dashboard', 'read'),
('instructor', 'dashboard', 'read'),
('product_manager', 'dashboard', 'read'),
('agent', 'dashboard', 'read');
```

### 5. 通知表 (notifications)
```sql
CREATE TYPE notification_type AS ENUM ('approval_request', 'approval_result', 'comment', 'system', 'reminder');
CREATE TYPE notification_status AS ENUM ('unread', 'read', 'archived');

CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(500) NOT NULL,
  content TEXT,
  status notification_status NOT NULL DEFAULT 'unread',
  related_document_id BIGINT REFERENCES documents(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMPTZ
);

-- 索引
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created ON notifications(created_at);
CREATE INDEX idx_notifications_type ON notifications(type);
```

### 6. 里程碑表 (milestones)
```sql
CREATE TABLE milestones (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_milestones_date ON milestones(date);
CREATE INDEX idx_milestones_completed ON milestones(completed);
CREATE INDEX idx_milestones_order ON milestones(order_index);
```

## 审计表
```sql
CREATE TABLE audit_log (
  id BIGSERIAL PRIMARY KEY,
  table_name VARCHAR(255) NOT NULL,
  record_id BIGINT NOT NULL,
  operation VARCHAR(50) NOT NULL,  -- 'INSERT', 'UPDATE', 'DELETE'
  old_values JSONB,
  new_values JSONB,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_user_time ON audit_log(user_id, created_at);
```

## 视图

### 1. 活跃文档视图
```sql
CREATE VIEW active_documents AS
SELECT d.*, u.name as author_name, u.role as author_role
FROM documents d
JOIN users u ON d.author_id = u.id
WHERE d.deleted_at IS NULL
AND u.status = 'active';
```

### 2. 待审批文档视图
```sql
CREATE VIEW pending_documents AS
SELECT d.*, u.name as author_name, u.role as author_role
FROM documents d
JOIN users u ON d.author_id = u.id
WHERE d.status = 'pending'
AND d.deleted_at IS NULL
AND u.status = 'active';
```

### 3. 用户统计视图
```sql
CREATE VIEW user_stats AS
SELECT 
  u.id,
  u.name,
  u.role,
  COUNT(DISTINCT d.id) as document_count,
  COUNT(DISTINCT CASE WHEN d.status = 'approved' THEN d.id END) as approved_count,
  COUNT(DISTINCT CASE WHEN d.status = 'pending' THEN d.id END) as pending_count,
  COUNT(DISTINCT ah.id) as approval_actions_count
FROM users u
LEFT JOIN documents d ON u.id = d.author_id AND d.deleted_at IS NULL
LEFT JOIN approval_history ah ON u.id = ah.user_id
WHERE u.status = 'active'
GROUP BY u.id, u.name, u.role;
```

## 迁移脚本示例

### 创建迁移
```sql
-- migration_001_create_tables.sql
BEGIN;

-- 创建表
CREATE TYPE user_role AS ENUM (...);
-- ... 所有表创建语句

-- 创建索引 (CONCURRENTLY)
CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
-- ... 所有索引创建语句

-- 插入默认数据
INSERT INTO role_permissions (role, resource, action) VALUES (...);

COMMIT;
```

### 回滚脚本
```sql
-- migration_001_rollback.sql
BEGIN;

DROP VIEW IF EXISTS user_stats;
DROP VIEW IF EXISTS pending_documents;
DROP VIEW IF EXISTS active_documents;

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS milestones;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS approval_history;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS users;

DROP TYPE IF EXISTS notification_status;
DROP TYPE IF EXISTS notification_type;
DROP TYPE IF EXISTS permission_action;
DROP TYPE IF EXISTS approval_action;
DROP TYPE IF EXISTS document_category;
DROP TYPE IF EXISTS document_status;
DROP TYPE IF EXISTS document_type;
DROP TYPE IF EXISTS user_status;
DROP TYPE IF EXISTS user_role;

COMMIT;
```

## 性能优化

### 1. 连接池配置
```sql
-- postgresql.conf 优化
max_connections = 100
shared_buffers = 2GB
effective_cache_size = 6GB
maintenance_work_mem = 256MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 16MB
```

### 2. 监控查询
```sql
-- 监控慢查询
SELECT query, calls, total_exec_time, mean_exec_time
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY total_exec_time DESC
LIMIT 20;

-- 监控表大小
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 10;
```

## 备份策略

### 1. 每日全量备份
```bash
pg_dump -h localhost -U postgres -d approval_dashboard -F c -f /backup/approval_$(date +%Y%m%d).dump
```

### 2. WAL归档
```sql
archive_mode = on
archive_command = 'cp %p /var/lib/postgresql/wal_archive/%f'
```

## 安全考虑

1. **密码加密**: 使用bcrypt存储密码哈希
2. **SQL注入防护**: 使用参数化查询
3. **权限最小化**: 每个角色只分配必要权限
4. **审计日志**: 所有敏感操作记录审计日志
5. **数据加密**: 敏感字段加密存储