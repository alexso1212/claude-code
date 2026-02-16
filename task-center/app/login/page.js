'use client';
// 登录页 — 邀请码登录
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '登录失败');
        return;
      }

      router.push('/');
    } catch {
      setError('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1B3A5C 0%, #2d5a8e 100%)',
      padding: '20px',
    }}>
      <div style={{
        background: '#fff',
        borderRadius: '16px',
        padding: '48px 40px',
        width: '100%',
        maxWidth: '400px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            background: '#1B3A5C',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: '28px',
            color: '#fff',
            fontWeight: 'bold',
          }}>
            德
          </div>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#1B3A5C',
            margin: '0 0 8px',
          }}>
            德湃任务中心
          </h1>
          <p style={{ color: '#999', fontSize: '14px', margin: 0 }}>
            请输入邀请码登录
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="请输入邀请码"
              style={{
                width: '100%',
                padding: '14px 16px',
                fontSize: '16px',
                border: '2px solid #e0e0e0',
                borderRadius: '10px',
                outline: 'none',
                transition: 'border-color 0.2s',
                boxSizing: 'border-box',
                background: '#fafafa',
              }}
              onFocus={(e) => e.target.style.borderColor = '#1B3A5C'}
              onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
              autoFocus
            />
          </div>

          {error && (
            <div style={{
              color: '#e74c3c',
              fontSize: '14px',
              marginBottom: '16px',
              padding: '10px 14px',
              background: '#fdf0ef',
              borderRadius: '8px',
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !inviteCode.trim()}
            style={{
              width: '100%',
              padding: '14px',
              fontSize: '16px',
              fontWeight: '600',
              color: '#fff',
              background: loading || !inviteCode.trim() ? '#a0b4c8' : '#1B3A5C',
              border: 'none',
              borderRadius: '10px',
              cursor: loading || !inviteCode.trim() ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
            }}
          >
            {loading ? '登录中...' : '登 录'}
          </button>
        </form>
      </div>
    </div>
  );
}
