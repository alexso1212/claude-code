// 通知列表接口
const { NextResponse } = require('next/server');
const { getSession } = require('../../../lib/auth');
const { getUserNotifications, markAllAsRead, getUnreadCount } = require('../../../lib/notify');

// GET — 获取通知列表
export async function GET(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get('unread') === '1';

  const notifications = getUserNotifications(user.id, { unreadOnly });
  const unreadCount = getUnreadCount(user.id);

  return NextResponse.json({ notifications, unreadCount });
}

// PUT — 全部标记已读
export async function PUT(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  markAllAsRead(user.id);
  return NextResponse.json({ message: '已全部标记为已读' });
}
