# Mini Twitter 测试计划

## 项目概述

React + Express + SQLite TypeScript 小型 Twitter 克隆，核心功能：
- 用户注册/登录（JWT 认证）
- 发布/查看/删除推文
- 关注/取关用户
- 用户个人主页

---

## 一、待测试功能清单

### 1. 注册模块
- [ ] 1.1 正常注册（用户名+邮箱+密码>=6位）→ 201 + 返回 token + 用户信息
- [ ] 1.2 重复邮箱注册 → 409
- [ ] 1.3 重复用户名注册 → 409
- [ ] 1.4 密码<6位 → 400
- [ ] 1.5 空字段 → 400

### 2. 登录模块
- [ ] 2.1 正确邮箱+密码 → 200 + 返回 token + 用户信息
- [ ] 2.2 错误密码 → 401
- [ ] 2.3 不存在用户 → 401
- [ ] 2.4 空字段 → 400

### 3. 推文模块
- [ ] 3.1 创建正常推文（<=280字符）→ 201 + 返回推文
- [ ] 3.2 空内容 → 400
- [ ] 3.3 超过280字符 → 400
- [ ] 3.4 刚好280字符 → 201（边界）
- [ ] 3.5 无 token 创建 → 401
- [ ] 3.6 无效 token 创建 → 401

### 4. 时间线模块
- [ ] 4.1 获取时间线 → 200 + 返回推文数组
- [ ] 4.2 每条推文包含 username 和 is_follower 字段
- [ ] 4.3 按创建时间倒序排列

### 5. 关注模块
- [ ] 5.1 关注他人 → 201
- [ ] 5.2 重复关注 → 409
- [ ] 5.3 关注自己 → 400
- [ ] 5.4 关注不存在用户 → 404
- [ ] 5.5 无 token 关注 → 401

### 6. 取关模块
- [ ] 6.1 取关 → 200
- [ ] 6.2 无 token 取关 → 401

### 7. 个人资料模块
- [ ] 7.1 查看自己的资料 → 200 + 用户信息 + tweets数组 + is_following=false
- [ ] 7.2 查看他人资料 → 200 + 用户信息 + tweets数组 + is_following=（是否关注）
- [ ] 7.3 查看不存在用户 → 404
- [ ] 7.4 无 token 查资料 → 401
- [ ] 7.5 GET /api/auth/me → 200 + 当前用户信息

### 8. 删除推文模块
- [ ] 8.1 删除自己的推文 → 200
- [ ] 8.2 删除他人推文 → 403
- [ ] 8.3 删除不存在的推文 → 404
- [ ] 8.4 无 token 删除 → 401
- [ ] 8.5 删除后不在时间线中

### 9. 认证保护
- [ ] 9.1 前端未登录状态跳转 /login
- [ ] 9.2 前端已登录状态禁止访问 /login 和 /register
- [ ] 9.3 前端 token 持久化（localStorage）

---

## 二、Bug 修复记录

### Bug #1：`initDb()` 使用 `.catch()` 吞掉了初始化错误
**文件：** `server/src/index.ts`
**症状：** 服务器不等数据库初始化就继续执行 `app.listen()`，前几个请求可能遇到 "no such table"。
**修复：** 改为 `await initDb()`。

---

### Bug #2：DB 文件存在但无表时 `initDb()` 被缓存导致建表不执行
**文件：** `server/src/db/db.ts`
**症状：** `dbPromise` 缓存旧连接，重复调用直接返回不重建表。
**状态：** 已知限制。`rm -f data/tweets.db` 可临时解决。

---

### Bug #3：`DELETE /api/tweets/:id` 测试顺序问题
**文件：** `e2e-test.mjs`
**症状：** 先删自己的推文，再验证"删除他人推文"返回 404 而非 403。
**修复：** 调整测试顺序，先验证 403 再删除。

---

### Bug #4：点击用户名/头像无法跳转个人主页
**文件：** `client/src/components/TweetCard.tsx`
**症状：** 用户名是 `<span>`，头像是 `<div>`，点击无响应。
**修复：** 改为 `<Link to={...}>` 包裹。

---

### Bug #5：发布推文后时间显示 0s，用户名显示 `?`
**文件：** `server/src/routes/tweet.routes.ts`、`client/src/pages/TimelinePage.tsx`
**症状：** POST `/api/tweets` 返回的推文缺少 `username` 和 `is_follower`。
**修复：** 后端改为 INSERT 后 JOIN users 查询返回完整推文；前端 `handlePosted` 兜底补充。

---

### Bug #6：个人资料页头像显示 `?`
**文件：** `server/src/routes/user.routes.ts`
**症状：** 查询 tweets 的 SQL 未 JOIN users，`tweet.username` 为 `undefined`。
**修复：** SQL 改为 JOIN users，返回时附带 `username`。

---

### Bug #7：AuthContext `/api/me` 路径错误
**文件：** `client/src/context/AuthContext.tsx:30`、`client/src/api.ts:57`
**症状：** 页面刷新后 token 验证失败，用户被踢出登录。
**修复：** 两处均改为 `/api/auth/me`。

---

### Bug #8：时间显示偏差 8 小时
**文件：** `server/src/routes/tweet.routes.ts`、`server/src/routes/user.routes.ts`
**症状：** 刚发完推文时间显示 8h，个人资料页时间也偏差 8 小时。
**根因：** SQLite `datetime('now')` 存储 UTC 时间字符串如 `"2026-06-25 12:30:00"`，但 Node.js 的 `new Date()` 在 Windows 上将其当作**本地时区**解析，导致偏移 8 小时。`new Date(str).toISOString()` 只是在错误时间戳上格式化，依然错误。
**修复：**
- SQL 层改用 `strftime('%s', created_at)` 获取真实 Unix 秒时间戳
- 前端接收 ISO 格式字符串 `new Date(unixSec * 1000).toISOString()`，`timeAgo()` 正确计算
