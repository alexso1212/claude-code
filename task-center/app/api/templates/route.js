// 模板列表和创建接口
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { canCreateTask } = require('../../../lib/permissions');

// GET — 获取模板列表
export async function GET(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const db = getDb();
  const templates = db.prepare(`
    SELECT t.*, u.name as creator_name
    FROM templates t
    LEFT JOIN users u ON t.creator_id = u.id
    ORDER BY t.created_at DESC
  `).all();

  return NextResponse.json({ templates });
}

// POST — 创建模板
export async function POST(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canCreateTask(user)) {
    return NextResponse.json({ error: '没有创建模板的权限' }, { status: 403 });
  }

  const { name, description, task_data } = await request.json();
  if (!name || !task_data) {
    return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
  }

  const db = getDb();
  const result = db.prepare(
    'INSERT INTO templates (name, description, task_data, creator_id) VALUES (?, ?, ?, ?)'
  ).run(name, description || '', JSON.stringify(task_data), user.id);

  const template = db.prepare('SELECT * FROM templates WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json({ template }, { status: 201 });
}
