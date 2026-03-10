// CEO审批Dashboard - 后端API (SQLite版本)
// 文件: server.js

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 数据库连接
const db = new sqlite3.Database(path.join(__dirname, 'approval_dashboard.db'), (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
  }
});

// API路由

// 1. 获取统计信息
app.get('/api/stats', (req, res) => {
  const queries = [
    "SELECT COUNT(*) as count FROM documents WHERE status = 'pending' AND deleted_at IS NULL",
    "SELECT COUNT(*) as count FROM documents WHERE status = 'approved' AND deleted_at IS NULL",
    "SELECT COUNT(*) as count FROM documents WHERE status = 'in_progress' AND deleted_at IS NULL",
    "SELECT COUNT(*) as count FROM documents WHERE status = 'rejected' AND deleted_at IS NULL"
  ];

  db.serialize(() => {
    const stats = {};
    let completed = 0;
    
    queries.forEach((query, index) => {
      db.get(query, (err, row) => {
        if (err) {
          console.error('查询错误:', err);
          return;
        }
        
        const keys = ['pending', 'approved', 'in_progress', 'rejected'];
        stats[keys[index]] = row.count;
        completed++;
        
        if (completed === queries.length) {
          res.json(stats);
        }
      });
    });
  });
});

// 2. 获取文档列表
app.get('/api/documents', (req, res) => {
  const { status } = req.query;
  let query = `
    SELECT d.*, u.name as author_name, u.role as author_role
    FROM documents d
    JOIN users u ON d.author_id = u.id
    WHERE d.deleted_at IS NULL
    AND u.status = 'active'
  `;
  
  if (status && status !== 'all') {
    query += ` AND d.status = '${status}'`;
  }
  
  query += ' ORDER BY d.submit_time DESC';
  
  db.all(query, (err, rows) => {
    if (err) {
      console.error('查询错误:', err);
      res.status(500).json({ error: '数据库查询失败' });
      return;
    }
    res.json(rows);
  });
});

// 3. 获取单个文档详情
app.get('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  
  const query = `
    SELECT d.*, u.name as author_name, u.role as author_role
    FROM documents d
    JOIN users u ON d.author_id = u.id
    WHERE d.id = ? AND d.deleted_at IS NULL
  `;
  
  db.get(query, [id], (err, row) => {
    if (err) {
      console.error('查询错误:', err);
      res.status(500).json({ error: '数据库查询失败' });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: '文档不存在' });
      return;
    }
    
    // 获取审批历史
    db.all(
      'SELECT * FROM approval_history WHERE document_id = ? ORDER BY created_at DESC',
      [id],
      (err, history) => {
        if (err) {
          console.error('查询历史错误:', err);
          res.json({ ...row, history: [] });
          return;
        }
        res.json({ ...row, history });
      }
    );
  });
});

// 4. 获取里程碑
app.get('/api/milestones', (req, res) => {
  db.all('SELECT * FROM milestones ORDER BY order_index ASC', (err, rows) => {
    if (err) {
      console.error('查询错误:', err);
      res.status(500).json({ error: '数据库查询失败' });
      return;
    }
    res.json(rows);
  });
});

// 5. 获取用户列表
app.get('/api/users', (req, res) => {
  db.all('SELECT id, name, email, role, avatar_url FROM users WHERE status = "active"', (err, rows) => {
    if (err) {
      console.error('查询错误:', err);
      res.status(500).json({ error: '数据库查询失败' });
      return;
    }
    res.json(rows);
  });
});

