// 通知模块
const { getDb } = require('./db');

// 创建通知
function createNotification({ userId, taskId, type, content }) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO notifications (user_id, task_id, type, content)
    VALUES (?, ?, ?, ?)
  `);
  const result = stmt.run(userId, taskId || null, type, content);
  return result.lastInsertRowid;
}

// 获取用户的通知列表
function getUserNotifications(userId, { unreadOnly = false, limit = 50 } = {}) {
  const db = getDb();
  let sql = `
    SELECT n.*, t.title as task_title
    FROM notifications n
    LEFT JOIN tasks t ON n.task_id = t.id
    WHERE n.user_id = ?
  `;
  const params = [userId];

  if (unreadOnly) {
    sql += ' AND n.is_read = 0';
  }

  sql += ' ORDER BY n.created_at DESC LIMIT ?';
  params.push(limit);

  return db.prepare(sql).all(...params);
}

// 标记通知为已读
function markAsRead(notificationId, userId) {
  const db = getDb();
  return db.prepare(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?'
  ).run(notificationId, userId);
}

// 标记所有通知为已读
function markAllAsRead(userId) {
  const db = getDb();
  return db.prepare(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0'
  ).run(userId);
}

// 获取未读通知数量
function getUnreadCount(userId) {
  const db = getDb();
  const row = db.prepare(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0'
  ).get(userId);
  return row.count;
}

// 发送催办通知
function sendReminder(fromUser, taskId) {
  const db = getDb();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task || !task.assignee_id) return null;

  return createNotification({
    userId: task.assignee_id,
    taskId,
    type: 'remind',
    content: `${fromUser.name} 催办了任务「${task.title}」，请尽快处理`,
  });
}

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  sendReminder,
};
