// JWT认证模块
const { SignJWT, jwtVerify } = require('jose');
const { cookies } = require('next/headers');
const { getDb } = require('./db');

const COOKIE_NAME = 'token';
// JWT密钥：从环境变量读取，编码为Uint8Array
function getSecret() {
  const secret = process.env.JWT_SECRET || 'depai-default-secret';
  return new TextEncoder().encode(secret);
}

// 签发JWT令牌
async function signToken(payload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
  return token;
}

// 验证JWT令牌
async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

// 从请求中获取当前登录用户
async function getSession(request) {
  let token = null;

  // 从cookie中获取token
  if (request?.cookies) {
    // Next.js Request对象
    token = request.cookies.get(COOKIE_NAME)?.value;
  }

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload || !payload.userId) return null;

  // 从数据库查询用户信息
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.userId);
  return user || null;
}

// 设置登录cookie的响应头
function setTokenCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7天
    path: '/',
  });
}

// 清除登录cookie
function clearTokenCookie(response) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
}

module.exports = { signToken, verifyToken, getSession, setTokenCookie, clearTokenCookie, COOKIE_NAME };
