import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8');
const code = source.replace('exports.MemoryPage = MemoryPage;', 'exports.probe = { DashboardPanel, dashboardSummary, NightlyPanel, MemoryForm, Modal, MemoryRow }; exports.MemoryPage = MemoryPage;');
let exported, cells = [], cursor = 0, queued = [], state, allow = true, focuses = [], timers = [], writes = [], confirmations = [], nightlyOverride = null;
const react = {
  createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) }; },
  useState(initial) { const i = cursor++; if (!cells[i]) cells[i] = { value: typeof initial === 'function' ? initial() : initial }; const cell = cells[i]; cell.set ||= next => { cell.value = typeof next === 'function' ? next(cell.value) : next; }; return [cell.value, cell.set]; },
  useRef(initial) { const i = cursor++; return cells[i] ||= { current: initial }; },
  useCallback(fn, deps) { const i = cursor++; if (!cells[i] || deps.some((v, j) => v !== cells[i].deps[j])) cells[i] = { value: fn, deps }; return cells[i].value; },
  useEffect(fn, deps) { const i = cursor++; const old = cells[i]; if (!old || !deps || deps.some((v, j) => v !== old.deps[j])) queued.push(() => { old?.cleanup?.(); cells[i] = { deps, cleanup: fn() }; }); },
};
const context = { window: { __ModuleLoader__: { load: ({ factory }) => exported = factory(() => react) }, matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) },
  document: { getElementById: id => ({ focus: () => focuses.push(id) }) },
  confirm: message => { confirmations.push(message); return allow; }, setInterval: () => 1, clearInterval() {}, setTimeout: fn => { timers.push(fn); return timers.length; }, clearTimeout() {},
  fetch: async (url, options) => {
    const call = options?.body ? JSON.parse(options.body) : null; if (call) writes.push(call);
    if (url.includes('/nightly')) {
      let result;
      if (call && nightlyOverride) result = await nightlyOverride(call);
      else if (url.includes('models=1')) result = url.includes('&provider=') ? { ok: true, models: [{ id: 'model-a', name: 'Model A' }] } : { ok: true, providers: [{ id: 'provider-a', name: 'Provider A' }, { id: 'provider-b', name: 'Provider B' }] };
      else { if (call?.action === 'settings') state.nightly.settings = structuredClone(call.settings); result = { ok: true, nightly: structuredClone(state.nightly) }; }
      return { ok: true, json: async () => result };
    }
    return { ok: true, json: async () => structuredClone(state) };
  },
};
vm.runInNewContext(code, context);
const nodes = tree => !tree || typeof tree !== 'object' ? [] : [tree, ...(tree.children || []).flatMap(nodes)];
const text = tree => tree && typeof tree === 'object' ? (tree.children || []).map(text).join('') : String(tree ?? '');
const find = (tree, predicate) => { const result = nodes(tree).find(predicate); assert.ok(result, 'expected matching node'); return result; };
const button = (tree, label) => find(tree, n => n.type === 'button' && text(n) === label);
const render = (fn, props = {}) => { cursor = 0; const result = fn(props); queued.splice(0).forEach(fn => fn()); return result; };
const rendered = render;
const tick = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
function reset() { cells.forEach(c => c?.cleanup?.()); cells = []; queued = []; timers = []; focuses = []; writes = []; confirmations = []; nightlyOverride = null; allow = true;
  state = { ok: true, settings: { inject: true, injectMode: 'summary', strategy: 'enhanced', strategyRules: [] }, memories: [], pending: [], projects: [], profile: {} };
}
let passed = 0;
async function test(name, fn) { reset(); await fn(); passed++; console.log('PASS ' + name); }
async function page() { render(exported.MemoryPage); await tick(); return render(exported.MemoryPage); }
const dashboardNode = tree => find(tree, n => n.type === exported.probe.DashboardPanel);
await test('D01 statistics exclude hidden, inactive, future, expired, superseded, unassigned and inferred conflicts', () => {
  const now = Date.now();
  state.memories = [
    { id: 'global' }, { id: 'p1', scope: 'project', projectId: 'a' }, { id: 'p2', scope: 'project', projectId: 'a' },
    { id: 'hidden', visibility: 'hidden' }, { id: 'old', status: 'historical' }, { id: 'future', validFrom: now + 60000 },
    { id: 'expired', validUntil: now - 1 }, { id: 'unassigned', scope: 'project' }, { id: 'conflict' }, { id: 'replaced', supersededBy: 'global' },
  ];
  state.conflictIds = ['conflict']; state.pending = [{ id: 'pending' }]; state.projects = [{ id: 'a' }, { id: 'b' }];
  const result = exported.probe.dashboardSummary(state);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), { active: 3, pending: 1, projects: 1, registered: 2 });
  assert.equal(exported.probe.dashboardSummary({}).active, 0);
});
await test('D02 dashboard is default; mounted library is hidden, tabs keep ARIA contracts', async () => {
  const tree = await page(); assert.equal(button(tree, '总览').props['aria-selected'], true);
  assert.equal(button(tree, '总览').props.tabIndex, 0); assert.equal(button(tree, '记忆').props.tabIndex, -1);
  const panel = find(tree, n => n.props.role === 'tabpanel'); assert.equal(panel.props.id, 'dshmem-panel-dashboard');
  assert.equal(find(tree, n => n.type === 'div' && n.props.key === 'list').props.hidden, true); assert.ok(dashboardNode(tree));
  assert.ok(source.includes('.dshmem-root [hidden] { display: none !important; }'));
});
await test('D03 honest injection state and all dashboard cards navigate with real data', () => {
  const targets = []; const props = { data: state, onNavigate: target => targets.push(target), onAdd() {}, onReview() {} };
  let tree = render(exported.probe.DashboardPanel, props);
  assert.ok(text(tree).includes('已开启')); assert.ok(text(tree).includes('不显示会话级注入结果'));
  nodes(tree).filter(n => n.props.className === 'dshmem-dashboard-stat').forEach(n => n.props.onClick());
  assert.deepEqual(targets, ['active', 'pending', 'projects', 'settings']);
  state.settings.inject = false; tree = render(exported.probe.DashboardPanel, props); assert.ok(text(tree).includes('已关闭'));
  delete state.settings.inject; tree = render(exported.probe.DashboardPanel, props); assert.ok(text(tree).includes('状态未知'));
  assert.equal(writes.length, 0);
});
await test('D04 effective-memory navigation uses matching visible active filters and focus', async () => {
  state.memories = [{ id: 'yes', text: '有效' }, { id: 'no', text: '隐藏', visibility: 'hidden' }, { id: 'old', text: '历史', status: 'historical' }];
  let tree = await page(); dashboardNode(tree).props.onNavigate('active'); tree = render(exported.MemoryPage);
  assert.equal(button(tree, '记忆').props['aria-selected'], true); assert.equal(find(tree, n => n.type === 'div' && n.props.key === 'list').props.hidden, false);
  assert.deepEqual(nodes(tree).filter(n => n.type === exported.probe.MemoryRow).map(n => n.props.rec.id), ['yes']);
  timers.splice(0).forEach(fn => fn()); assert.equal(focuses.at(-1), 'dshmem-tab-list');
  button(tree, '总览').props.onClick(); tree = render(exported.MemoryPage); dashboardNode(tree).props.onNavigate('pending'); tree = render(exported.MemoryPage);
  assert.equal(find(tree, n => n.props.id === 'dshmem-pending-entry').props.tabIndex, -1);
  timers.splice(0).forEach(fn => fn()); assert.equal(focuses.at(-1), 'dshmem-pending-entry');
  assert.ok(text(tree).includes('目前没有待确认候选'));
});
await test('D05 overview add preserves dirty draft when navigation or close is refused', async () => {
  let tree = await page(); dashboardNode(tree).props.onAdd(); tree = render(exported.MemoryPage);
  find(tree, n => n.type === exported.probe.MemoryForm).props.onDirty(true); tree = render(exported.MemoryPage);
  const key = find(tree, n => n.type === exported.probe.MemoryForm).props.key; allow = false;
  dashboardNode(tree).props.onNavigate('settings'); tree = render(exported.MemoryPage);
  assert.equal(button(tree, '总览').props['aria-selected'], true); assert.equal(find(tree, n => n.type === exported.probe.MemoryForm).props.key, key);
  find(tree, n => n.type === exported.probe.Modal).props.onClose(); tree = render(exported.MemoryPage);
  assert.equal(find(tree, n => n.type === exported.probe.MemoryForm).props.key, key); assert.equal(focuses.at(-1), 'dshmem-tab-dashboard');
});
await test('D06 ordinary form exposes only text and scope and submits compatibly', async () => {
  const saved = []; const props = { strategy: 'enhanced', rules: [], onSubmit: value => saved.push(value) };
  let tree = rendered(exported.probe.MemoryForm, props); const basicFields = nodes(tree).filter(n => n.props.label).map(n => n.props.label);
  assert.deepEqual(basicFields, ['记忆内容（必填）', '适用范围']);
  find(tree, n => n.type === 'textarea').props.onChange({ target: { value: '我喜欢清淡饮食' } }); tree = rendered(exported.probe.MemoryForm, props);
  await button(tree, '新增记忆').props.onClick();
  assert.deepEqual(Object.keys(saved[0]).sort(), ['expected', 'projectId', 'scope', 'text']); assert.equal(saved[0].expected, null);
  assert.ok(!text(tree).includes('高级选项'));
});
await test('D07 legacy structured value is editable as displayed text', async () => {
  const saved = []; const initial = { id: 'x', text: 'raw', value: '显示值', conditions: '仅工作日', tags: ['旅行'] };
  const props = { initial, onSubmit: value => saved.push(value) };
  let tree = rendered(exported.probe.MemoryForm, props);
  assert.equal(find(tree, n => n.type === 'textarea').props.value, '显示值'); assert.ok(text(tree).includes('原有条件'));
  find(tree, n => n.type === 'textarea').props.onChange({ target: { value: '新正文' } }); tree = rendered(exported.probe.MemoryForm, props);
  await button(tree, '保存修改').props.onClick(); assert.equal(saved[0].text, '新正文'); assert.deepEqual(saved[0].expected, initial);
});
await test('D08 responsive token styles and no invented nighttime payload', () => {
  assert.match(source, /@media\(max-width:400px\)/); assert.match(source, /dshmem-dashboard-stats[^\n]+repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(source, /dshmem-dashboard-stat[^\n]+var\(--dsw-alias-bg-layer-1\)/);
  const tree = render(exported.probe.DashboardPanel, { data: state, onNavigate() {}, onAdd() {}, onReview() {} });
  assert.equal(nodes(tree).filter(n => n.props.className === 'dshmem-dashboard-stat').length, 4); assert.ok(!text(tree).includes('夜间'));
});
const nightlyState = () => ({ settings: { enabled: false, time: '03:00', timeZone: 'Asia/Shanghai', provider: 'provider-a', model: 'model-a', mode: 'review-all', maxSessions: 20, maxCalls: 20, maxInputChars: 24000, lookbackDays: 7 }, pending: [], audit: [], runs: [], running: false, available: true });
const nightlyProps = () => ({ nightly: state.nightly, onDirty() {} });
await test('N01 nightly tab uses real snapshot and dashboard entry appears only with payload', async () => {
  state.nightly = nightlyState(); state.nightly.pending = [{ id: 'p' }];
  state.nightly.runs = [{ id: 'old', status: 'old', startedAt: 1 }, { id: 'new', status: 'completed', startedAt: 2, added: 3 }];
  let tree = await page(); dashboardNode(tree).props.onNavigate('nightly'); tree = render(exported.MemoryPage);
  assert.equal(button(tree, '夜间整理').props['aria-selected'], true); assert.ok(nodes(tree).some(n => n.type === exported.probe.NightlyPanel));
  reset(); state.nightly = nightlyState(); tree = render(exported.probe.DashboardPanel, { data: state, onNavigate() {}, onAdd() {}, onReview() {} });
  assert.ok(text(tree).includes('夜间整理 · 未启用')); assert.ok(text(tree).includes('03:00 · Asia/Shanghai')); assert.ok(button(tree, '管理夜间整理 ›'));
});
await test('N02 enable and run require explicit data-transfer and cost consent', async () => {
  state.nightly = nightlyState(); const props = nightlyProps(); let tree = render(exported.probe.NightlyPanel, props); await tick(); tree = render(exported.probe.NightlyPanel, props);
  find(tree, n => n.type === 'input' && n.props.type === 'checkbox').props.onChange({ target: { checked: true } }); tree = render(exported.probe.NightlyPanel, props);
  allow = false; await button(tree, '保存夜间设置').props.onClick(); assert.equal(writes.length, 0);
  assert.ok(confirmations.at(-1).includes('各工作区')); assert.ok(confirmations.at(-1).includes('费用')); assert.ok(confirmations.at(-1).includes('provider-a')); assert.ok(confirmations.at(-1).includes('model-a')); assert.ok(confirmations.at(-1).includes('Asia/Shanghai'));
  allow = true; await button(tree, '保存夜间设置').props.onClick(); tree = render(exported.probe.NightlyPanel, props); assert.equal(writes[0].action, 'settings'); assert.equal(writes[0].settings.enabled, true); assert.equal(writes[0].settings.running, undefined);
  allow = false; await button(tree, '手动运行一次').props.onClick(); assert.equal(writes.length, 1);
  allow = true; await button(tree, '手动运行一次').props.onClick(); assert.equal(writes.at(-1).action, 'run');
});
await test('N03 provider and model labels expose real IDs; changing provider clears model', async () => {
  state.nightly = nightlyState(); const props = nightlyProps(); let tree = render(exported.probe.NightlyPanel, props); await tick(); tree = render(exported.probe.NightlyPanel, props);
  assert.ok(text(tree).includes('Provider B · provider-b')); assert.ok(text(tree).includes('Model A · model-a'));
  find(tree, n => n.props['aria-label'] === '夜间模型服务').props.onChange({ target: { value: 'provider-b' } }); tree = render(exported.probe.NightlyPanel, props);
  assert.equal(find(tree, n => n.props['aria-label'] === '夜间模型').props.value, ''); assert.equal(button(tree, '手动运行一次').props.disabled, true);
});
await test('N04 running locks configuration, review and undo while allowing cancellation', async () => {
  state.nightly = nightlyState(); state.nightly.running = true; state.nightly.pending = [{ id: 'p', action: 'add', record: { text: '候选事实' }, source: { text: '明确证据', sessionId: 's', eventSeq: 2 } }]; state.nightly.audit = [{ id: 'a', action: 'add', after: { text: '事实' } }];
  const props = nightlyProps(); let tree = render(exported.probe.NightlyPanel, props);
  assert.equal(find(tree, n => n.type === 'fieldset').props.disabled, true); assert.equal(button(tree, '确认此候选').props.disabled, true); assert.equal(button(tree, '拒绝此候选').props.disabled, true); assert.equal(button(tree, '撤销此变更').props.disabled, true);
  assert.equal(button(tree, '取消本次运行').props.disabled, false); await button(tree, '取消本次运行').props.onClick(); assert.equal(writes.at(-1).action, 'cancel');
});
await test('N05 candidate actions and failed optimistic undo show exact error and preserve draft', async () => {
  state.nightly = nightlyState(); state.nightly.pending = [{ id: 'p', action: 'update', targetId: 'old', record: { text: '新事实', evidence: '证据原句', scope: 'project', projectId: 'project-a' }, source: { text: '不得展示完整来源消息及其无关内容', sessionId: 'source-s', eventSeq: 7 } }];
  state.nightly.audit = [{ id: 'a', action: 'update', before: { text: '旧事实' }, after: { text: '新事实' } }, { id: 'b', action: 'reject' }, { id: 'c', action: 'add', undoneAt: 1 }];
  const props = nightlyProps(); let tree = render(exported.probe.NightlyPanel, props); assert.ok(text(tree).includes('证据原句')); assert.ok(text(tree).includes('source-s')); assert.ok(text(tree).includes('变更前：旧事实')); assert.ok(!text(tree).includes('不得展示完整来源消息及其无关内容'));
  await button(tree, '确认此候选').props.onClick(); assert.equal(writes.at(-1).id, 'p'); assert.equal(writes.at(-1).action, 'approve');
  tree = render(exported.probe.NightlyPanel, props); await button(tree, '拒绝此候选').props.onClick(); assert.equal(writes.at(-1).action, 'reject'); tree = render(exported.probe.NightlyPanel, props);
  assert.equal(nodes(tree).filter(n => n.type === 'button' && text(n) === '撤销此变更').length, 1);
  find(tree, n => n.props['aria-label'] === '夜间每日时间').props.onChange({ target: { value: '04:00' } }); tree = render(exported.probe.NightlyPanel, props);
  nightlyOverride = async () => ({ ok: false, error: 'undo-conflict: record changed after nightly update' });
  await button(tree, '撤销此变更').props.onClick(); tree = render(exported.probe.NightlyPanel, props);
  assert.ok(text(tree).includes('undo-conflict: record changed after nightly update')); assert.equal(find(tree, n => n.props['aria-label'] === '夜间每日时间').props.value, '04:00');
});
await test('N06 invalid schedule is rejected and settings saves are single flight', async () => {
  state.nightly = nightlyState(); const props = nightlyProps(); let tree = render(exported.probe.NightlyPanel, props);
  find(tree, n => n.props['aria-label'] === '夜间每日时间').props.onChange({ target: { value: '25:90' } }); tree = render(exported.probe.NightlyPanel, props);
  await button(tree, '保存夜间设置').props.onClick(); assert.equal(writes.length, 0);
  find(tree, n => n.props['aria-label'] === '夜间每日时间').props.onChange({ target: { value: '04:00' } }); tree = render(exported.probe.NightlyPanel, props);
  let release; nightlyOverride = () => new Promise(resolve => release = () => resolve({ ok: true, nightly: state.nightly }));
  const save = button(tree, '保存夜间设置'); const pending = save.props.onClick(); await save.props.onClick(); assert.equal(writes.length, 1); tree = render(exported.probe.NightlyPanel, props); assert.equal(find(tree, n => n.type === 'fieldset').props.disabled, true);
  release(); await pending;
});
await test('N07 update review shows original conditions and blocks structured one-click approval', () => {
  state.nightly = nightlyState();
  state.nightly.pending = [{ id: 'qualified', action: 'update', targetSnapshot: { text: '仅工作日偏好深色' }, record: { text: '偏好浅色' }, reviewReason: 'qualified-target' }];
  let tree = render(exported.probe.NightlyPanel, nightlyProps());
  assert.ok(text(tree).includes('原记忆：仅工作日偏好深色')); assert.ok(text(tree).includes('建议改为：偏好浅色')); assert.ok(text(tree).includes('完整前后文'));
  reset(); state.nightly = nightlyState(); state.nightly.pending = [{ id: 'structured', action: 'update', record: { text: '候选' }, reviewReason: 'structured-target' }];
  tree = render(exported.probe.NightlyPanel, nightlyProps()); assert.equal(button(tree, '确认此候选').props.disabled, true); assert.ok(text(tree).includes('不能一键批准'));
});
await test('N08 storage failure locks writes and presents recovery instruction', () => {
  state.nightly = { ...nightlyState(), storageError: '保存失败，请修复存储并重载插件' };
  const tree = render(exported.probe.NightlyPanel, nightlyProps());
  assert.equal(find(tree, n => n.type === 'fieldset').props.disabled, true); assert.equal(button(tree, '手动运行一次').props.disabled, true); assert.ok(text(tree).includes('重载插件'));
});
reset(); console.log(`\n${passed}/${passed} PASS (dashboard and nightly React mock; no live requests)`);
