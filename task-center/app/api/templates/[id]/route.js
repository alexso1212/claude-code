// 单个模板详情接口
const { NextResponse } = require('next/server');
const { getDb } = require('../../../../lib/db');
const { getSession } = require('../../../../lib/auth');

// GET — 获取模板详情
export async function GET(request, { params }) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const db = getDb();
  const template = db.prepare(`
    SELECT t.*, u.name as creator_name
    FROM templates t LEFT JOIN users u ON t.creator_id = u.id
    WHERE t.id = ?
  `).get(params.id);

  if (!template) {
    return NextResponse.json({ error: '模板不存在' }, { status: 404 });
  }

  return NextResponse.json({ template });
}