// 6. 审批操作
app.post('/api/documents/:id/approve', (req, res) => {
  const { id } = req.params;
  const { action, comment, userId } = req.body;
  
  if (!['approve', 'reject'].includes(action)) {
    res.status(400).json({ error: '无效的操作类型' });
    return;
  }
  
  if (!userId) {
    res.status(400).json({ error: '需要用户ID' });
    return;
  }
  
  db.serialize(() => {
    // 开始事务
    db.run('BEGIN TRANSACTION');
    
    // 1. 获取当前文档状态
    db.get('SELECT status FROM documents WHERE id = ?', [id], (err, row) => {
      if (err) {
        db.run('ROLLBACK');
        res.status(500).json({ error: '数据库查询失败' });
        return;
      }
      
      if (!row) {
        db.run('ROLLBACK');
        res.status(404).json({ error: '文档不存在' });
        return;
      }
      
      const oldStatus = row.status;
      const newStatus = action === 'approve' ? 'approved' : 'rejected';
      
      // 2. 更新文档状态
      const updateQuery = `
        UPDATE documents 
        SET status = ?, approver_id = ?, approval_time = CURRENT_TIMESTAMP, approval_comment = ?
        WHERE id = ?
      `;
      
      db.run(updateQuery, [newStatus, userId, comment, id], function(err) {
        if (err) {
          db.run('ROLLBACK');
          res.status(500).json({ error: '更新文档失败' });
          return;
        }
        
        // 3. 记录审批历史
        const historyQuery = `
          INSERT INTO approval_history (document_id, user_id, action, comment, old_status, new_status)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        db.run(historyQuery, [id, userId, action, comment, oldStatus, newStatus], function(err) {
          if (err) {
            db.run('ROLLBACK');
            res.status(500).json({ error: '记录历史失败' });
            return;
          }
          
          // 提交事务
          db.run('COMMIT', (err) => {
            if (err) {
              res.status(500).json({ error: '事务提交失败' });
              return;
            }
            
            res.json({ 
              success: true, 
              message: `文档已${action === 'approve' ? '通过' : '驳回'}`,
              documentId: id,
              newStatus 
            });
          });
        });
      });
    });
  });
});

// 7. 创建新文档
app.post('/api/documents', (req, res) => {
  const { title, description, type, category, authorId, content } = req.body;
  
  if (!title || !authorId) {
    res.status(400).json({ error: '标题和作者ID为必填项' });
    return;
  }
  
  const query = `
    INSERT INTO documents (title, description, type, category, status, author_id, content, submit_time)
    VALUES (?, ?, ?, ?, 'pending', ?, ?, CURRENT_TIMESTAMP)
  `;
  
  db.run(query, [title, description, type, category, authorId, content], function(err) {
    if (err) {
      console.error('插入错误:', err);
      res.status(500).json({ error: '创建文档失败' });
      return;
    }
    
    const documentId = this.lastID;
    
    // 记录提交历史
    db.run(
      'INSERT INTO approval_history (document_id, user_id, action, old_status, new_status) VALUES (?, ?, "submit", NULL, "pending")',
      [documentId, authorId],
      (err) => {
        if (err) {
          console.error('记录历史错误:', err);
        }
        
        res.json({ 
          success: true, 
          message: '文档已提交审批',
          documentId 
        });
      }
    );
  });
});

// 8. 搜索文档
app.get('/api/search', (req, res) => {
  const { q } = req.query;
  
  if (!q) {
    res.status(400).json({ error: '需要搜索关键词' });
    return;
  }
  
  const query = `
    SELECT d.*, u.name as author_name, u.role as author_role
    FROM documents d
    JOIN users u ON d.author_id = u.id
    WHERE d.deleted_at IS NULL
    AND (d.title LIKE ? OR d.description LIKE ?)
    ORDER BY d.submit_time DESC
  `;
  
  const searchTerm = `%${q}%`;
  db.all(query, [searchTerm, searchTerm], (err, rows) => {
    if (err) {
      console.error('搜索错误:', err);
      res.status(500).json({ error: '搜索失败' });
      return;
    }
    res.json(rows);
  });
});

// 9. 健康检查
app.get('/api/health', (req, res) => {
  db.get('SELECT 1 as healthy', (err, row) => {
    if (err) {
      res.status(500).json({ status: 'unhealthy', error: err.message });
      return;
    }
    res.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  });
});

// 静态文件服务
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 审批Dashboard后端已启动，端口: ${PORT}`);
  console.log(`📊 API地址: http://localhost:${PORT}/api/stats`);
  console.log(`📝 文档API: http://localhost:${PORT}/api/documents`);
  console.log(`🎯 里程碑API: http://localhost:${PORT}/api/milestones`);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('正在关闭服务器...');
  db.close((err) => {
    if (err) {
      console.error('数据库关闭错误:', err.message);
    }
    console.log('数据库连接已关闭');
    process.exit(0);
  });
});