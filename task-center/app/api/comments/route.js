// 评论接口
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { canComment } = require('../../../lib/permissions');
const { createNotification } = require('../../../lib/notify');

// POST — 添加评论
export async function POST(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canComment(user)) {
    return NextResponse.json({ error: '没有评论权限' }, { status: 403 });
  }

  const { task_id, content } = await request.json();

  if (!task_id || !content || !content.trim()) {
    return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
  }

  const db = getDb();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(task_id);
  if (!task) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 });
  }

  const result = db.prepare(
    'INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)'
  ).run(task_id, user.id, content.trim());

  // 通知任务相关人员（排除评论者本人）
  const notifyIds = new Set();
  if (task.assignee_id && task.assignee_id !== user.id) notifyIds.add(task.assignee_id);
  if (task.creator_id && task.creator_id !== user.id) notifyIds.add(task.creator_id);

  for (const uid of notifyIds) {
    createNotification({
      userId: uid,
      taskId: task_id,
      type: 'comment',
      content: `${user.name} 在任务「${task.title}」中发表了评论`,
    });
  }

  const comment = db.prepare(`
    SELECT c.*, u.name as user_name, u.role as user_role
    FROM comments c JOIN users u ON c.user_id = u.id
    WHERE c.id = ?
  `).get(result.lastInsertRowid);

  return NextResponse.json({ comment }, { status: 201 });
}
