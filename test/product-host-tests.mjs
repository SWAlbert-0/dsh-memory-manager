import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { normalizeRecord } from '../lib/shared.js';
const source = (await readFile(new URL('../lib/index.js', import.meta.url), 'utf8'))
  .replace("from './shared.js'", 'from ' + JSON.stringify(new URL('../lib/shared.js', import.meta.url).href))
  .replace("from './nightly-runtime.js'", 'from ' + JSON.stringify(new URL('../lib/nightly-runtime.js', import.meta.url).href));
let serial = 0;
async function fixture(run) {
  const previous = process.env.DSH_MEMORY_DIR, root = await mkdtemp(join(tmpdir(), 'dsh-product-'));
  process.env.DSH_MEMORY_DIR = root;
  const mod = await import('data:text/javascript;base64,' + Buffer.from(source + '\nexport {loadState,handleRpc,flush}; //' + serial++).toString('base64'));
  const state = await mod.loadState();
  const rpc = (action, payload) => mod.handleRpc({ action, payload });
  try { await run({ state, rpc, root, mod }); } finally { await mod.flush(); if (previous === undefined) delete process.env.DSH_MEMORY_DIR; else process.env.DSH_MEMORY_DIR = previous; await rm(root, { recursive: true, force: true }); }
}
const seed = extra => normalizeRecord({ text: 'old', ...extra });
const correct = (r, more = {}) => ({ id: r.id, expected: structuredClone(r), text: 'new', scope: r.scope, projectId: r.projectId, ...more });
test('simple correction preserves every noneditable legacy boundary and writes full history', async () => fixture(async ({ state, rpc }) => {
  const old = seed({ kind: 'episodic', category: 'display', key: 'style', value: 'old', tags: ['legacy'], strategy: 'advanced', importance: 5,
    person: 'Alice', relationship: 'colleague', conditions: 'weekdays only', occurredAt: 100, validFrom: 200, validUntil: 9999999999999,
    visibility: 'hidden', pinned: true, status: 'historical', evidence: 'original source', sourceSessionId: 's', sourceEventSeq: 1, evidenceRefs: [{ recordId: 'source' }] });
  old.legacyExtension = { preserve: true }; state.memories.push(old);
  const result = await rpc('correct', correct(old)); assert.equal(result.ok, true);
  assert.equal(result.memory.text, 'new'); assert.equal(result.memory.value, 'new');
  for (const k of ['kind','category','key','tags','strategy','importance','person','relationship','conditions','occurredAt','validFrom','validUntil','visibility','pinned','status','evidence','sourceSessionId','sourceEventSeq','evidenceRefs','legacyExtension']) assert.deepEqual(result.memory[k], old[k], k);
  assert.equal(state.history.length, 1); assert.deepEqual(state.history[0].before, old); assert.deepEqual(state.history[0].after, result.memory);
  assert.equal(result.memory.confirmation, 'user-edited');
}));
test('stale edits fail without losing either newer facts or history', async () => fixture(async ({ state, rpc }) => {
  const old = seed(); state.memories.push(old); const draft = correct(old);
  await rpc('update', { id: old.id, patch: { visibility: 'hidden' } });
  const result = await rpc('correct', draft); assert.equal(result.ok, false); assert.equal(state.memories[0].text, 'old'); assert.equal(state.memories[0].visibility, 'hidden'); assert.equal(state.history.length, 0);
}));
test('usage changes do not create false edit conflicts', async () => fixture(async ({ state, rpc }) => {
  const old = seed(); state.memories.push(old); const draft = correct(old); old.injectionCount = 10; old.lastInjectedAt = Date.now();
  assert.equal((await rpc('correct', draft)).ok, true); assert.equal(state.memories[0].injectionCount, 10);
}));
test('body and scope are the only editable fields and project must be registered', async () => fixture(async ({ state, rpc }) => {
  const old = seed({ visibility: 'hidden' }); state.memories.push(old);
  assert.equal((await rpc('correct', correct(old, { scope: 'project', projectId: 'invented' }))).ok, false);
  const project = (await rpc('register-project', { path: '/synthetic/project' })).project;
  const result = await rpc('correct', correct(old, { scope: 'project', projectId: project.id, visibility: 'visible', pinned: true, conditions: 'injected' }));
  assert.equal(result.ok, true); assert.equal(result.memory.projectId, project.id); assert.equal(result.memory.visibility, 'hidden'); assert.equal(result.memory.pinned, false); assert.equal(result.memory.conditions, '');
}));
test('empty body, missing comparison snapshot, unknown record and invalid scope reject', async () => fixture(async ({ state, rpc }) => {
  const old = seed(); state.memories.push(old);
  for (const more of [{ text: ' ' }, { expected: undefined }, { id: 'missing' }, { scope: 'all' }, { text: 'x'.repeat(5001) }]) assert.equal((await rpc('correct', correct(old, more))).ok, false);
  assert.equal(state.history.length, 0);
}));
test('unchanged edit does not manufacture a correction entry', async () => fixture(async ({ state, rpc }) => {
  const old = seed(); state.memories.push(old); const result = await rpc('correct', correct(old, { text: old.text }));
  assert.equal(result.unchanged, true); assert.equal(state.history.length, 0);
}));
test('correction history persists and survives explicit export and replacement import', async () => fixture(async ({ state, rpc, mod, root }) => {
  const old = seed(); state.memories.push(old); await rpc('correct', correct(old)); await mod.flush();
  const raw = JSON.parse(await readFile(join(root, 'memory.json'), 'utf8')); assert.equal(raw.history[0].before.text, 'old');
  const exported = await rpc('export'); assert.equal(exported.data.history[0].after.text, 'new');
  await rpc('import', { mode: 'replace', data: JSON.parse(JSON.stringify(exported.data)) }); assert.equal(state.history[0].before.text, 'old');
}));
