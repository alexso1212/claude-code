// 根布局
export const metadata = {
  title: '德湃任务中心',
  description: '德湃任务中心 V2 — 团队任务管理系统',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body style={{
        margin: 0,
        padding: 0,
        fontFamily: "-apple-system, 'PingFang SC', 'Noto Sans SC', 'Helvetica Neue', sans-serif",
        backgroundColor: '#F4F2ED',
        color: '#333',
        WebkitFontSmoothing: 'antialiased',
      }}>
        {children}
      </body>
    </html>
  );
}
