import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest, normalizeRecord, DEFAULT_SETTINGS, selectForInjection } from '../lib/shared.js';

let version = 0;
async function isolated(t, llm) {
  const previous = process.env.DSH_MEMORY_DIR;
  const root = await mkdtemp(join(tmpdir(), 'dsh-recall-'));
  process.env.DSH_MEMORY_DIR = root;
  const cleanups = [];
  t.after(async () => {
    for (const cleanup of cleanups.reverse()) await cleanup();
    if (previous === undefined) delete process.env.DSH_MEMORY_DIR;
    else process.env.DSH_MEMORY_DIR = previous;
    await rm(root, { recursive: true, force: true });
  });
  async function boot() {
    const plugin = await import('../lib/index.js?recall=' + ++version);
    const routes = new Map(), tools = new Map(), events = new Map();
    const session = { id: 'session-a', header: { cwd: '/alpha' } };
    const exec = { agent: { id: session.id } };
    plugin.apply({
      llm, tools: { register: tool => tools.set(tool.name, tool) },
      connection: { fetch: { register: r => routes.set(r.path, r) } },
      sessions: { get: () => session, list: () => [session] },
      effect: fn => { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); },
      on: (key, cb) => events.set(key, cb),
    });
    const rpc = async (action, payload) => (await routes.get('/api/memory/rpc').fetch(
      new Request('http://localhost/api/memory/rpc', { method: 'POST', body: JSON.stringify({ action, payload }) })
    )).json();
    const tool = (name, args = {}) => tools.get('memory_' + name).execute(args, exec);
    const step = (query = 'typescript') => events.get('agent/pre-step')(exec,
      () => ({ kind: 'allow', messages: [query].flat().map(content => ({ role: 'user', content })) }));
    const emit = (type, data) => events.get('session/event')(session, { type, data });
    await step();
    return { rpc, tool, step, emit, boot, events, exec, session,
      controls: async () => (await (await routes.get('/api/memory/state').fetch()).json()).sessionControls };
  }
  return boot();
}

test('session access persists across restart and protects pinned memory and tools', async t => {
  const { rpc, step, tool, boot } = await isolated(t);
  await rpc('add', { text: 'TypeScript', pinned: true });
  const set = mode => rpc('access', { id: 'session-a', mode });
  assert.equal((await set('read')).ok, true);
  assert.equal((await step()).messages.length, 2);
  assert.equal((await tool('list')).count, 1);
  for (const name of ['write', 'forget', 'update_profile', 'write_agents_md'])
    assert.equal((await tool(name)).error, 'memory-permission-denied');
  assert.equal((await set('off')).ok, true);
  const next = await boot();
  assert.equal((await next.step()).messages.length, 1);
  for (const name of ['list', 'search', 'read_agents_md', 'write'])
    assert.equal((await next.tool(name)).error, 'memory-permission-denied');
});

test('simulation matches injection and does not increment usage', async t => {
  const { rpc, step } = await isolated(t);
  await rpc('add', { text: 'TypeScript style' });
  await rpc('add', { text: 'hidden TypeScript', visibility: 'hidden' });
  const result = await rpc('preview-recall', { query: 'typescript' });
  assert.equal(result.matches.length, 1);
  assert.equal((await rpc('state')).memories[0].injectionCount || 0, 0);
  assert.equal((await step()).messages.at(-1).content[0].text, result.text);
  assert.equal((await rpc('state')).memories[0].injectionCount, 1);
});

test('reviewed writes are pending until approval, deduplicated and readable by index ID', async t => {
  const { rpc, tool } = await isolated(t);
  await rpc('access', { reviewWrites: true });
  const args = { text: 'Prefer TypeScript', scope: 'project' };
  const pending = await tool('write', args);
  assert.equal(pending.pending, true);
  assert.equal((await tool('write', args)).duplicate, true);
  assert.equal((await tool('list')).count, 0);
  assert.equal((await rpc('approve', { id: pending.id })).ok, true);
  const item = (await tool('list', { compact: true })).memories[0];
  assert.equal(item.topic, args.text);
  assert.equal(item.evidence, undefined);
  assert.equal((await tool('list', { ids: [item.id] })).memories[0].text, args.text);
  await rpc('update', { id: item.id, patch: { visibility: 'hidden' } });
  assert.equal((await tool('list', { ids: [item.id] })).count, 0);
  assert.equal((await tool('write', { text: 'password: synthetic-value' })).error, 'sensitive-content');
});

test('revoking access discards inflight capture and excludes assistant text', { timeout: 5000 }, async t => {
  const started = Promise.withResolvers(), finish = Promise.withResolvers();
  const { rpc, emit } = await isolated(t, { async *stream(input) {
    started.resolve(input.messages[0].content[0].text);
    await finish.promise;
    yield { kind: 'text-delta', text: JSON.stringify({ candidates: [
      { text: 'Tea', kind: 'semantic', tags: [], evidence: 'I prefer tea' },
    ] }) };
  } });
  await rpc('settings', { autoCapture: true, autoCaptureInterval: 1, extractProvider: 'mock', extractModel: 'mock' });
  emit('user/message', { content: 'I prefer tea' });
  emit('assistant/message', { message: { content: [{ type: 'text', text: 'ASSISTANT_ONLY' }] } });
  emit('turn/end', { turn: 1 });
  const prompt = await started.promise;
  await rpc('access', { id: 'session-a', mode: 'read' });
  finish.resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(!prompt.includes('ASSISTANT_ONLY'));
  assert.equal((await rpc('state')).pending.length, 0);
});

