// Comprehensive E2E test for Mini Twitter
// Tests: register, login, login validation, tweet CRUD, follow/unfollow, profile, auth guards

const BASE = 'http://localhost:3000';
let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  PASS ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function post(path, body, token) {
  const r = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body),
  });
  return { status: r.status, data: await r.json() };
}

async function get(path, token) {
  const r = await fetch(BASE + path, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
  return { status: r.status, data: await r.json() };
}

async function del(path, token) {
  const r = await fetch(BASE + path, {
    method: 'DELETE',
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
  return { status: r.status, data: await r.json() };
}

const u1 = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
const u2 = Date.now() + '_' + Math.random().toString(36).slice(2, 7);

// Clear all data before tests (server caches DB connections, so file deletion is useless)
async function resetDb() {
  const r = await del('/api/dev/reset', null);
  check('清库', r.status === 200);
}
await resetDb();

console.log('\n=== 1. 注册 ===');

// 1a. 正常注册 u1
let r = await post('/api/auth/register', { username: 'alice', email: u1 + '@t.com', password: '123456' });
check('注册用户u1', r.status === 201, JSON.stringify(r.data));
const t1 = r.data.token;
check('注册返回token', !!t1);
check('用户包含username', r.data.user?.username === 'alice');
check('用户包含email', r.data.user?.email === u1 + '@t.com');
check('用户id是数字', typeof r.data.user.id === 'number');
const id1 = r.data.user.id;

// 1b. 注册 u2
r = await post('/api/auth/register', { username: 'bob', email: u2 + '@t.com', password: '123456' });
check('注册用户u2', r.status === 201);
const t2 = r.data.token;
const id2 = r.data.user.id;

// 1c. 重复邮箱
r = await post('/api/auth/register', { username: 'alice2', email: u1 + '@t.com', password: '123456' });
check('重复邮箱拒绝', r.status === 409);

// 1d. 重复用户名
r = await post('/api/auth/register', { username: 'alice', email: 'alice_alt@t.com', password: '123456' });
check('重复用户名拒绝', r.status === 409);

// 1e. 密码过短
r = await post('/api/auth/register', { username: 'shortpwd', email: 'short@t.com', password: '123' });
check('密码<6位拒绝', r.status === 400);

// 1f. 空字段
r = await post('/api/auth/register', { username: '', email: '', password: '' });
check('空字段拒绝', r.status === 400);

console.log('\n=== 2. 登录 ===');

// 2a. 正常登录
r = await post('/api/auth/login', { email: u1 + '@t.com', password: '123456' });
check('登录u1', r.status === 200, JSON.stringify(r.data));
check('返回token', !!r.data.token);
check('返回用户', r.data.user?.username === 'alice');

// 2b. 用u2的token
r = await post('/api/auth/login', { email: u2 + '@t.com', password: '123456' });
check('登录u2', r.status === 200);
const t2b = r.data.token;

// 2c. 错误密码
r = await post('/api/auth/login', { email: u1 + '@t.com', password: 'wrongpass' });
check('错误密码拒绝', r.status === 401);

// 2d. 不存在的用户
r = await post('/api/auth/login', { email: 'no@t.com', password: '123456' });
check('不存在用户拒绝', r.status === 401);

// 2e. 空字段
r = await post('/api/auth/login', { email: '', password: '' });
check('空登录字段拒绝', r.status === 400);

console.log('\n=== 3. 创建推文 ===');

// 3a. 正常创建
r = await post('/api/tweets', { content: 'Hello, Twitter!' }, t1);
check('创建推文', r.status === 201, JSON.stringify(r.data));
const tid1 = r.data.tweet.id;
check('推文包含id', r.data.tweet.id !== undefined);
check('推文包含user_id', r.data.tweet.user_id !== undefined);
check('推文包含content', r.data.tweet.content === 'Hello, Twitter!');

// 3b. 创建 u2 的推文
r = await post('/api/tweets', { content: "Bob here!" }, t2);
check('u2创建推文', r.status === 201);
const tid2 = r.data.tweet.id;

// 3c. u2 也用 t2b 创建
r = await post('/api/tweets', { content: "Bob again!" }, t2b);
check('u2用新token创建', r.status === 201);

// 3d. 空内容
r = await post('/api/tweets', { content: '' }, t1);
check('空内容拒绝', r.status === 400);

// 3e. 超过280字符
r = await post('/api/tweets', { content: 'a'.repeat(281) }, t1);
check('>280字符拒绝', r.status === 400);

// 3f. 刚好280字符
r = await post('/api/tweets', { content: 'a'.repeat(280) }, t1);
check('=280字符允许', r.status === 201);
const tidLong = r.data.tweet.id;

// 3g. 无token
r = await post('/api/tweets', { content: 'hacked' });
check('无token拒绝', r.status === 401);

// 3h. 无效token
r = await post('/api/tweets', { content: 'hacked' }, 'fake.token.here');
check('无效token拒绝', r.status === 401);

console.log('\n=== 4. 时间线 ===');

r = await get('/api/tweets', t1);
check('获取时间线', r.status === 200);
check('时间线是数组', Array.isArray(r.data.tweets));
check('至少有2条推文', r.data.tweets.length >= 2, `count=${r.data.tweets.length}`);

// 检查每条推文都有 username 和 is_follower 字段
const firstTweet = r.data.tweets[0];
check('推文有username', !!firstTweet.username);
check('推文有is_follower字段', 'is_follower' in firstTweet);

console.log('\n=== 5. 关注 ===');

// 5a. 关注 u2
r = await post('/api/follow', { followeeId: id2 }, t1);
check('关注u2', r.status === 201, JSON.stringify(r.data));

// 5b. 重复关注
r = await post('/api/follow', { followeeId: id2 }, t1);
check('重复关注拒绝', r.status === 409);

// 5c. 关注自己
r = await post('/api/follow', { followeeId: id1 }, t1);
check('关注自己拒绝', r.status === 400);

// 5d. 关注不存在用户
r = await post('/api/follow', { followeeId: 99999 }, t1);
check('关注不存在用户拒绝', r.status === 404);

// 5e. 无token
r = await post('/api/follow', { followeeId: id2 });
check('关注无token拒绝', r.status === 401);

console.log('\n=== 6. 资料页 ===');

// 6a. 查看自己的资料
r = await get('/api/users/' + id1, t1);
check('查看自己资料', r.status === 200);
check('用户名正确', r.data.user?.username === 'alice');
check('有tweets字段', Array.isArray(r.data.tweets));
check('is_following=false', r.data.is_following === false);

// 6b. 查看 u2 资料
r = await get('/api/users/' + id2, t1);
check('查看u2资料', r.status === 200);
check('u2 is_following=true', r.data.is_following === true);
check('u2有2条推文', r.data.tweets.length >= 2, `count=${r.data.tweets.length}`);

// 6c. 不存在的用户
r = await get('/api/users/99999', t1);
check('不存在用户返回404', r.status === 404);

// 6d. 无token
r = await get('/api/users/' + id1);
check('查资料无token拒绝', r.status === 401);

console.log('\n=== 7. 取消关注 ===');

r = await del('/api/follow/' + id2, t1);
check('取消关注u2', r.status === 200);

// 再次确认
r = await get('/api/users/' + id2, t1);
check('取消关注后 is_following=false', r.data.is_following === false);

// 无token
r = await del('/api/follow/' + id2);
check('取消关注无token拒绝', r.status === 401);

console.log('\n=== 8. 删除推文 ===');

// 8a. 先测试 u2 尝试删除 alice 的推文（还没删）
r = await del('/api/tweets/' + tid1, t2);
check('删除他人推文拒绝', r.status === 403);

// 8b. 删除自己的推文
r = await del('/api/tweets/' + tid1, t1);
check('删除自己的推文', r.status === 200);

// 8c. 删除不存在的推文
r = await del('/api/tweets/99999', t1);
check('删除不存在推文', r.status === 404);

// 8d. 无token
r = await del('/api/tweets/' + tid1);
check('删除无token拒绝', r.status === 401);

// 8e. 验证已删除
r = await get('/api/tweets', t1);
const deleted = r.data.tweets.find((t) => t.id === tid1);
check('删除后不在时间线', deleted === undefined);

// 8f. 长推文也能删
r = await del('/api/tweets/' + tidLong, t1);
check('删除长推文', r.status === 200);

console.log('\n=== 9. 获取个人资料 ===');

// 9a. GET /api/auth/me
r = await get('/api/auth/me', t1);
check('获取当前用户', r.status === 200);
check('返回alice', r.data.user?.username === 'alice');

// 9b. 无效token
r = await get('/api/auth/me', 'bad.token');
check('获取资料无效token拒绝', r.status === 401);

console.log('\n=== 10. 推文内容验证 ===');

// 重新获取时间线来验证
const timelineR = await get('/api/tweets', t1);
const bobTweet = timelineR.data.tweets.find((t) => t.content === "Bob here!");
if (bobTweet) {
  check('未删除推文仍在时间线', true);
} else {
  check('未删除推文仍在时间线', false, '可能已被删除');
}

console.log('\n' + '='.repeat(40));
console.log(`总计: ${passed + failed} | 通过: ${passed} | 失败: ${failed}`);
console.log('='.repeat(40));
