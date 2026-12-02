import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, writeFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeRecord } from '../lib/shared.js';
const source = (await readFile(new URL('../lib/index.js', import.meta.url), 'utf8'))
  .replace("from './shared.js'", 'from ' + JSON.stringify(new URL('../lib/shared.js', import.meta.url).href))
  .replace("from './nightly-runtime.js'", 'from ' + JSON.stringify(new URL('../lib/nightly-runtime.js', import.meta.url).href));
let serial = 0;
async function module() { return import('data:text/javascript;base64,' + Buffer.from(source + '\nexport { loadState, flush, handleRpc }; // ' + serial++).toString('base64')); }
async function isolated(fn) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-night-host-')), previous = process.env.DSH_MEMORY_DIR;
  process.env.DSH_MEMORY_DIR = root;
  try { await fn(root); } finally { if (previous === undefined) delete process.env.DSH_MEMORY_DIR; else process.env.DSH_MEMORY_DIR = previous; await rm(root, { recursive: true, force: true }); }
}
function host(mod) {
  const routes = new Map(), dispose = [];
  const ctx = { tools: { register() {} }, connection: { fetch: { register: r => routes.set(r.path, r) } }, on() {}, effect: fn => dispose.push(fn()),
    llm: { stream() { throw new Error('Tests must not call a real model'); }, listProviders: () => [{ id: 'test', name: 'Test' }], listModels: async () => [{ id: 'model', name: 'Model' }] } };
  mod.apply(ctx);
  return { async request(path, body) {
    const req = new Request('http://localhost' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    return (await routes.get(path.split('?')[0]).fetch(req)).json();
  }, async stop() { for (const fn of dispose.reverse()) await fn?.(); await mod.flush(); } };
}
test('old store remains compatible and night settings persist without enabling by default', async () => isolated(async root => {
  const old = { version: 1, memories: [normalizeRecord({ text: 'synthetic old fact' })], settings: {}, projects: [] };
  await writeFile(join(root, 'memory.json'), JSON.stringify(old));
  const mod = await module(), h = host(mod);
  assert.equal((await h.request('/api/memory/state')).nightly.settings.enabled, false);
  const settings = await h.request('/api/memory/nightly', { action: 'settings', settings: { provider: 'test', model: 'model', mode: 'auto' } });
  assert.equal(settings.ok, true); assert.equal(settings.nightly.settings.enabled, false);
  assert.equal((await h.request('/api/memory/nightly?models=1')).providers[0].id, 'test');
  await h.stop();
  const reloaded = await module(), state = await reloaded.loadState();
  assert.equal(state.memories[0].text, 'synthetic old fact'); assert.equal(state.nightly.settings.mode, 'auto'); assert.equal(state.nightly.settings.enabled, false);
}));
test('foreground pending candidates survive reload and rejection is durable', async () => isolated(async root => {
  const candidate = normalizeRecord({ text: 'synthetic candidate', source: 'auto' });
  await writeFile(join(root, 'memory.json'), JSON.stringify({ memories: [], settings: {}, pendingCaptures: [candidate] }));
  const mod = await module(), h = host(mod);
  assert.equal((await h.request('/api/memory/state')).pending[0].id, candidate.id);
  assert.equal((await mod.handleRpc({ action: 'reject', payload: { id: candidate.id } })).ok, true); await h.stop();
  const reload = await module(); assert.equal((await reload.handleRpc({ action: 'state' })).pending.length, 0);
}));
test('export and replacement import preserve audit but never auto-enable nightly tasks', async () => isolated(async () => {
  const mod = await module(), h = host(mod); const state = await mod.loadState();
  state.nightly.settings = { ...state.nightly.settings, provider: 'test', model: 'model', enabled: true };
  state.nightly.audit = [{ id: 'synthetic-audit', action: 'reject', at: 1 }];
  const exported = await mod.handleRpc({ action: 'export' });
  assert.equal(exported.data.nightly.settings.enabled, false); assert.equal(state.nightly.settings.enabled, true);
  assert.equal(exported.data.nightly.audit[0].id, 'synthetic-audit');
  const data = JSON.parse(JSON.stringify(exported.data)); data.nightly.settings.enabled = true;
  assert.equal((await mod.handleRpc({ action: 'import', payload: { mode: 'replace', data } })).ok, true);
  assert.equal(state.nightly.settings.enabled, false); assert.equal(state.nightly.audit[0].id, 'synthetic-audit');
  await h.stop();
}));
test('read-only recovery blocks night settings and leaves corrupt bytes untouched', async () => isolated(async root => {
  const path = join(root, 'memory.json'); await writeFile(path, '{broken');
  const mod = await module(), h = host(mod);
  assert.equal((await h.request('/api/memory/nightly', { action: 'settings', settings: { provider: 'test', model: 'model' } })).ok, false);
  await h.stop(); assert.equal(await readFile(path, 'utf8'), '{broken');
}));
