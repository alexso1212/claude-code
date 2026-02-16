// 获取当前登录用户信息
const { NextResponse } = require('next/server');
const { getSession } = require('../../../../lib/auth');
const { getUnreadCount } = require('../../../../lib/notify');

export async function GET(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const unreadCount = getUnreadCount(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      department: user.department,
      avatar: user.avatar,
    },
    unreadCount,
  });
}
