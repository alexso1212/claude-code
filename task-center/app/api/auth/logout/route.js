// 登出接口 — 清除cookie
const { NextResponse } = require('next/server');
const { clearTokenCookie } = require('../../../../lib/auth');

export async function POST() {
  const response = NextResponse.json({ message: '已登出' });
  clearTokenCookie(response);
  return response;
}