test('hybrid and summary obey one regular budget without partial facts', () => {
  const rows = [normalizeRecord({ text: 'TypeScript' })];
  for (const injectMode of ['summary', 'hybrid']) {
    const plan = digest(rows, { ...DEFAULT_SETTINGS, injectMode, maxInjectChars: 200 }, { content: 'x'.repeat(210) });
    assert.equal(plan.served.length, 1);
    assert.ok(plan.ledger.regularChars <= 200);
    assert.ok(!plan.text.includes('xxxx'));
  }
  assert.equal(selectForInjection([normalizeRecord({ text: '茶叶' })], '查询奶茶店').length, 0);
});


test('automatic extraction skips hidden evidence and credential-bearing messages', async t => {
  let calls = 0;
  const { rpc, emit } = await isolated(t, { async *stream() {
    calls++;
    yield { kind: 'text-delta', text: '{"candidates":[]}' };
  } });
  await rpc('settings', { autoCapture: true, autoCaptureInterval: 1, extractProvider: 'mock', extractModel: 'mock' });
  await rpc('add', { text: 'hidden detail', visibility: 'hidden' });
  for (const [turn, content] of ['a hidden detail', 'password: example', 'routine preference'].entries()) {
    emit('user/message', { content });
    emit('turn/end', { turn });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls, turn === 2 ? 1 : 0);
  }
});

test('task phrasing recalls equivalent terms and a stable answer preference', () => {
  const cases = [
 ['请帮我写单元测试', '本项目用 Vitest 跑回归用例'],
 ['把这页适配手机', '移动端布局支持窄窗口'],
 ['改一下深色主题', '界面需要支持暗色模式'],
 ['帮我检查这次提交', 'commit 前要先运行验证脚本'],
 ['用 JS 实现', 'JavaScript 文件使用双引号'],
 ['这段 TS 怎么写', 'TypeScript 默认开启严格类型'],
 ['写个 API', '接口响应体始终保留版本号'],
 ['今天有什么安排', '请始终使用中文回答'],
 ['打包依赖', '包管理器选用 pnpm'],
 ['修复登录异常', '本项目验证身份用 SSO'],
];

  for (const [query, text] of cases) {
    const rows = [normalizeRecord({ text }), normalizeRecord({ text: '柠檬茶不额外加糖' })];
    assert.deepEqual(selectForInjection(rows, query).map(r => r.text), [text], query);
  }
});

test('unrelated terms, generic words and scoped exceptions do not qualify', () => {
  for (const [query, text] of [
    ['TypeScript 代码示例', '提交代码之前运行单元测试'],
    ['明天去哪儿', '如果我说开会，请使用中文回答'],
    ['横幅设计', '本项目依赖采用 pnpm'],
    ['论文总结', '我喜欢喝茶'],
    ['JS 方案', 'JSON 文件保留空格'],
    ['搜索本地文件', '包管理器用 npm'],
    ['处理订单', '周五默认用英语回复客户邮件'],
  ]) assert.equal(selectForInjection([normalizeRecord({ text })], query).length, 0, query);
});

test('a long match cannot starve the next complete entry', async t => {
  const { rpc } = await isolated(t);
  await rpc('settings', { maxInject: 1, maxInjectChars: 200 });
  await rpc('add', { text: 'typescript '.repeat(30) });
  await rpc('add', { text: '使用 TypeScript' });
  const preview = await rpc('preview-recall', { query: 'TypeScript' });
  assert.equal(preview.matches[0].text, '使用 TypeScript');
});

test('a brief continuation uses prior human intent and explicit tool lookup uses the same topics', async t => {
  const { rpc, step, tool } = await isolated(t);
  await rpc('add', { text: '本项目的接口返回请求编号' });
  const result = await step(['请编写 API', '继续']);
  assert.equal(result.messages.at(-1).source.kind, 'memory');
  assert.equal((await tool('search', { query: 'API' })).count, 1);
  assert.equal((await step(['请编写 API', '请推荐午饭'])).messages.length, 2);
  await rpc('access', { id: 'session-a', mode: 'off' });
  assert.equal((await step(['请编写 API', '继续'])).messages.length, 2);
});

test('DSH enter preserves request series and skips aborted or rejected steps', async t => {
  const { rpc, events, exec } = await isolated(t);
  await rpc('add', { text: 'TypeScript', pinned: true });
  const preStep = events.get('agent/pre-step');
  const enter = { kind: 'enter', startsRequestSeries: true, messages: [{ role: 'user', content: 'TypeScript' }] };
  const result = await preStep(exec, () => enter);
  assert.equal(result.startsRequestSeries, true);
  assert.equal(result.messages.at(-1).source.kind, 'memory');
  assert.equal(enter.messages.length, 1);
  assert.equal(await preStep({ ...exec, signal: AbortSignal.abort() }, () => enter), enter);
  const reject = { kind: 'reject' };
  assert.equal(await preStep(exec, () => reject), reject);
});

test('late disposal does not drop the replacement session from local recall', async t => {
  const { events, session, controls } = await isolated(t);
  const replacement = { id: session.id, header: { cwd: '/beta' } };
  events.get('session/event')(replacement, { type: 'user/message', data: { content: 'TypeScript' } });
  events.get('session/disposed')(session);
  const current = (await controls()).find(row => row.id === session.id);
  assert.equal(current.project, 'beta');
});
