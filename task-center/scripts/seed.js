#!/usr/bin/env node
// 种子数据脚本 — 生成用户、阶段、任务、模板
const path = require('path');
const fs = require('fs');

// 设置环境变量
process.env.DB_PATH = process.env.DB_PATH || './data/task-center.db';

// 删除旧数据库，重新创建
const dbPath = path.resolve(process.env.DB_PATH);
if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('已删除旧数据库');
}

const { getDb } = require('../lib/db');
const db = getDb();

// ==================== 用户数据 ====================
const users = [
  // CEO
  { name: 'Alex', role: 'ceo', department: '总裁办', manager_id: null, invite_code: 'CEO-ALEX-2024' },
  // Admin
  { name: 'Tina', role: 'admin', department: '运营部', manager_id: 1, invite_code: 'ADM-TINA-2024' },
  // Head — 4个部门负责人
  { name: 'Anzhou', role: 'head', department: '技术部', manager_id: 1, invite_code: 'HEAD-ANZHOU-01' },
  { name: '李明', role: 'head', department: '产品部', manager_id: 1, invite_code: 'HEAD-LIMING-02' },
  { name: '王芳', role: 'head', department: '设计部', manager_id: 1, invite_code: 'HEAD-WANGF-03' },
  { name: '赵强', role: 'head', department: '市场部', manager_id: 1, invite_code: 'HEAD-ZHAOQ-04' },
  // Staff — 技术部 (manager_id=3 → Anzhou)
  { name: '张伟', role: 'staff', department: '技术部', manager_id: 3, invite_code: 'STAFF-ZW-001' },
  { name: '刘洋', role: 'staff', department: '技术部', manager_id: 3, invite_code: 'STAFF-LY-002' },
  { name: '陈静', role: 'staff', department: '技术部', manager_id: 3, invite_code: 'STAFF-CJ-003' },
  // Staff — 产品部 (manager_id=4 → 李明)
  { name: '孙丽', role: 'staff', department: '产品部', manager_id: 4, invite_code: 'STAFF-SL-004' },
  { name: '周杰', role: 'staff', department: '产品部', manager_id: 4, invite_code: 'STAFF-ZJ-005' },
  // Staff — 设计部 (manager_id=5 → 王芳)
  { name: '吴敏', role: 'staff', department: '设计部', manager_id: 5, invite_code: 'STAFF-WM-006' },
  { name: '郑涛', role: 'staff', department: '设计部', manager_id: 5, invite_code: 'STAFF-ZT-007' },
  // Staff — 市场部 (manager_id=6 → 赵强)
  { name: '黄丹', role: 'staff', department: '市场部', manager_id: 6, invite_code: 'STAFF-HD-008' },
  { name: '林峰', role: 'staff', department: '市场部', manager_id: 6, invite_code: 'STAFF-LF-009' },
  { name: '何雪', role: 'staff', department: '市场部', manager_id: 6, invite_code: 'STAFF-HX-010' },
];

const insertUser = db.prepare(`
  INSERT INTO users (name, role, department, manager_id, invite_code)
  VALUES (?, ?, ?, ?, ?)
`);

const insertUsers = db.transaction(() => {
  for (const u of users) {
    insertUser.run(u.name, u.role, u.department, u.manager_id, u.invite_code);
  }
});
insertUsers();
console.log(`✓ 已插入 ${users.length} 个用户`);

// ==================== 阶段数据 ====================
const phases = [
  { name: '规划阶段', sort_order: 1, color: '#4A90D9' },
  { name: '执行阶段', sort_order: 2, color: '#F5A623' },
  { name: '测试阶段', sort_order: 3, color: '#7B68EE' },
  { name: '交付阶段', sort_order: 4, color: '#50C878' },
];

const insertPhase = db.prepare(`
  INSERT INTO phases (name, sort_order, color) VALUES (?, ?, ?)
`);

const insertPhases = db.transaction(() => {
  for (const p of phases) {
    insertPhase.run(p.name, p.sort_order, p.color);
  }
});
insertPhases();
console.log(`✓ 已插入 ${phases.length} 个阶段`);

