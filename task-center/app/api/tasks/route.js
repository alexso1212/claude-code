// 任务列表和创建接口
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { getSubordinateIds, canCreateTask } = require('../../../lib/permissions');
const { createNotification } = require('../../../lib/notify');

// GET — 获取任务列表（带权限过滤）
export async function GET(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const phaseId = searchParams.get('phase_id');
  const assigneeId = searchParams.get('assignee_id');

  // 获取可见用户范围
  const visibleIds = getSubordinateIds(user.id);

  let sql = `
    SELECT t.*,
      u1.name as assignee_name, u1.department as assignee_department,
      u2.name as creator_name,
      p.name as phase_name, p.color as phase_color,
      (SELECT COUNT(*) FROM tasks sub WHERE sub.parent_id = t.id) as subtask_count,
      (SELECT COUNT(*) FROM tasks sub WHERE sub.parent_id = t.id AND sub.status = 'done') as subtask_done_count,
      (SELECT COUNT(*) FROM comments c WHERE c.task_id = t.id) as comment_count
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.creator_id = u2.id
    LEFT JOIN phases p ON t.phase_id = p.id
    WHERE t.parent_id IS NULL
  `;
  const params = [];

  // 权限过滤：非CEO/Admin只能看自己和下属的任务
  if (user.role !== 'ceo' && user.role !== 'admin') {
    const placeholders = visibleIds.map(() => '?').join(',');
    sql += ` AND (t.assignee_id IN (${placeholders}) OR t.creator_id IN (${placeholders}))`;
    params.push(...visibleIds, ...visibleIds);
  }

  if (status) {
    sql += ' AND t.status = ?';
    params.push(status);
  }
  if (phaseId) {
    sql += ' AND t.phase_id = ?';
    params.push(phaseId);
  }
  if (assigneeId) {
    sql += ' AND t.assignee_id = ?';
    params.push(assigneeId);
  }

  sql += " ORDER BY (t.priority = 'urgent') DESC, (t.priority = 'high') DESC, t.due_date ASC, t.created_at DESC";

  const tasks = db.prepare(sql).all(...params);

  // 获取阶段列表
  const phases = db.prepare('SELECT * FROM phases ORDER BY sort_order').all();

  // 获取可见用户列表
  const users = db.prepare(
    `SELECT id, name, role, department FROM users WHERE id IN (${visibleIds.map(() => '?').join(',')})`
  ).all(...visibleIds);

  return NextResponse.json({ tasks, phases, users });
}

// POST — 创建任务
export async function POST(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canCreateTask(user)) {
    return NextResponse.json({ error: '没有创建任务的权限' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, description, priority, phase_id, assignee_id, due_date, parent_id } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: '任务标题不能为空' }, { status: 400 });
    }

    const db = getDb();
    const result = db.prepare(`
      INSERT INTO tasks (title, description, priority, phase_id, assignee_id, creator_id, due_date, parent_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      description || '',
      priority || 'medium',
      phase_id || null,
      assignee_id || null,
      user.id,
      due_date || null,
      parent_id || null,
    );

    // 通知被分配人
    if (assignee_id && assignee_id !== user.id) {
      createNotification({
        userId: assignee_id,
        taskId: result.lastInsertRowid,
        type: 'assign',
        content: `${user.name} 给你分配了新任务「${title}」`,
      });
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: '创建任务失败' }, { status: 500 });
  }
}
