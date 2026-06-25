# Mini Twitter

A minimal Twitter clone built with **React** (frontend) + **Express** (backend) + **SQLite**, all in **TypeScript**.

## Features

- **用户系统**
  - 注册（用户名 + 邮箱 + 密码 ≥ 6 位）
  - 登录（邮箱 + 密码，JWT 认证）
  - 登出
  - 个人资料页（查看自己或他人的主页，含历史推文）

- **推文系统**
  - 发布推文（最多 280 字符，带字数计数器）
  - 时间线（按创建时间倒序，显示用户名和关注状态标签）
  - 删除自己的推文（二次确认，他人推文不可删）
  - 个人主页展示该用户所有历史推文

- **社交功能**
  - 关注 / 取关其他用户
  - 资料页 Follow / Unfollow 按钮
  - 时间线中显示已关注用户标签（FOLLOWING）

- **导航与路由**
  - 首页 → 时间线（需登录）
  - 登录 / 注册页（已登录用户自动重定向）
  - 点击用户名或头像跳转个人主页
  - 点击"Mini Twitter" logo 回时间线
  - 未登录状态自动跳转至登录页

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS 4 |
| Routing | React Router DOM v7 |
| Backend | Express + TypeScript |
| Database | SQLite (sqlite + sqlite3) |
| Auth | JWT (bcrypt password hashing) |

## Project Structure

```
├── client/          # React frontend (Vite)
│   ├── src/
│   │   ├── api.ts                # API 调用函数
│   │   ├── App.tsx               # 路由配置
│   │   ├── context/              # AuthContext (登录状态管理)
│   │   ├── components/           # 共享组件 (Navbar, TweetCard, ComposeTweet, AuthGuard)
│   │   └── pages/                # 页面 (Login, Register, Timeline, Profile)
│   └── package.json
├── server/          # Express backend
│   ├── src/
│   │   ├── db/                   # 数据库初始化与表定义
│   │   ├── middleware/            # JWT 认证中间件
│   │   ├── routes/               # 路由 (auth, tweets, follow, users)
│   │   └── types/                # TypeScript 类型定义
│   └── package.json
├── data/              # SQLite 数据库文件
├── e2e-test.mjs       # API 端到端测试
├── frontend-e2e.mjs   # Playwright 前端端到端测试
└── package.json       # Workspace 根
```

## Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 9

### Installation

```bash
# Install all workspace dependencies
npm install

# Start both servers in dev mode
npm run dev
```

This will launch:

- **Frontend** → http://localhost:5173
- **Backend API** → http://localhost:3000

### Individual scripts

```bash
# Just frontend
npm run client

# Just backend
npm run server
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | 注册新用户 |
| POST | `/api/auth/login` | ❌ | 登录获取 JWT |
| GET | `/api/auth/me` | ✅ | 获取当前用户信息 |
| GET | `/api/tweets` | ✅ | 获取时间线（含用户名和关注状态） |
| POST | `/api/tweets` | ✅ | 创建新推文（≤ 280 字符） |
| DELETE | `/api/tweets/:id` | ✅ | 删除推文（仅作者可删） |
| POST | `/api/follow` | ✅ | 关注用户 |
| DELETE | `/api/follow/:followeeId` | ✅ | 取消关注 |
| GET | `/api/users/:id` | ✅ | 获取用户资料（含推文列表和关注状态） |

### 请求/响应示例

**注册** `POST /api/auth/register`
```json
// Request
{ "username": "alice", "email": "alice@example.com", "password": "123456" }
// Response (201)
{ "token": "eyJ...", "user": { "id": 1, "username": "alice", "email": "alice@example.com", "avatar_url": null, "created_at": "..." } }
```

**创建推文** `POST /api/tweets`
```json
// Request
{ "content": "Hello, Twitter!" }
// Response (201)
{ "tweet": { "id": 1, "user_id": 1, "content": "Hello, Twitter!", "created_at": "..." } }
```

## Testing

```bash
# API E2E tests
node e2e-test.mjs

# Frontend E2E tests (requires Playwright Chromium)
node frontend-e2e.mjs
```

## Development Notes

### Time Handling

SQLite `datetime('now')` stores UTC datetime strings (e.g. `"2026-06-25 12:30:00"`). JavaScript's `new Date()` parses these as **local** time on Windows, causing an 8-hour offset. To work around this:

- All `created_at` fields returned by the API use `strftime('%s', created_at)` in SQL to get a Unix timestamp, then `new Date(ts * 1000).toISOString()` for a reliable ISO string.
- Frontend `timeAgo()` uses `new Date(isoString)` which correctly parses ISO format.

See [TEST_PLAN.md](./TEST_PLAN.md) for the complete bug log.

## License

MIT
