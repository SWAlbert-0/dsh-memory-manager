// Local Chromium exercise with the real plugin and a disposable DSH adapter.
const { chromium } = require('playwright-core');
const { join } = require('node:path');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');

async function main() {
  await fs.mkdir('../release-memory-0.3.0-preview.2', { recursive: true });
  const dir = await fs.mkdtemp(join(require('node:os').tmpdir(), 'dsh-recall-ui-'));
  process.env.DSH_MEMORY_DIR = dir;
  const tools = new Map(), routes = new Map(), events = new Map(), cleanup = [];
  const session = { id: 'session-demo-3ea85b', header: { cwd: '/projects/atlas' } };
  const mod = await import('../lib/index.js');
  mod.apply({
    connection: { fetch: { register: r => routes.set(r.path, r) } },
    tools: { register(tool) { tools.set(tool.name, tool); } }, sessions: { get: () => session, list: () => [session] },
    effect: fn => cleanup.push(fn()), on: (key, fn) => events.set(key, fn),
  });
  const request = async (url, options = {}) =>
    routes.get(url).fetch(new Request('http://localhost' + url, options));
  const rpc = async (action, payload) => (await request('/api/memory/rpc', {
    method: 'POST', body: JSON.stringify({ action, payload }),
  })).json();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await rpc('add', { text: '代码示例优先使用 TypeScript，保留必要的中文注释。' });
    await rpc('add', { text: '优先使用中文回答。', pinned: true });
    await rpc('add', { text: '会议纪要按时间顺序整理。' });
    await events.get('agent/pre-step')({ agent: session }, () => ({
      kind: 'allow', messages: [{ role: 'user', content: 'TypeScript' }],
    }));
    const p = await browser.newPage({ viewport: { width: 1100, height: 820 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.setContent('<style>body{margin:0}#root{height:100vh}</style><div id="root"></div>');
    await p.exposeFunction('host', async (url, init) => (await request(url, init)).text());
    await p.evaluate(() => {
      window.fetch = async (url, init) => new Response(await window.host(url, init));
      window.__ModuleLoader__ = { load({ factory }) {
        const { MemoryPage } = factory(() => React);
        ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(MemoryPage));
      }};
    });
    for (const name of ['react', 'react-dom']) await p.addScriptTag({
      path: join(require.resolve(name + '/package.json'), '..', 'umd', name + '.development.js'),
    });
    await p.addScriptTag({ path: 'lib/client.js' });
    const draft = p.getByLabel('想让助手记住什么？');
    await draft.fill('提交代码之前，请先执行单元测试。');
    await p.getByRole('button', { name: '记住这条' }).click();
    await p.getByText('已保存为全局记忆').waitFor();
    await p.getByLabel('搜索可用记忆').fill('单元测试');
    assert.equal(await p.locator('.mh-item').count(), 1);
    await p.getByLabel('搜索可用记忆').fill('');
    const toggle = p.getByRole('switch', { name: '对话时自动参考' });
    for (const enabled of [false, true]) {
      await toggle.click();
      await p.waitForFunction(flag => document.querySelector('.mh-setting button').getAttribute('aria-checked') === String(flag), enabled);
      assert.equal((await rpc('state')).settings.inject, enabled);
    }
    await p.getByRole('button', { name: '更多功能' }).click();
    await p.getByRole('tab', { name: '全局规则' }).waitFor();
    await p.getByRole('button', { name: '收起更多' }).click();
    await p.getByRole('tab', { name: '召回与权限' }).click();
    await p.getByLabel('模拟提问').fill('帮我写一份 TypeScript 代码示例');
    await p.getByRole('button', { name: '预览召回', exact: true }).click();
    await p.locator('.mm-match').first().waitFor();
    assert.equal(await p.locator('.mm-match').count(), 2);
    await p.locator('.mm-match').last().click();
    await p.getByText('设为常驻', { exact: true }).waitFor();
    await p.keyboard.press('Escape');
    await p.locator('.mm-session select').selectOption('read');
    await p.getByText(/已保存，后续请求/).waitFor();
    assert.equal((await rpc('state')).sessionControls[0].mode, 'read');
    await p.locator('.mm-toggle input').click();
    await p.waitForFunction(() => document.querySelector('.mm-toggle input').checked);
    assert.equal((await rpc('state')).reviewWrites, true);
    for (const width of [1100, 710, 390]) {
      await p.setViewportSize({ width, height: 820 });
      const overflow = await p.locator('.dshmem-root').evaluate(el => el.scrollWidth - el.clientWidth);
      assert.ok(overflow <= 1, 'overflow at ' + width + ': ' + overflow);
      await p.screenshot({ path: '../release-memory-0.3.0-preview.2/recall-' + width + '.png' });
    }
    await tools.get('memory_write').execute({ text: '技术方案尽量附上可运行的小例子。' }, { agent: { id: 'session-example' } });
    await p.getByRole('tab', { name: '总览' }).click();
    await p.getByRole('button', { name: '刷新', exact: true }).first().click();
    await p.getByRole('button', { name: '保留', exact: true }).waitFor();
    for (const width of [1100, 710, 390]) {
      await p.setViewportSize({ width, height: 850 });
      await p.locator('.mh-compose').waitFor();
      assert.ok(await p.locator('.dshmem-root').evaluate(el => el.scrollWidth - el.clientWidth <= 1));
      await p.screenshot({ path: '../release-memory-0.3.0-preview.2/home-' + width + '.png' });
    }
    await p.setViewportSize({ width: 1100, height: 850 });
    await p.addStyleTag({ content: 'body{color-scheme:dark;--dsw-alias-bg-base:#171819;--dsw-alias-bg-layer-1:#222426;--dsw-alias-label-primary:#eceef2;--dsw-alias-label-secondary:#aeb4bc;--dsw-alias-border-l2:#383b40;--dsw-alias-brand-primary:#eceef2;--dsw-alias-interactive-bg-hover:#333639}' });
    await p.waitForFunction(() => getComputedStyle(document.querySelector('#mh-draft')).backgroundColor === 'rgb(34, 36, 38)');
    assert.notEqual(await toggle.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(140, 149, 165)');
    await p.screenshot({ path: '../release-memory-0.3.0-preview.2/home-dark.png' });
    await p.getByRole('button', { name: '保留', exact: true }).click();
    await p.locator('.mh-candidate').waitFor({ state: 'hidden' });
    assert.equal((await rpc('state')).pending.length, 0);
    assert.ok((await rpc('state')).memories.some(r => r.text.includes('可运行的小例子')));
    assert.deepEqual(errors, []);
    console.log('PASS: preview, details, access, review and responsive layout');
  } finally {
    await browser.close();
    for (const fn of cleanup.reverse()) if (typeof fn === 'function') await fn();
    await fs.rm(dir, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
