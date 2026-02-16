// 四级权限管理模块
// CEO(alex): 全部权限
// Admin(tina): 看全部，催办，导出，不能删除
// Head(anzhou): 看自己+部门下属
// Staff: 只看自己的，只改状态/评论/上传

const { getDb } = require('./db');

// 获取用户的下属ID列表（含自己）
function getSubordinateIds(userId) {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) return [];

  if (user.role === 'ceo' || user.role === 'admin') {
    // CEO和Admin可以看所有人
    return db.prepare('SELECT id FROM users').all().map(u => u.id);
  }

  if (user.role === 'head') {
    // Head可以看自己和部门下属
    const subordinates = db.prepare(
      'SELECT id FROM users WHERE manager_id = ? OR id = ?'
    ).all(userId, userId);
    return subordinates.map(u => u.id);
  }

  // Staff只看自己
  return [userId];
}

// 能否查看某个任务
function canViewTask(user, task) {
  if (!user) return false;
  if (user.role === 'ceo' || user.role === 'admin') return true;

  const visibleIds = getSubordinateIds(user.id);
  return visibleIds.includes(task.assignee_id) || visibleIds.includes(task.creator_id);
}

// 能否编辑某个任务（全字段）
function canEditTask(user, task) {
  if (!user) return false;
  if (user.role === 'ceo') return true;
  if (user.role === 'admin') return true;
  if (user.role === 'head') {
    // Head可以编辑自己和下属的任务
    const visibleIds = getSubordinateIds(user.id);
    return visibleIds.includes(task.assignee_id);
  }
  // Staff只能改自己任务的状态
  return false;
}

// Staff能否修改任务状态（Staff的有限编辑权限）
function canUpdateStatus(user, task) {
  if (!user) return false;
  if (user.role === 'ceo' || user.role === 'admin' || user.role === 'head') return true;
  // Staff只能改自己被分配的任务的状态
  return task.assignee_id === user.id;
}

// 能否删除任务
function canDeleteTask(user) {
  if (!user) return false;
  // 只有CEO能删除
  return user.role === 'ceo';
}

// 能否导出
function canExport(user) {
  if (!user) return false;
  return user.role === 'ceo' || user.role === 'admin';
}

// 能否催办
function canRemind(user) {
  if (!user) return false;
  return user.role === 'ceo' || user.role === 'admin';
}

// 能否创建任务
function canCreateTask(user) {
  if (!user) return false;
  return user.role === 'ceo' || user.role === 'admin' || user.role === 'head';
}

// 能否评论
function canComment(user) {
  if (!user) return false;
  return true; // 所有角色都能评论
}

// 能否上传附件
function canUpload(user) {
  if (!user) return false;
  return true; // 所有角色都能上传
}

module.exports = {
  getSubordinateIds,
  canViewTask,
  canEditTask,
  canUpdateStatus,
  canDeleteTask,
  canExport,
  canRemind,
  canCreateTask,
  canComment,
  canUpload,
};