// ==================== 任务数据 ====================
const tasks = [
  // 规划阶段 (phase_id=1) — 10个任务
  { title: '项目需求分析', description: '收集并分析所有业务需求，输出需求文档', status: 'done', priority: 'urgent', phase_id: 1, assignee_id: 10, creator_id: 4, due_date: '2024-02-15' },
  { title: '技术方案设计', description: '设计系统架构和技术选型方案', status: 'done', priority: 'high', phase_id: 1, assignee_id: 3, creator_id: 1, due_date: '2024-02-20' },
  { title: 'UI/UX设计稿', description: '完成所有页面的UI设计稿', status: 'in_progress', priority: 'high', phase_id: 1, assignee_id: 12, creator_id: 5, due_date: '2024-03-01' },
  { title: '数据库设计', description: '设计数据库表结构和索引策略', status: 'done', priority: 'high', phase_id: 1, assignee_id: 7, creator_id: 3, due_date: '2024-02-18' },
  { title: '项目计划制定', description: '制定详细的项目里程碑和排期', status: 'done', priority: 'medium', phase_id: 1, assignee_id: 4, creator_id: 1, due_date: '2024-02-10' },
  { title: '竞品分析报告', description: '调研竞品功能和市场定位', status: 'done', priority: 'medium', phase_id: 1, assignee_id: 14, creator_id: 6, due_date: '2024-02-12' },
  { title: 'API接口定义', description: '定义所有前后端接口规范', status: 'done', priority: 'high', phase_id: 1, assignee_id: 8, creator_id: 3, due_date: '2024-02-25' },
  { title: '权限体系设计', description: '设计四级权限模型', status: 'done', priority: 'urgent', phase_id: 1, assignee_id: 3, creator_id: 1, due_date: '2024-02-14' },
  { title: '原型图评审', description: '组织产品原型图评审会', status: 'done', priority: 'medium', phase_id: 1, assignee_id: 11, creator_id: 4, due_date: '2024-02-22' },
  { title: '技术预研', description: 'Next.js 14 + SQLite技术预研', status: 'done', priority: 'medium', phase_id: 1, assignee_id: 9, creator_id: 3, due_date: '2024-02-16' },

  // 执行阶段 (phase_id=2) — 12个任务
  { title: '用户登录模块', description: '实现邀请码登录和JWT认证', status: 'done', priority: 'urgent', phase_id: 2, assignee_id: 7, creator_id: 3, due_date: '2024-03-05' },
  { title: '任务CRUD开发', description: '实现任务的增删改查功能', status: 'in_progress', priority: 'urgent', phase_id: 2, assignee_id: 8, creator_id: 3, due_date: '2024-03-10' },
  { title: '看板页面开发', description: '实现主看板页面和4个Tab', status: 'in_progress', priority: 'high', phase_id: 2, assignee_id: 7, creator_id: 3, due_date: '2024-03-15' },
  { title: '评论系统开发', description: '实现任务评论功能', status: 'pending', priority: 'medium', phase_id: 2, assignee_id: 9, creator_id: 3, due_date: '2024-03-12' },
  { title: '附件上传功能', description: '实现文件上传和管理', status: 'pending', priority: 'medium', phase_id: 2, assignee_id: 9, creator_id: 3, due_date: '2024-03-14' },
  { title: '通知系统开发', description: '实现站内通知和催办功能', status: 'pending', priority: 'high', phase_id: 2, assignee_id: 8, creator_id: 3, due_date: '2024-03-16' },
  { title: '导出功能开发', description: '实现CSV导出功能', status: 'pending', priority: 'low', phase_id: 2, assignee_id: 7, creator_id: 3, due_date: '2024-03-18' },
  { title: '设计稿切图', description: '将设计稿切图并标注', status: 'in_progress', priority: 'high', phase_id: 2, assignee_id: 13, creator_id: 5, due_date: '2024-03-08' },
  { title: '图标和素材制作', description: '制作项目所需图标和素材', status: 'pending', priority: 'medium', phase_id: 2, assignee_id: 12, creator_id: 5, due_date: '2024-03-10' },
  { title: '市场推广文案', description: '撰写产品介绍和推广文案', status: 'pending', priority: 'low', phase_id: 2, assignee_id: 14, creator_id: 6, due_date: '2024-03-20' },
  { title: '模板系统开发', description: '实现任务模板创建和应用', status: 'pending', priority: 'medium', phase_id: 2, assignee_id: 8, creator_id: 3, due_date: '2024-03-17' },
  { title: '子任务和依赖开发', description: '实现子任务和任务依赖关系', status: 'blocked', priority: 'high', phase_id: 2, assignee_id: 7, creator_id: 3, due_date: '2024-03-13' },

  // 测试阶段 (phase_id=3) — 10个任务
  { title: '功能测试 — 登录模块', description: '测试邀请码登录全流程', status: 'pending', priority: 'high', phase_id: 3, assignee_id: 10, creator_id: 4, due_date: '2024-03-22' },
  { title: '功能测试 — 任务管理', description: '测试任务CRUD和状态流转', status: 'pending', priority: 'high', phase_id: 3, assignee_id: 11, creator_id: 4, due_date: '2024-03-23' },
  { title: '功能测试 — 权限体系', description: '测试四级权限的数据隔离', status: 'pending', priority: 'urgent', phase_id: 3, assignee_id: 10, creator_id: 4, due_date: '2024-03-24' },
  { title: '性能测试', description: '测试系统响应时间和并发', status: 'pending', priority: 'medium', phase_id: 3, assignee_id: 9, creator_id: 3, due_date: '2024-03-25' },
  { title: '兼容性测试', description: '测试主流浏览器和移动端', status: 'pending', priority: 'medium', phase_id: 3, assignee_id: 12, creator_id: 5, due_date: '2024-03-26' },
  { title: 'UI还原度检查', description: '对比设计稿检查UI还原度', status: 'pending', priority: 'medium', phase_id: 3, assignee_id: 13, creator_id: 5, due_date: '2024-03-25' },
  { title: '安全测试', description: '测试XSS、CSRF等安全漏洞', status: 'pending', priority: 'high', phase_id: 3, assignee_id: 7, creator_id: 3, due_date: '2024-03-27' },
  { title: 'Bug修复汇总', description: '汇总并修复所有测试发现的Bug', status: 'pending', priority: 'urgent', phase_id: 3, assignee_id: 8, creator_id: 3, due_date: '2024-03-30' },
  { title: '用户验收测试', description: '邀请CEO和部门Head进行验收测试', status: 'pending', priority: 'high', phase_id: 3, assignee_id: 4, creator_id: 1, due_date: '2024-04-01' },
  { title: '测试报告编写', description: '编写完整的测试报告', status: 'pending', priority: 'low', phase_id: 3, assignee_id: 11, creator_id: 4, due_date: '2024-04-02' },

  // 交付阶段 (phase_id=4) — 8个任务
  { title: '生产环境部署', description: '部署standalone版本到生产服务器', status: 'pending', priority: 'urgent', phase_id: 4, assignee_id: 7, creator_id: 3, due_date: '2024-04-05' },
  { title: '数据迁移', description: '从旧系统迁移数据', status: 'pending', priority: 'high', phase_id: 4, assignee_id: 8, creator_id: 3, due_date: '2024-04-06' },
  { title: '用户培训', description: '对各部门进行系统使用培训', status: 'pending', priority: 'high', phase_id: 4, assignee_id: 2, creator_id: 1, due_date: '2024-04-08' },
  { title: '操作手册编写', description: '编写用户操作手册', status: 'pending', priority: 'medium', phase_id: 4, assignee_id: 10, creator_id: 4, due_date: '2024-04-07' },
  { title: '监控告警配置', description: '配置系统监控和告警策略', status: 'pending', priority: 'high', phase_id: 4, assignee_id: 9, creator_id: 3, due_date: '2024-04-06' },
  { title: '备份策略制定', description: '制定数据备份和恢复方案', status: 'pending', priority: 'medium', phase_id: 4, assignee_id: 7, creator_id: 3, due_date: '2024-04-04' },
  { title: '上线公告', description: '发布系统上线公告和使用指南', status: 'pending', priority: 'low', phase_id: 4, assignee_id: 15, creator_id: 6, due_date: '2024-04-09' },
  { title: '项目复盘', description: '组织项目复盘会议，总结经验', status: 'pending', priority: 'low', phase_id: 4, assignee_id: 1, creator_id: 1, due_date: '2024-04-15' },
];

