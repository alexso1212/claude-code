'use client';
// 主看板页 — 总览/我的任务/全部任务/人员 四个Tab
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// 状态配置
const STATUS_MAP = {
  pending: { label: '待处理', color: '#95a5a6', bg: '#f0f0f0' },
  in_progress: { label: '进行中', color: '#3498db', bg: '#ebf5fb' },
  review: { label: '待审核', color: '#f39c12', bg: '#fef9e7' },
  done: { label: '已完成', color: '#27ae60', bg: '#eafaf1' },
  blocked: { label: '已阻塞', color: '#e74c3c', bg: '#fdedec' },
};

const PRIORITY_MAP = {
  urgent: { label: '紧急', color: '#e74c3c' },
  high: { label: '高', color: '#f39c12' },
  medium: { label: '中', color: '#3498db' },
  low: { label: '低', color: '#95a5a6' },
};

const TABS = [
  { key: 'overview', label: '总览' },
  { key: 'my', label: '我的任务' },
  { key: 'all', label: '全部任务' },
  { key: 'people', label: '人员' },
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [phases, setPhases] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetail, setTaskDetail] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);

  // 获取当前用户
  const fetchUser = useCallback(async () => {
    const res = await fetch('/api/auth/me');
    if (!res.ok) { router.push('/login'); return; }
    const data = await res.json();
    setUser(data.user);
    setUnreadCount(data.unreadCount);
  }, [router]);

  // 获取任务列表
  const fetchTasks = useCallback(async () => {
    const res = await fetch('/api/tasks');
    if (!res.ok) return;
    const data = await res.json();
    setTasks(data.tasks);
    setPhases(data.phases);
    setUsers(data.users);
    setLoading(false);
  }, []);

  // 获取通知
  const fetchNotifications = useCallback(async () => {
    const res = await fetch('/api/notifications');
    if (!res.ok) return;
    const data = await res.json();
    setNotifications(data.notifications);
    setUnreadCount(data.unreadCount);
  }, []);

  useEffect(() => {
    fetchUser().then(fetchTasks);
  }, [fetchUser, fetchTasks]);

  // 获取任务详情
  const openTaskDetail = async (taskId) => {
    setSelectedTask(taskId);
    const res = await fetch(`/api/tasks/${taskId}`);
    if (res.ok) {
      const data = await res.json();
      setTaskDetail(data);
    }
  };

  // 更新任务状态
  const updateTaskStatus = async (taskId, newStatus) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      fetchTasks();
      if (selectedTask === taskId) openTaskDetail(taskId);
    }
  };

  // 添加评论
  const addComment = async () => {
    if (!commentText.trim() || !selectedTask) return;
    await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: selectedTask, content: commentText }),
    });
    setCommentText('');
    openTaskDetail(selectedTask);
  };

  // 催办
  const sendReminder = async (taskId) => {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remind', task_id: taskId }),
    });
    if (res.ok) alert('催办通知已发送');
  };

  // 导出
  const handleExport = () => {
    window.open('/api/export', '_blank');
  };

  // 登出
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  // 标记全部通知已读
  const markAllRead = async () => {
    await fetch('/api/notifications', { method: 'PUT' });
    setUnreadCount(0);
    fetchNotifications();
  };

  // 创建任务
  const handleCreateTask = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.get('title'),
        description: form.get('description'),
        priority: form.get('priority'),
        phase_id: form.get('phase_id') || null,
        assignee_id: form.get('assignee_id') || null,
        due_date: form.get('due_date') || null,
      }),
    });
    if (res.ok) {
      setShowCreateForm(false);
      fetchTasks();
    }
  };

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <p style={{ color: '#999', fontSize: '16px' }}>加载中...</p>
      </div>
    );
  }

  // 我的任务
  const myTasks = tasks.filter(t => t.assignee_id === user.id);
  const canSeeAll = user.role === 'ceo' || user.role === 'admin';

  return (
    <div style={{ minHeight: '100vh', background: '#F4F2ED' }}>
      {/* 顶部导航栏 */}
      <header style={{
        background: '#1B3A5C',
        color: '#fff',
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '36px', height: '36px', background: 'rgba(255,255,255,0.2)',
            borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 'bold', fontSize: '18px',
          }}>德</div>
          <span style={{ fontWeight: '600', fontSize: '18px' }}>德湃任务中心</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {canSeeAll && (
            <button onClick={handleExport} style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff',
              padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px',
            }}>导出</button>
          )}
          {/* 通知铃铛 */}
          <div style={{ position: 'relative' }}>
            <button onClick={() => { setShowNotifications(!showNotifications); fetchNotifications(); }}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '20px', position: 'relative' }}>
              🔔
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute', top: '-4px', right: '-6px',
                  background: '#e74c3c', color: '#fff', fontSize: '11px',
                  borderRadius: '10px', padding: '1px 5px', minWidth: '16px', textAlign: 'center',
                }}>{unreadCount}</span>
              )}
            </button>
            {/* 通知下拉 */}
            {showNotifications && (
              <div style={{
                position: 'absolute', top: '36px', right: 0, width: '320px', maxHeight: '400px',
                background: '#fff', borderRadius: '12px', boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                overflow: 'auto', zIndex: 200, color: '#333',
              }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '600' }}>通知</span>
                  <button onClick={markAllRead} style={{
                    background: 'none', border: 'none', color: '#1B3A5C', cursor: 'pointer', fontSize: '13px',
                  }}>全部已读</button>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ padding: '20px', textAlign: 'center', color: '#999' }}>暂无通知</p>
                ) : notifications.map(n => (
                  <div key={n.id} style={{
                    padding: '12px 16px', borderBottom: '1px solid #f5f5f5',
                    background: n.is_read ? '#fff' : '#f0f7ff',
                  }}>
                    <p style={{ margin: '0 0 4px', fontSize: '14px' }}>{n.content}</p>
                    <span style={{ fontSize: '12px', color: '#999' }}>{n.created_at}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* 用户信息 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: '14px',
            }}>{user.name[0]}</div>
            <span style={{ fontSize: '14px' }}>{user.name}</span>
            <button onClick={handleLogout} style={{
              background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)',
              cursor: 'pointer', fontSize: '12px', marginLeft: '4px',
            }}>退出</button>
          </div>
        </div>
      </header>

      {/* Tab栏 */}
      <div style={{
        background: '#fff', padding: '0 20px',
        borderBottom: '1px solid #e8e8e8',
        display: 'flex', gap: '0', overflowX: 'auto',
      }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '14px 20px', border: 'none', background: 'none',
            fontSize: '15px', fontWeight: activeTab === tab.key ? '600' : '400',
            color: activeTab === tab.key ? '#1B3A5C' : '#666',
            borderBottom: activeTab === tab.key ? '3px solid #1B3A5C' : '3px solid transparent',
            cursor: 'pointer', whiteSpace: 'nowrap',
          }}>
            {tab.label}
          </button>
        ))}
        {(user.role === 'ceo' || user.role === 'admin' || user.role === 'head') && (
          <button onClick={() => setShowCreateForm(true)} style={{
            marginLeft: 'auto', padding: '8px 16px', background: '#1B3A5C',
            color: '#fff', border: 'none', borderRadius: '8px',
            cursor: 'pointer', fontSize: '14px', fontWeight: '500',
            alignSelf: 'center', margin: '8px 0 8px auto',
          }}>+ 新建任务</button>
        )}
      </div>

      {/* 主内容区 */}
      <main style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        {activeTab === 'overview' && <OverviewTab tasks={tasks} phases={phases} users={users} user={user} />}
        {activeTab === 'my' && <MyTasksTab tasks={myTasks} onStatusChange={updateTaskStatus} onOpenDetail={openTaskDetail} user={user} onRemind={sendReminder} />}
        {activeTab === 'all' && <AllTasksTab tasks={tasks} phases={phases} onStatusChange={updateTaskStatus} onOpenDetail={openTaskDetail} user={user} onRemind={sendReminder} />}
        {activeTab === 'people' && <PeopleTab tasks={tasks} users={users} onOpenDetail={openTaskDetail} />}
      </main>

      {/* 任务详情弹窗 */}
      {selectedTask && taskDetail && (
        <TaskDetailModal
          detail={taskDetail}
          user={user}
          onClose={() => { setSelectedTask(null); setTaskDetail(null); }}
          onStatusChange={updateTaskStatus}
          onRemind={sendReminder}
          commentText={commentText}
          setCommentText={setCommentText}
          onAddComment={addComment}
        />
      )}

      {/* 新建任务弹窗 */}
      {showCreateForm && (
        <CreateTaskModal
          phases={phases}
          users={users}
          onClose={() => setShowCreateForm(false)}
          onSubmit={handleCreateTask}
        />
      )}
    </div>
  );
}

