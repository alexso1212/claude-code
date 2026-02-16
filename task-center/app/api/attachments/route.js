// 附件上传接口
const { NextResponse } = require('next/server');
const { getDb } = require('../../../lib/db');
const { getSession } = require('../../../lib/auth');
const { canUpload } = require('../../../lib/permissions');
const path = require('path');
const fs = require('fs');

// POST — 上传附件
export async function POST(request) {
  const user = await getSession(request);
  if (!user) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  if (!canUpload(user)) {
    return NextResponse.json({ error: '没有上传权限' }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const taskId = formData.get('task_id');

    if (!file || !taskId) {
      return NextResponse.json({ error: '缺少文件或任务ID' }, { status: 400 });
    }

    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return NextResponse.json({ error: '任务不存在' }, { status: 404 });
    }

    // 保存文件
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const timestamp = Date.now();
    const safeFilename = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9._\u4e00-\u9fff-]/g, '_')}`;
    const filepath = path.join(uploadDir, safeFilename);

    const bytes = await file.arrayBuffer();
    fs.writeFileSync(filepath, Buffer.from(bytes));

    const result = db.prepare(`
      INSERT INTO attachments (task_id, user_id, filename, filepath, size)
      VALUES (?, ?, ?, ?, ?)
    `).run(taskId, user.id, file.name, `/uploads/${safeFilename}`, file.size);

    const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json({ attachment }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: '上传失败' }, { status: 500 });
  }
}
