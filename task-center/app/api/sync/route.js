// 同步接口 — 批量更新任务状态
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { canUpdateStatus } = require('../../../lib/permissions');
const { sendReminder } = require('../../../lib/notify');

// POST — 同步/催办
export async function POST(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const { action, task_id } = await request.json();

  if (action === 'remind') {
    // 催办功能
    if (user.role !== 'ceo' && user.role !== 'admin') {
      return NextResponse.json({ error: '没有催办权限' }, { status: 403 });
    }

    if (!task_id) {
      return NextResponse.json({ error: '缺少任务ID' }, { status: 400 });
    }

    const notifId = sendReminder(user, task_id);
    if (!notifId) {
      return NextResponse.json({ error: '催办失败，任务不存在或未分配' }, { status: 400 });
    }

    return NextResponse.json({ message: '催办通知已发送' });
  }

  return NextResponse.json({ error: '未知操作' }, { status: 400 });
}