// ==================== 总览Tab ====================
function OverviewTab({ tasks, phases, user }) {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
  const blockedTasks = tasks.filter(t => t.status === 'blocked').length;
  const overdueTasks = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done').length;

  const statsCards = [
    { label: '总任务', value: totalTasks, color: '#1B3A5C' },
    { label: '进行中', value: inProgressTasks, color: '#3498db' },
    { label: '已完成', value: doneTasks, color: '#27ae60' },
    { label: '已阻塞', value: blockedTasks, color: '#e74c3c' },
    { label: '已逾期', value: overdueTasks, color: '#f39c12' },
  ];

  return (
    <div>
      {/* 统计卡片 */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
        gap: '12px', marginBottom: '24px',
      }}>
        {statsCards.map(card => (
          <div key={card.label} style={{
            background: '#fff', borderRadius: '12px', padding: '20px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#999' }}>{card.label}</p>
            <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* 阶段进度 */}
      <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <h3 style={{ margin: '0 0 20px', fontSize: '16px', color: '#1B3A5C' }}>阶段进度</h3>
        {phases.map(phase => {
          const phaseTasks = tasks.filter(t => t.phase_id === phase.id);
          const phaseTotal = phaseTasks.length;
          const phaseDone = phaseTasks.filter(t => t.status === 'done').length;
          const percent = phaseTotal ? Math.round((phaseDone / phaseTotal) * 100) : 0;
          return (
            <div key={phase.id} style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '14px', fontWeight: '500' }}>
                  <span style={{
                    display: 'inline-block', width: '10px', height: '10px',
                    borderRadius: '50%', background: phase.color, marginRight: '8px',
                  }}></span>
                  {phase.name}
                </span>
                <span style={{ fontSize: '13px', color: '#999' }}>{phaseDone}/{phaseTotal} ({percent}%)</span>
              </div>
              <div style={{ height: '8px', background: '#f0f0f0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${percent}%`,
                  background: phase.color, borderRadius: '4px',
                  transition: 'width 0.3s',
                }}></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== 我的任务Tab ====================
function MyTasksTab({ tasks, onStatusChange, onOpenDetail, user, onRemind }) {
  const statusGroups = ['pending', 'in_progress', 'review', 'done', 'blocked'];

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
      gap: '16px', alignItems: 'start',
    }}>
      {statusGroups.map(status => {
        const statusTasks = tasks.filter(t => t.status === status);
        const cfg = STATUS_MAP[status];
        return (
          <div key={status} style={{
            background: '#fff', borderRadius: '12px', padding: '16px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px',
            }}>
              <span style={{
                width: '10px', height: '10px', borderRadius: '50%', background: cfg.color,
              }}></span>
              <span style={{ fontWeight: '600', fontSize: '14px' }}>{cfg.label}</span>
              <span style={{
                fontSize: '12px', color: '#999',
                background: '#f5f5f5', borderRadius: '10px', padding: '2px 8px',
              }}>{statusTasks.length}</span>
            </div>
            {statusTasks.length === 0 ? (
              <p style={{ color: '#ccc', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>暂无任务</p>
            ) : statusTasks.map(task => (
              <TaskCard key={task.id} task={task} onOpenDetail={onOpenDetail}
                onStatusChange={onStatusChange} user={user} onRemind={onRemind} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ==================== 全部任务Tab ====================
function AllTasksTab({ tasks, phases, onStatusChange, onOpenDetail, user, onRemind }) {
  const [filterPhase, setFilterPhase] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  let filtered = tasks;
  if (filterPhase) filtered = filtered.filter(t => String(t.phase_id) === filterPhase);
  if (filterStatus) filtered = filtered.filter(t => t.status === filterStatus);

  return (
    <div>
      {/* 筛选栏 */}
      <div style={{
        display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap',
      }}>
        <select value={filterPhase} onChange={e => setFilterPhase(e.target.value)} style={selectStyle}>
          <option value="">全部阶段</option>
          {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={selectStyle}>
          <option value="">全部状态</option>
          {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {/* 任务列表 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {filtered.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>暂无任务</p>
        ) : filtered.map(task => (
          <TaskCard key={task.id} task={task} onOpenDetail={onOpenDetail}
            onStatusChange={onStatusChange} user={user} onRemind={onRemind} showAssignee />
        ))}
      </div>
    </div>
  );
}

// ==================== 人员Tab ====================
function PeopleTab({ tasks, users, onOpenDetail }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {users.map(u => {
        const userTasks = tasks.filter(t => t.assignee_id === u.id);
        const done = userTasks.filter(t => t.status === 'done').length;
        const inProgress = userTasks.filter(t => t.status === 'in_progress').length;
        return (
          <div key={u.id} style={{
            background: '#fff', borderRadius: '12px', padding: '20px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '50%', background: '#1B3A5C',
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: '600', fontSize: '16px',
              }}>{u.name[0]}</div>
              <div>
                <p style={{ margin: 0, fontWeight: '600', fontSize: '15px' }}>{u.name}</p>
                <p style={{ margin: 0, fontSize: '12px', color: '#999' }}>{u.department} · {u.role.toUpperCase()}</p>
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <span style={{ fontSize: '13px', color: '#999' }}>
                  {done}/{userTasks.length} 完成 · {inProgress} 进行中
                </span>
              </div>
            </div>
            {userTasks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {userTasks.slice(0, 5).map(task => (
                  <div key={task.id} onClick={() => onOpenDetail(task.id)} style={{
                    padding: '8px 12px', background: '#fafafa', borderRadius: '8px',
                    cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}>
                    <span style={{ fontSize: '13px' }}>{task.title}</span>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
                {userTasks.length > 5 && (
                  <p style={{ fontSize: '12px', color: '#999', textAlign: 'center', margin: '4px 0 0' }}>
                    还有 {userTasks.length - 5} 个任务...
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ==================== 任务卡片组件 ====================
function TaskCard({ task, onOpenDetail, onStatusChange, user, onRemind, showAssignee }) {
  const priorityCfg = PRIORITY_MAP[task.priority];
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

  return (
    <div onClick={() => onOpenDetail(task.id)} style={{
      padding: '14px', background: '#fafafa', borderRadius: '10px',
      cursor: 'pointer', marginBottom: '8px', border: '1px solid #f0f0f0',
      borderLeft: `4px solid ${priorityCfg.color}`,
      transition: 'box-shadow 0.2s',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <span style={{ fontSize: '14px', fontWeight: '500', flex: 1 }}>{task.title}</span>
        <StatusBadge status={task.status} />
      </div>
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{
          fontSize: '11px', color: priorityCfg.color,
          background: `${priorityCfg.color}15`, padding: '2px 6px', borderRadius: '4px',
        }}>{priorityCfg.label}</span>
        {task.phase_name && (
          <span style={{ fontSize: '11px', color: '#666' }}>{task.phase_name}</span>
        )}
        {showAssignee && task.assignee_name && (
          <span style={{ fontSize: '11px', color: '#999' }}>{task.assignee_name}</span>
        )}
        {task.due_date && (
          <span style={{ fontSize: '11px', color: isOverdue ? '#e74c3c' : '#999', marginLeft: 'auto' }}>
            {isOverdue ? '⚠ ' : ''}{task.due_date}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
        {task.subtask_count > 0 && (
          <span style={{ fontSize: '11px', color: '#999' }}>
            子任务 {task.subtask_done_count}/{task.subtask_count}
          </span>
        )}
        {task.comment_count > 0 && (
          <span style={{ fontSize: '11px', color: '#999' }}>💬 {task.comment_count}</span>
        )}
        {(user.role === 'ceo' || user.role === 'admin') && task.status !== 'done' && (
          <button onClick={(e) => { e.stopPropagation(); onRemind(task.id); }} style={{
            marginLeft: 'auto', fontSize: '11px', color: '#f39c12',
            background: 'none', border: '1px solid #f39c12', padding: '2px 8px',
            borderRadius: '4px', cursor: 'pointer',
          }}>催办</button>
        )}
      </div>
    </div>
  );
}

// ==================== 状态标签组件 ====================
function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { label: status, color: '#999', bg: '#f0f0f0' };
  return (
    <span style={{
      fontSize: '11px', color: cfg.color, background: cfg.bg,
      padding: '2px 8px', borderRadius: '10px', whiteSpace: 'nowrap',
    }}>{cfg.label}</span>
  );
}

// ==================== 任务详情弹窗 ====================
function TaskDetailModal({ detail, user, onClose, onStatusChange, onRemind, commentText, setCommentText, onAddComment }) {
  const { task, subtasks, dependencies, comments, attachments } = detail;
  const priorityCfg = PRIORITY_MAP[task.priority] || {};

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 300, padding: '20px',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '640px',
        maxHeight: '80vh', overflow: 'auto', padding: '28px',
      }}>
        {/* 标题和关闭 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#1B3A5C' }}>{task.title}</h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge status={task.status} />
              <span style={{ fontSize: '12px', color: priorityCfg.color }}>{priorityCfg.label}优先级</span>
              {task.phase_name && <span style={{ fontSize: '12px', color: '#666' }}>{task.phase_name}</span>}
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#999',
          }}>×</button>
        </div>

        {/* 描述 */}
        {task.description && (
          <p style={{ color: '#666', fontSize: '14px', lineHeight: '1.6', marginBottom: '20px' }}>{task.description}</p>
        )}

        {/* 基本信息 */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px',
          marginBottom: '20px', padding: '16px', background: '#fafafa', borderRadius: '10px',
        }}>
          <InfoItem label="负责人" value={task.assignee_name || '未分配'} />
          <InfoItem label="创建人" value={task.creator_name || '-'} />
          <InfoItem label="截止日期" value={task.due_date || '未设置'} />
          <InfoItem label="创建时间" value={task.created_at?.slice(0, 10) || '-'} />
        </div>

        {/* 状态切换 */}
        <div style={{ marginBottom: '20px' }}>
          <p style={{ fontSize: '13px', color: '#999', marginBottom: '8px' }}>切换状态</p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {Object.entries(STATUS_MAP).map(([key, cfg]) => (
              <button key={key} onClick={() => onStatusChange(task.id, key)} style={{
                padding: '6px 12px', fontSize: '12px', borderRadius: '6px',
                border: task.status === key ? `2px solid ${cfg.color}` : '1px solid #e0e0e0',
                background: task.status === key ? cfg.bg : '#fff',
                color: cfg.color, cursor: 'pointer', fontWeight: task.status === key ? '600' : '400',
              }}>{cfg.label}</button>
            ))}
          </div>
        </div>

        {/* 催办按钮 */}
        {(user.role === 'ceo' || user.role === 'admin') && task.status !== 'done' && (
          <button onClick={() => onRemind(task.id)} style={{
            width: '100%', padding: '10px', background: '#fff3e0',
            color: '#f39c12', border: '1px solid #f39c12', borderRadius: '8px',
            cursor: 'pointer', fontWeight: '500', marginBottom: '20px',
          }}>📢 发送催办通知</button>
        )}

        {/* 子任务 */}
        {subtasks.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>子任务 ({subtasks.length})</p>
            {subtasks.map(st => (
              <div key={st.id} style={{
                padding: '8px 12px', background: '#fafafa', borderRadius: '8px',
                marginBottom: '4px', display: 'flex', justifyContent: 'space-between',
              }}>
                <span style={{
                  fontSize: '13px',
                  textDecoration: st.status === 'done' ? 'line-through' : 'none',
                  color: st.status === 'done' ? '#999' : '#333',
                }}>{st.title}</span>
                <StatusBadge status={st.status} />
              </div>
            ))}
          </div>
        )}

        {/* 依赖 */}
        {dependencies.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>依赖任务 ({dependencies.length})</p>
            {dependencies.map(d => (
              <div key={d.id} style={{
                padding: '8px 12px', background: '#fafafa', borderRadius: '8px',
                marginBottom: '4px', display: 'flex', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: '13px' }}>← {d.depends_on_title}</span>
                <StatusBadge status={d.depends_on_status} />
              </div>
            ))}
          </div>
        )}

        {/* 附件 */}
        {attachments.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>附件 ({attachments.length})</p>
            {attachments.map(a => (
              <div key={a.id} style={{
                padding: '8px 12px', background: '#fafafa', borderRadius: '8px',
                marginBottom: '4px', display: 'flex', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: '13px' }}>📎 {a.filename}</span>
                <span style={{ fontSize: '11px', color: '#999' }}>{a.user_name}</span>
              </div>
            ))}
          </div>
        )}

        {/* 评论 */}
        <div>
          <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>评论 ({comments.length})</p>
          {comments.map(c => (
            <div key={c.id} style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#1B3A5C' }}>{c.user_name}</span>
                <span style={{ fontSize: '11px', color: '#999' }}>{c.user_role}</span>
                <span style={{ fontSize: '11px', color: '#ccc', marginLeft: 'auto' }}>{c.created_at}</span>
              </div>
              <p style={{ margin: 0, fontSize: '14px', color: '#555', lineHeight: '1.5' }}>{c.content}</p>
            </div>
          ))}
          {/* 添加评论 */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <input value={commentText} onChange={e => setCommentText(e.target.value)}
              placeholder="输入评论..." onKeyDown={e => e.key === 'Enter' && onAddComment()}
              style={{
                flex: 1, padding: '10px 14px', border: '1px solid #e0e0e0',
                borderRadius: '8px', fontSize: '14px', outline: 'none',
              }} />
            <button onClick={onAddComment} style={{
              padding: '10px 20px', background: '#1B3A5C', color: '#fff',
              border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px',
            }}>发送</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== 创建任务弹窗 ====================
function CreateTaskModal({ phases, users, onClose, onSubmit }) {
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 300, padding: '20px',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '500px',
        padding: '28px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#1B3A5C' }}>新建任务</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#999' }}>×</button>
        </div>
        <form onSubmit={onSubmit}>
          <FormField label="任务标题" required>
            <input name="title" required placeholder="输入任务标题" style={inputStyle} />
          </FormField>
          <FormField label="描述">
            <textarea name="description" placeholder="输入任务描述" rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
          </FormField>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <FormField label="优先级">
              <select name="priority" defaultValue="medium" style={inputStyle}>
                {Object.entries(PRIORITY_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </FormField>
            <FormField label="阶段">
              <select name="phase_id" style={inputStyle}>
                <option value="">选择阶段</option>
                {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <FormField label="负责人">
              <select name="assignee_id" style={inputStyle}>
                <option value="">选择负责人</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.department})</option>)}
              </select>
            </FormField>
            <FormField label="截止日期">
              <input name="due_date" type="date" style={inputStyle} />
            </FormField>
          </div>
          <button type="submit" style={{
            width: '100%', padding: '14px', background: '#1B3A5C',
            color: '#fff', border: 'none', borderRadius: '10px',
            cursor: 'pointer', fontSize: '16px', fontWeight: '600', marginTop: '8px',
          }}>创建任务</button>
        </form>
      </div>
    </div>
  );
}

// ==================== 辅助组件 ====================
function InfoItem({ label, value }) {
  return (
    <div>
      <span style={{ fontSize: '12px', color: '#999' }}>{label}</span>
      <p style={{ margin: '2px 0 0', fontSize: '14px', fontWeight: '500' }}>{value}</p>
    </div>
  );
}

function FormField({ label, required, children }) {
  return (
    <div style={{ marginBottom: '16px' }}>
      <label style={{ display: 'block', fontSize: '13px', color: '#666', marginBottom: '6px' }}>
        {label} {required && <span style={{ color: '#e74c3c' }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box',
  background: '#fafafa',
};

const selectStyle = {
  padding: '8px 12px',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  fontSize: '13px',
  outline: 'none',
  background: '#fff',
};
