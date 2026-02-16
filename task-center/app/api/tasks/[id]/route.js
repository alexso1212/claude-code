// 单个任务接口 — 查看、编辑、删除
const { NextResponse } = require('next/server');
const { getDb } = require('../../../../lib/db');
const { getSession } = require('../../../../lib/auth');
const { canViewTask, canEditTask, canUpdateStatus, canDeleteTask } = require('../../../../lib/permissions');
const { createNotification } = require('../../../../lib/notify');

// GET — 获取任务详情
export async function GET(request, { params }) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const db = getDb();
  const task = db.prepare(`
    SELECT t.*,
      u1.name as assignee_name, u1.department as assignee_department,
      u2.name as creator_name,
      p.name as phase_name, p.color as phase_color
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.creator_id = u2.id
    LEFT JOIN phases p ON t.phase_id = p.id
    WHERE t.id = ?
  `).get(params.id);

  if (!task) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 });
  }

  if (!canViewTask(user, task)) {
    return NextResponse.json({ error: '没有权限查看此任务' }, { status: 403 });
  }

  // 获取子任务
  const subtasks = db.prepare(`
    SELECT t.*, u.name as assignee_name
    FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.parent_id = ?
    ORDER BY t.created_at
  `).all(params.id);

  // 获取依赖
  const dependencies = db.prepare(`
    SELECT td.*, t.title as depends_on_title, t.status as depends_on_status
    FROM task_dependencies td
    JOIN tasks t ON td.depends_on_id = t.id
    WHERE td.task_id = ?
  `).all(params.id);

  // 获取评论
  const comments = db.prepare(`
    SELECT c.*, u.name as user_name, u.role as user_role
    FROM comments c JOIN users u ON c.user_id = u.id
    WHERE c.task_id = ?
    ORDER BY c.created_at ASC
  `).all(params.id);

  // 获取附件
  const attachments = db.prepare(`
    SELECT a.*, u.name as user_name
    FROM attachments a JOIN users u ON a.user_id = u.id
    WHERE a.task_id = ?
    ORDER BY a.created_at DESC
  `).all(params.id);

  return NextResponse.json({ task, subtasks, dependencies, comments, attachments });
}

// PUT — 更新任务
export async function PUT(request, { params }) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const db = getDb();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(params.id);
  if (!task) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 });
  }

  const body = await request.json();

  // 如果只是更新状态，检查状态更新权限
  const isStatusOnly = Object.keys(body).length === 1 && body.status;
  if (isStatusOnly) {
    if (!canUpdateStatus(user, task)) {
      return NextResponse.json({ error: '没有权限修改此任务状态' }, { status: 403 });
    }
  } else {
    // 全字段编辑需要更高权限
    if (!canEditTask(user, task)) {
      return NextResponse.json({ error: '没有权限编辑此任务' }, { status: 403 });
    }
  }

  // 构建更新语句
  const updates = [];
  const values = [];
  const allowed = ['title', 'description', 'status', 'priority', 'phase_id', 'assignee_id', 'due_date'];

  for (const field of allowed) {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(body[field]);
    }
  }

  if (body.status === 'done' && task.status !== 'done') {
    updates.push("completed_at = datetime('now')");
  }

  updates.push("updated_at = datetime('now')");
  values.push(params.id);

  db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  // 状态变更通知
  if (body.status && body.status !== task.status && task.creator_id !== user.id) {
    const statusMap = { pending: '待处理', in_progress: '进行中', review: '待审核', done: '已完成', blocked: '已阻塞' };
    createNotification({
      userId: task.creator_id,
      taskId: task.id,
      type: 'status',
      content: `${user.name} 将任务「${task.title}」状态更改为「${statusMap[body.status] || body.status}」`,
    });
  }

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(params.id);
  return NextResponse.json({ task: updated });
}

// DELETE — 删除任务
export async function DELETE(request, { params }) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canDeleteTask(user)) {
    return NextResponse.json({ error: '没有权限删除任务' }, { status: 403 });
  }

  const db = getDb();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(params.id);
  if (!task) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 });
  }

  db.prepare('DELETE FROM tasks WHERE id = ?').run(params.id);
  return NextResponse.json({ message: '任务已删除' });
}
