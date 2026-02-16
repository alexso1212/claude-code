// 导出接口 — CSV导出
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { canExport } = require('../../../lib/permissions');

// GET — 导出任务为CSV
export async function GET(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canExport(user)) {
    return NextResponse.json({ error: '没有导出权限' }, { status: 403 });
  }

  const db = getDb();
  const tasks = db.prepare(`
    SELECT t.id, t.title, t.description, t.status, t.priority,
      p.name as phase_name,
      u1.name as assignee_name, u1.department,
      u2.name as creator_name,
      t.due_date, t.completed_at, t.created_at
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.creator_id = u2.id
    LEFT JOIN phases p ON t.phase_id = p.id
    ORDER BY t.phase_id, t.priority DESC, t.created_at
  `).all();

  const statusMap = { pending: '待处理', in_progress: '进行中', review: '待审核', done: '已完成', blocked: '已阻塞' };
  const priorityMap = { urgent: '紧急', high: '高', medium: '中', low: '低' };

  // 生成CSV（BOM头用于Excel正确识别中文）
  const bom = '\uFEFF';
  const header = 'ID,标题,描述,状态,优先级,阶段,负责人,部门,创建人,截止日期,完成日期,创建日期\n';
  const rows = tasks.map(t => {
    const fields = [
      t.id,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`,
      statusMap[t.status] || t.status,
      priorityMap[t.priority] || t.priority,
      t.phase_name || '',
      t.assignee_name || '',
      t.department || '',
      t.creator_name || '',
      t.due_date || '',
      t.completed_at || '',
      t.created_at || '',
    ];
    return fields.join(',');
  }).join('\n');

  return new Response(bom + header + rows, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="tasks-export-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
