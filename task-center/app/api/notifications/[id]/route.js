// 单条通知接口 — 标记已读
const { NextResponse } = require('next/server');
const { getSession } = require('../../../../lib/auth');
const { markAsRead } = require('../../../../lib/notify');

// PUT — 标记单条通知为已读
export async function PUT(request, { params }) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  markAsRead(params.id, user.id);
  return NextResponse.json({ message: '已标记为已读' });
}