const insertTask = db.prepare(`
  INSERT INTO tasks (title, description, status, priority, phase_id, assignee_id, creator_id, due_date)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertTasks = db.transaction(() => {
  for (const t of tasks) {
    insertTask.run(t.title, t.description, t.status, t.priority, t.phase_id, t.assignee_id, t.creator_id, t.due_date);
  }
});
insertTasks();
console.log(`✓ 已插入 ${tasks.length} 个任务`);

// ==================== 任务依赖关系 ====================
const dependencies = [
  { task_id: 3, depends_on_id: 1 },   // UI设计 依赖 需求分析
  { task_id: 4, depends_on_id: 2 },   // 数据库设计 依赖 技术方案
  { task_id: 7, depends_on_id: 4 },   // API定义 依赖 数据库设计
  { task_id: 11, depends_on_id: 8 },  // 登录模块 依赖 权限体系设计
  { task_id: 12, depends_on_id: 7 },  // 任务CRUD 依赖 API定义
  { task_id: 13, depends_on_id: 3 },  // 看板页面 依赖 UI设计
  { task_id: 22, depends_on_id: 12 }, // 子任务依赖 依赖 任务CRUD
];

const insertDep = db.prepare('INSERT INTO task_dependencies (task_id, depends_on_id) VALUES (?, ?)');
const insertDeps = db.transaction(() => {
  for (const d of dependencies) {
    insertDep.run(d.task_id, d.depends_on_id);
  }
});
insertDeps();
console.log(`✓ 已插入 ${dependencies.length} 条任务依赖`);

// ==================== 模板数据 ====================
const templates = [
  {
    name: '功能开发模板',
    description: '标准功能开发流程模板',
    task_data: JSON.stringify({
      tasks: [
        { title: '需求分析', priority: 'high', status: 'pending' },
        { title: '技术设计', priority: 'high', status: 'pending' },
        { title: '编码实现', priority: 'urgent', status: 'pending' },
        { title: '代码审查', priority: 'medium', status: 'pending' },
        { title: '测试验证', priority: 'high', status: 'pending' },
      ],
    }),
    creator_id: 3,
  },
  {
    name: 'Bug修复模板',
    description: 'Bug修复标准流程',
    task_data: JSON.stringify({
      tasks: [
        { title: '问题复现', priority: 'urgent', status: 'pending' },
        { title: '原因分析', priority: 'high', status: 'pending' },
        { title: '修复实现', priority: 'urgent', status: 'pending' },
        { title: '回归测试', priority: 'high', status: 'pending' },
      ],
    }),
    creator_id: 3,
  },
  {
    name: '市场活动模板',
    description: '市场推广活动流程',
    task_data: JSON.stringify({
      tasks: [
        { title: '活动策划', priority: 'high', status: 'pending' },
        { title: '文案撰写', priority: 'medium', status: 'pending' },
        { title: '素材设计', priority: 'medium', status: 'pending' },
        { title: '渠道发布', priority: 'high', status: 'pending' },
        { title: '效果分析', priority: 'medium', status: 'pending' },
      ],
    }),
    creator_id: 6,
  },
];

const insertTemplate = db.prepare(`
  INSERT INTO templates (name, description, task_data, creator_id) VALUES (?, ?, ?, ?)
`);
const insertTemplates = db.transaction(() => {
  for (const t of templates) {
    insertTemplate.run(t.name, t.description, t.task_data, t.creator_id);
  }
});
insertTemplates();
console.log(`✓ 已插入 ${templates.length} 个模板`);

// ==================== 打印邀请码清单 ====================
console.log('\n========================================');
console.log('  德湃任务中心 V2 — 邀请码清单');
console.log('========================================\n');
console.log('角色      | 姓名     | 部门     | 邀请码');
console.log('----------|----------|----------|------------------');
for (const u of users) {
  const role = u.role.toUpperCase().padEnd(8);
  const name = u.name.padEnd(8);
  const dept = u.department.padEnd(8);
  console.log(`${role} | ${name} | ${dept} | ${u.invite_code}`);
}
console.log('\n========================================');
console.log(`总计: ${users.length} 个用户, ${phases.length} 个阶段, ${tasks.length} 个任务, ${templates.length} 个模板`);
console.log('========================================\n');

db.close();
