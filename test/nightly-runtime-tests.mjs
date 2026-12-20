import assert from 'node:assert/strict';
import test from 'node:test';
import { createNightRuntime, restoreNightState } from '../lib/nightly-runtime.js';
import { emptyNightState } from '../lib/nightly.js';
import { normalizeRecord } from '../lib/shared.js';
const NOW = Date.parse('2026-10-29T04:00:00+08:00');
function snapshot(id = 'a', cwd = '/alpha', text = 'I prefer concise responses.') {
  return { session: { id, cwd, createdAt: NOW - 1000 }, inheritedEventCount: 0,
    events: [{ seq: 0, time: NOW - 500, type: 'user/message', data: { role: 'user', id: 'msg-' + id, source: { kind: 'user' }, content: [{ type: 'text', text }] } }] };
}
function fixture(options = {}) {
  let store = { memories: [], nightly: emptyNightState(), projects: [] }, clock = NOW, saves = 0, calls = 0, reads = 0;
  store.nightly.settings = { ...store.nightly.settings, provider: 'synthetic', model: 'test', ...options.settings };
  const snapshots = options.snapshots || [snapshot()];
  const prompts = [];
  const query = { async listSessions() { return snapshots.map(s => ({ header: s.session })); }, async readSession(id) { reads++; if (options.readSession) return options.readSession(id); return snapshots.find(s => s.session.id === id); } };
  const llm = { listProviders: () => [{ id: 'synthetic', name: 'Synthetic' }], listModels: async () => [{ id: 'test', name: 'Test' }],
    async *stream(request) {
      calls++; prompts.push(request.messages[0].content[0].text);
      if (options.respond) { yield* options.respond(request, store); return; }
      const data = JSON.parse(request.messages[0].content[0].text.split('\nDATA=')[1]);
      const e = data.events[0];
      yield { type: 'text-delta', text: JSON.stringify({ changes: [{ action: 'add', text: e.text, evidence: e.text, eventSeq: e.seq, scope: 'project' }] }) };
      yield { type: 'usage', usage: { inputTokens: 10, outputTokens: 5 } };
      yield { type: 'finish', reason: { kind: 'stop' } };
    } };
  const runtime = createNightRuntime({ mayLearn: options.mayLearn, getStore: () => store, commit: next => { store = next; },
    save: async () => { saves++; if (options.failSave || options.failSaveAt === saves) throw new Error('disk full'); },
    getQuery: () => query, getLlm: () => llm,
    projectForSession: s => ({ id: s.header.cwd, path: s.header.cwd, name: s.header.cwd }),
    rememberProject: p => { if (!store.projects.some(x => x.id === p.id)) store.projects.push(p); }, now: () => clock });
  return { runtime, get store() { return store; }, set store(v) { store = v; }, prompts,
    stats: () => ({ saves, calls, reads }), setTime: n => { clock = n; } };
}
test('disabled scheduler never reads sessions or calls model', async () => {
  const f = fixture(); await f.runtime.tick(); assert.deepEqual(f.stats(), { saves: 0, calls: 0, reads: 0 }); await f.runtime.dispose();
});
test('explicit model directory and missing route validation', async () => {
  const f = fixture(); assert.equal((await f.runtime.models()).providers[0].id, 'synthetic');
  assert.equal((await f.runtime.models('synthetic')).models[0].id, 'test'); await assert.rejects(f.runtime.models('unknown'));
  await f.runtime.configure({ provider: '', model: '' }); assert.equal(f.runtime.start().ok, false); await f.runtime.dispose();
});
test('manual run applies proven new memory and records usage and durable audit', async () => {
  const f = fixture(); assert.equal(f.runtime.start().ok, true); await f.runtime.wait();
  assert.equal(f.store.memories.length, 1); assert.equal(f.store.nightly.audit.length, 1);
  const r = f.store.nightly.runs[0]; assert.equal(r.status, 'completed'); assert.equal(r.added, 1); assert.equal(r.inputTokens, 10);
  assert.equal(f.store.nightly.cursors.a.seq, 0);
  f.runtime.start(); await f.runtime.wait(); assert.equal(f.stats().calls, 1); assert.equal(f.store.memories.length, 1);
  await f.runtime.undo(f.store.nightly.audit[0].id); assert.equal(f.store.memories[0].status, 'historical'); await f.runtime.dispose();
});
test('review-all persists proposal and only accepts stored id', async () => {
  const f = fixture({ settings: { mode: 'review-all' } }); f.runtime.start(); await f.runtime.wait();
  assert.equal(f.store.memories.length, 0); assert.equal(f.store.nightly.pending.length, 1);
  const persisted = JSON.parse(JSON.stringify(f.store)); f.store = { ...persisted, nightly: restoreNightState(persisted.nightly) };
  await assert.rejects(f.runtime.decide('forged', true));
  await f.runtime.decide(f.store.nightly.pending[0].id, true); assert.equal(f.store.memories.length, 1); assert.equal(f.store.nightly.pending.length, 0);
  await f.runtime.dispose();
});
test('hidden source does not leave host and project reference context stays separate', async () => {
  const f = fixture({ snapshots: [snapshot('a', '/alpha', 'HIDDEN_SOURCE'), snapshot('b', '/beta', 'I prefer concise responses.')] });
  f.store.memories = [normalizeRecord({ text: 'HIDDEN_SOURCE', visibility: 'hidden', sourceSessionId: 'a', sourceEventSeq: 0 }), normalizeRecord({ text: 'ALPHA_ONLY', scope: 'project', projectId: '/alpha' })];
  f.runtime.start(); await f.runtime.wait(); assert.equal(f.stats().calls, 1);
  assert.ok(!f.prompts.join('').includes('HIDDEN_SOURCE')); assert.ok(!f.prompts.join('').includes('ALPHA_ONLY'));
  assert.equal(f.store.memories.at(-1).projectId, '/beta'); await f.runtime.dispose();
});
test('session budget rotates across workspaces without starving older sessions', async () => {
  const f = fixture({ snapshots: [snapshot('a'), snapshot('b', '/beta')], settings: { maxSessions: 1, maxCalls: 1 } });
  f.runtime.start(); await f.runtime.wait(); f.setTime(NOW + 1000); f.runtime.start(); await f.runtime.wait();
  assert.ok(f.store.nightly.cursors.a); assert.ok(f.store.nightly.cursors.b); assert.equal(f.stats().calls, 2); await f.runtime.dispose();
});
test('malformed model output fails session without moving event cursor', async () => {
  const f = fixture({ respond: async function* () { yield { type: 'text-delta', text: 'not json' }; yield { type: 'finish', reason: { kind: 'stop' } }; } });
  f.runtime.start(); await f.runtime.wait(); assert.equal(f.store.nightly.runs[0].status, 'partial'); assert.equal(f.store.nightly.cursors.a.seq, -1); assert.equal(f.store.memories.length, 0); await f.runtime.dispose();
});
test('failed durable claim sends no history to model', async () => {
  const f = fixture({ failSave: true }); f.runtime.start(); await f.runtime.wait(); assert.equal(f.stats().calls, 0); assert.equal(f.stats().reads, 0); await f.runtime.dispose();
});
test('concurrent mutation invalidates in-flight extraction', async () => {
  const f = fixture({ respond: async function* (_, store) {
    store.memories.push(normalizeRecord({ text: 'new concurrent fact' }));
    yield { type: 'text-delta', text: JSON.stringify({ changes: [{ action: 'add', text: 'I prefer concise responses.', evidence: 'I prefer concise responses.', eventSeq: 0, scope: 'project' }] }) };
    yield { type: 'finish', reason: { kind: 'stop' } };
  } });
  f.runtime.start(); await f.runtime.wait(); assert.equal(f.store.memories.length, 1); assert.equal(f.store.nightly.cursors.a.seq, -1); await f.runtime.dispose();
});
test('one catch-up claim per slot across restart and future scheduling', async () => {
  const f = fixture(); await f.runtime.configure({ enabled: true });
  await f.runtime.tick(); assert.equal(f.stats().calls, 0); // no retrospective job on initial enable
  f.setTime(NOW + 86400000); await f.runtime.tick(); await f.runtime.wait(); assert.equal(f.stats().calls, 1);
  await f.runtime.tick(); await f.runtime.wait(); assert.equal(f.store.nightly.runs.length, 1);
  f.store.nightly.runs.push({ id: 'crash', status: 'running' }); await f.runtime.recover(); assert.equal(f.store.nightly.runs.at(-1).status, 'interrupted'); await f.runtime.dispose();
});
test('storage failure does not consume unclaimed schedule or advance failed cursor', async () => {
  const claim = fixture({ failSaveAt: 1 }); claim.runtime.start('schedule', '2026-10-29'); await claim.runtime.wait();
  assert.equal(claim.store.nightly.lastSlot, null); assert.equal(claim.stats().saves, 1); assert.equal(claim.store.nightly.runs[0].status, 'storage-error');
  assert.equal(claim.runtime.start().ok, false); await claim.runtime.dispose();
  const cursor = fixture({ failSaveAt: 2 }); cursor.runtime.start(); await cursor.runtime.wait();
  assert.equal(cursor.store.nightly.cursors.a, undefined); assert.ok(cursor.runtime.view().storageError); await cursor.runtime.dispose();
});
test('cancel releases uncooperative session reads and model iterators', async () => {
  let readEntered;
  const entered = new Promise(resolve => { readEntered = resolve; });
  const f = fixture({ readSession: () => { readEntered(); return new Promise(() => {}); } });
  f.runtime.start(); await entered; f.runtime.cancel(); await f.runtime.wait(); assert.equal(f.store.nightly.runs[0].status, 'cancelled'); await f.runtime.dispose();
  let modelEntered; const model = new Promise(resolve => { modelEntered = resolve; });
  const g = fixture({ respond: async function* () { modelEntered(); await new Promise(() => {}); } });
  g.runtime.start(); await model; await g.runtime.dispose(); assert.equal(g.store.nightly.runs[0].status, 'cancelled');
});
test('budget bounds entire serialized model request without splitting facts', async () => {
  const a = snapshot(); a.events.push({ ...a.events[0], seq: 1, data: { ...a.events[0].data, content: [{ type: 'text', text: 'X'.repeat(2500) }] } });
  const f = fixture({ snapshots: [a], settings: { maxInputChars: 2200 } });
  f.runtime.start(); await f.runtime.wait(); assert.ok(f.prompts.every(p => p.length <= 2200));
  assert.equal(f.stats().calls, 1); assert.equal(f.store.memories[0].text, 'I prefer concise responses.'); await f.runtime.dispose();
});
test('cancel aborts model and prevents writes, configuration is single-flight', async () => {
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const f = fixture({ respond: async function* (request) { entered(); await new Promise(resolve => request.signal.addEventListener('abort', resolve, { once: true })); yield { type: 'finish', reason: { kind: 'aborted' } }; } });
  f.runtime.start(); await started; assert.equal(f.runtime.start().ok, false); await assert.rejects(f.runtime.configure({ enabled: false }));
  f.runtime.cancel(); await f.runtime.wait(); assert.equal(f.store.nightly.runs[0].status, 'cancelled'); assert.equal(f.store.memories.length, 0); assert.equal(f.store.nightly.cursors.a, undefined); await f.runtime.dispose();
});

test('session permission excludes private sessions before any log read', async () => {
  const f = fixture({ mayLearn: () => false });
  f.runtime.start();
  await f.runtime.wait();
  assert.equal(f.stats().reads, 0);
  assert.equal(f.stats().calls, 0);
  await f.runtime.dispose();
});
