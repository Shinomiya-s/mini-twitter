// Frontend E2E test for Mini Twitter
// Drives the React app through Playwright Chromium
// Tests: register, login, create tweet, timeline, follow, profile, delete, logout

import { chromium } from 'playwright';

const BASE = 'http://localhost:5173';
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

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Capture console errors
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log(`  ⚠️ Console error: ${msg.text()}`);
    }
  });

  try {
    // ============ Test 1: 首页跳转到登录 ============
    console.log('\n=== 1. 首页重定向到登录 ===');
    await page.goto(BASE);
    await page.waitForURL(/\/login/, { timeout: 5000 });
    check('首页自动跳转 /login', /\/login/.test(page.url()));

    // ============ Test 2: 注册 ============
    console.log('\n=== 2. 注册 ===');
    check('注册页面显示', await page.locator('h1').isVisible());
    check('显示 Sign in 标题', await page.locator('h1').textContent() === 'Sign in');

    // 点击 Sign up 链接
    await page.getByRole('link', { name: 'Sign up' }).click();
    await page.waitForURL(/\/register/, { timeout: 5000 });
    check('注册页面标题', await page.locator('h1').textContent() === 'Create your account');

    // 填写注册表单
    const timestamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    await page.getByPlaceholder('Username').fill('testuser_' + timestamp);
    await page.getByPlaceholder('Email').fill('test_' + timestamp + '@t.com');
    await page.getByPlaceholder('Password').fill('123456');
    await page.getByRole('button', { name: 'Sign up' }).click();

    // 注册后应跳转到首页（登录状态）
    await page.waitForURL(/^\//, { timeout: 5000 });
    check('注册成功跳转', /^\/[^register]/.test(page.url()));

    // 注册后应看到 @username 和 Logout
    check('导航栏显示用户名', await page.locator('nav a:has-text("testuser_")').isVisible());
    check('导航栏显示 Logout', await page.locator('nav button:has-text("Logout")').isVisible());

    // ============ Test 3: 发布推文 ============
    console.log('\n=== 3. 发布推文 ===');
    const tweetText = 'Hello from E2E! 🐦 ' + timestamp;
    await page.getByPlaceholder('What is happening?!').fill(tweetText);
    check('字数计数器', await page.locator('span.text-xs').textContent().includes('/280'));
    await page.getByRole('button', { name: 'Post' }).click();

    // 推文应出现在时间线
    await page.waitForSelector('text=' + tweetText, { timeout: 5000 });
    check('新推文出现在时间线', await page.getByText(tweetText).isVisible());

    // 发布空推文
    await page.getByRole('button', { name: 'Post' }).click();
    check('空推文按钮禁用', await page.locator('button:has-text("Post"):disabled').isVisible());

    // ============ Test 4: 时间线 ============
    console.log('\n=== 4. 时间线 ===');
    check('时间线有推文卡片', await page.locator('.border-b.border-gray-800').count() >= 1);

    // ============ Test 5: 删除推文 ============
    console.log('\n=== 5. 删除推文 ===');
    // 找到刚发的推文，点击删除
    const tweetCard = page.locator('div.border-b.border-gray-800').first();
    await tweetCard.locator('button:text-is("Delete")').click();
    await page.waitForSelector('button:has-text("Delete"):visible', { timeout: 3000 });
    // 点击确认删除
    await page.locator('div:has(button:text-is("Delete")) button').first().click();
    // 等待推文消失
    await page.getByText(tweetText).waitFor({ state: 'hidden', timeout: 5000 });
    check('删除推文后从时间线消失', !(await page.getByText(tweetText).isVisible()));

    // ============ Test 6: 个人资料 ============
    console.log('\n=== 6. 个人资料 ===');
    // 点击导航栏的用户名进入资料页
    await page.getByRole('link', { name: /testuser_/ }).click();
    await page.waitForURL(/\/profile\/\d+/, { timeout: 5000 });
    check('跳转到个人资料页', /\/profile\/\d+/.test(page.url()));
    check('资料页显示用户名', await page.locator('h1').isVisible());

    // ============ Test 7: 测试另一个用户 ============
    console.log('\n=== 7. 多用户交互 ===');
    // 先登出
    await page.getByRole('button', { name: 'Logout' }).click();
    await page.waitForURL(/\/login/, { timeout: 5000 });
    check('登出后跳转 /login', /\/login/.test(page.url()));

    // 注册第二个用户
    await page.getByRole('link', { name: 'Sign up' }).click();
    const timestamp2 = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    await page.getByPlaceholder('Username').fill('bob_' + timestamp2);
    await page.getByPlaceholder('Email').fill('bob_' + timestamp2 + '@t.com');
    await page.getByPlaceholder('Password').fill('123456');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await page.waitForURL(/^\/[^register]/, { timeout: 5000 });

    // 获取第一个用户的 ID
    const profileLink = page.locator('nav a:has-text("bob_")');
    check('bob 注册成功', await profileLink.isVisible());

    // ============ Test 8: 错误登录 ============
    console.log('\n=== 8. 错误登录 ===');
    await page.getByRole('button', { name: 'Logout' }).click();
    await page.waitForURL(/\/login/, { timeout: 5000 });

    // 输入错误密码
    await page.getByPlaceholder('Email').fill('nonexistent@t.com');
    await page.getByPlaceholder('Password').fill('wrongpassword');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // 应该显示错误信息
    const errorEl = page.locator('div.bg-red-500\\/10');
    check('错误密码显示错误信息', await errorEl.isVisible());
    check('错误信息包含 Invalid', (await errorEl.textContent()).toLowerCase().includes('invalid'));

    // ============ Test 9: 访客保护 ============
    console.log('\n=== 9. 访客保护 ===');
    // 重新登录以测试访客保护
    const loginEmail = 'test_' + timestamp + '@t.com';
    await page.getByPlaceholder('Email').fill(loginEmail);
    await page.getByPlaceholder('Password').fill('123456');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/^\/[^register]/, { timeout: 5000 });

    // 尝试直接访问 /login
    await page.goto(BASE + '/login');
    // 已登录应被重定向到首页
    check('已登录访问 /login 被重定向', !/\/login/.test(page.url()));

    // ============ Test 10: 关注功能 ============
    console.log('\n=== 10. 关注 ===');
    // 先通过 API 创建第二个用户
    const registerRes = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'followtarget_' + timestamp2,
        email: 'followtarget_' + timestamp2 + '@t.com',
        password: '123456',
      }),
    });
    const registerData = await registerRes.json();
    const followUserId = registerData.user.id;
    const followToken = registerData.token;

    // 获取第一个用户的 token（通过 API 登录）
    const loginRes = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, password: '123456' }),
    });
    const loginData = await loginRes.json();
    const myToken = loginData.token;
    const myId = loginData.user.id;

    // 关注
    const followRes = await fetch('http://localhost:3000/api/follow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + myToken },
      body: JSON.stringify({ followeeId: followUserId }),
    });
    check('通过 API 关注', followRes.status === 201);

    // 刷新页面看 follow badge
    await page.reload();
    await page.goto(BASE + '/profile/' + followUserId);

    // 检查 Follow 按钮
    const followBtn = page.locator('button:has-text("Follow")');
    const unfollowBtn = page.locator('button:has-text("Unfollow")');
    if (await followBtn.isVisible()) {
      check('资料页显示 Follow 按钮', true);
    } else if (await unfollowBtn.isVisible()) {
      check('资料页显示 Unfollow 按钮', true);
    } else {
      check('资料页显示 Follow/Unfollow 按钮', false, 'Neither Follow nor Unfollow button found');
    }

    // 点击 Follow
    if (await followBtn.isVisible()) {
      await followBtn.click();
      await page.waitForSelector('button:has-text("Unfollow"):visible', { timeout: 3000 });
      check('点击 Follow 后变成 Unfollow', await unfollowBtn.isVisible());
    }

    // ============ Summary ============
    console.log('\n' + '='.repeat(40));
    console.log(`总计: ${passed + failed} | 通过: ${passed} | 失败: ${failed}`);
    console.log('='.repeat(40));

  } catch (err) {
    console.error('\n❌ 异常:', err.message);
    console.log('\n' + '='.repeat(40));
    console.log(`总计: ${passed + failed} | 通过: ${passed} | 失败: ${failed}`);
    console.log('='.repeat(40));
  } finally {
    await browser.close();
  }
})();
