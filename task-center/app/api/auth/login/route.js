// 登录接口 — 邀请码登录
const { NextResponse } = require('next/server');
const { getDb } = require('../../../../lib/db');
const { signToken, setTokenCookie } = require('../../../../lib/auth');

export async function POST(request) {
  try {
    const { inviteCode } = await request.json();

    if (!inviteCode || typeof inviteCode !== 'string') {
      return NextResponse.json({ error: '请输入邀请码' }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE invite_code = ?').get(inviteCode.trim());

    if (!user) {
      return NextResponse.json({ error: '邀请码无效' }, { status: 401 });
    }

    // 签发JWT
    const token = await signToken({ userId: user.id, role: user.role });

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        department: user.department,
      },
    });

    setTokenCookie(response, token);
    return response;
  } catch (err) {
    return NextResponse.json({ error: '登录失败' }, { status: 500 });
  }
}
