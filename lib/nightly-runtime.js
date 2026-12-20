import { randomUUID } from 'node:crypto';
import { emptyNightState, normalizeNightSettings, nightSlot, selectUserEvents, buildNightPrompt, validateNightChanges, applyNightProposal, undoNightAudit } from './nightly.js';
import { modelRecords } from './shared.js';

// Services are injected by the Host adapter. No session paths, credentials, or tools.
export function createNightRuntime({ getStore, commit, save, getQuery, getLlm, projectForSession, rememberProject, mayLearn = () => true, now = Date.now }) {
  let active = null, disposed = false, storageFault = false;
  const durableSave = async () => { try { await save(); } catch (error) { storageFault = true; throw error; } };
  const bounded = (promise, signal, timeout = 120000) => new Promise((resolve, reject) => {
    let done = false;
    const finish = (fn, value) => { if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); fn(value); };
    const abort = () => finish(reject, new Error('cancelled'));
    const timer = setTimeout(() => finish(reject, new Error('operation-timeout')), timeout);
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    Promise.resolve(promise).then(value => finish(resolve, value), error => finish(reject, error));
  });
  const night = () => getStore().nightly;
  const check = signal => { if (disposed || signal?.aborted) throw new Error('cancelled'); };
  const stamp = () => now();
  function view() {
    const n = night();
    return { ...n, running: !!active, storageError: storageFault ? '保存失败，夜间任务已暂停；请检查磁盘并重载插件' : null, available: !!getQuery()?.listSessions && !!getLlm()?.stream,
      coverage: '当前 DSH 实例的会话库；按会话初始工作目录隔离，不跨配置或远程实例扫描' };
  }
  async function configure(input) {
    if (storageFault) throw new Error('保存失败后任务已暂停，请修复存储并重载插件');
    const n = night(), settings = normalizeNightSettings(input, n.settings);
    if (settings.enabled && (!settings.provider || !settings.model)) throw new Error('请选择提供商和模型后启用');
    if (active) throw new Error('任务运行中，请先停止再修改配置');
    const changedSchedule = settings.time !== n.settings.time || settings.timeZone !== n.settings.timeZone;
    const enabledAt = settings.enabled && !n.settings.enabled ? stamp() : n.enabledAt;
    commit({ ...getStore(), nightly: { ...n, settings, enabledAt,
      lastSlot: changedSchedule || (!n.settings.enabled && settings.enabled) ? nightSlot(stamp(), settings)?.slot || null : n.lastSlot } });
    await durableSave(); return view();
  }
  async function models(provider) {
    const llm = getLlm();
    if (!llm) throw new Error('LLM 服务不可用');
    if (!provider) return { providers: (llm.listProviders?.() || []).map(p => ({ id: p.id, name: p.name })) };
    if (!(llm.listProviders?.() || []).some(p => p.id === provider)) throw new Error('提供商不可用');
    return { models: (await llm.listModels(provider)).map(m => ({ id: m.id, name: m.name })) };
  }
  async function decide(id, accept) {
    if (storageFault) throw new Error('保存失败后任务已暂停，请修复存储并重载插件');
    if (active) throw new Error('任务运行中，请完成或停止后审阅');
    const proposal = night().pending.find(p => p.id === id);
    if (!proposal) throw new Error('候选不存在或已处理');
    if (accept) commit(applyNightProposal(getStore(), proposal, { automatic: false, now: stamp() }));
    const n = night();
    commit({ ...getStore(), nightly: { ...n, pending: n.pending.filter(p => p.id !== id),
      audit: accept ? n.audit : [...n.audit, { id: randomUUID(), action: 'reject', at: stamp(), proposalId: id, sourceSessionId: proposal.source?.sessionId, sourceEventSeq: proposal.source?.eventSeq }] } });
    await durableSave(); return view();
  }
  async function undo(id) {
    if (storageFault) throw new Error('保存失败后任务已暂停，请修复存储并重载插件');
    if (active) throw new Error('任务运行中，请完成或停止后撤销');
    commit(undoNightAudit(getStore(), id)); await durableSave(); return view();
  }
  async function callModel(llm, settings, prompt, signal, run) {
    // Enforce per-call deadline and output bound, in addition to run call limits.
    const controller = new AbortController();
    const abort = () => controller.abort(); signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, 120000);
    let text = '', finished = false;
    try {
      check(signal);
      const stream = llm.stream({ provider: settings.provider, model: settings.model,
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }], maxTokens: 3000, signal: controller.signal });
      const iterator = stream[Symbol.asyncIterator]();
      while (true) {
        const step = await bounded(iterator.next(), controller.signal);
        if (step.done) break;
        const chunk = step.value;
        check(signal); if (controller.signal.aborted) throw new Error('模型调用超时或已停止');
        // Current DSH uses `type`; accept the former test/adapter shape as well.
        const type = chunk.type || chunk.kind;
        if (type === 'text-delta') { text += chunk.text || ''; if (text.length > 48000) throw new Error('模型输出超过安全上限'); }
        if (type === 'usage') {
          run.inputTokens += chunk.usage?.inputTokens || 0; run.outputTokens += chunk.usage?.outputTokens || 0;
        }
        if (type === 'finish') {
          if (chunk.failure || (chunk.reason && chunk.reason.kind !== 'stop')) throw new Error('模型未完整返回结果');
          finished = true;
        }
      }
      check(signal); if (controller.signal.aborted || !finished) throw new Error('模型返回不完整');
      return JSON.parse(text);
    } finally { controller.abort(); clearTimeout(timer); signal.removeEventListener('abort', abort); }
  }
  async function execute(signal, trigger, slot) {
    const settings = { ...night().settings }, startedAt = stamp();
    const run = { id: randomUUID(), trigger, slot, startedAt, status: 'running', scanned: 0, calls: 0,
      added: 0, updated: 0, pending: 0, skipped: 0, rejected: 0, failed: 0, inputTokens: 0, outputTokens: 0 };
    night().runs.push(run);
    // Persist the claim before sending anything. Crash cannot duplicate the same scheduled slot.
    const previousSlot = night().lastSlot;
    let claimed = false;
    if (trigger === 'schedule') night().lastSlot = slot;
    const saveProgress = async () => { night().runs = night().runs.map(r => r.id === run.id ? { ...run } : r); await durableSave(); };
    try {
      await saveProgress(); claimed = true;
      const query = getQuery(), llm = getLlm();
      if (!query?.listSessions || !query?.readSession || !llm?.stream) throw new Error('会话或模型服务不可用');
      if (!settings.provider || !settings.model) throw new Error('尚未选择夜间模型');
      const all = await bounded(query.listSessions(signal), signal, 30000); check(signal);
      const records = all.filter(r => mayLearn(r.header?.id) && r.header?.origin !== 'subagent' && r.formatStatus !== 'migration-required');
      // Least recently scanned first; capped runs must not starve older workspaces.
      records.sort((a, b) => (night().cursors[a.header.id]?.checkedAt || 0) - (night().cursors[b.header.id]?.checkedAt || 0));
      run.availableSessions = records.length;
      for (const item of records) {
        check(signal);
        if (run.scanned >= settings.maxSessions || run.calls >= settings.maxCalls) break;
        const id = item.header.id; run.scanned++;
        const previousCursor = night().cursors[id];
        try {
          if (!mayLearn(id)) continue;
          const snapshot = await bounded(query.readSession(id), signal, 30000); check(signal);
          if (!mayLearn(id)) continue;
          const project = projectForSession({ header: snapshot.session });
          const cursor = night().cursors[id]?.seq ?? -1;
          const selected = selectUserEvents(snapshot, cursor, startedAt - settings.lookbackDays * 86400000,
            getStore().memories.filter(r => r.visibility === 'hidden'), settings.maxInputChars);
          run.skipped += selected.skipped || 0;
          if (selected.events.length) {
            const visible = modelRecords(getStore().memories, project?.id || '');
            // Bound reference context independently; no truncation of a fact.
            const refs = []; let size = 0;
            for (const record of visible) { const length = JSON.stringify(record).length; if (size + length > 12000) continue; refs.push(record); size += length; }
            let prompt = buildNightPrompt(selected.events, refs, project);
            while (prompt.length > settings.maxInputChars && refs.length) { refs.pop(); prompt = buildNightPrompt(selected.events, refs, project); }
            while (prompt.length > settings.maxInputChars && selected.events.length > 1) {
              const removed = selected.events.pop(); selected.throughSeq = Math.min(selected.throughSeq, removed.seq - 1);
              prompt = buildNightPrompt(selected.events, refs, project);
            }
            if (prompt.length > settings.maxInputChars) {
              // An indivisible message cannot fit including the instruction/JSON envelope.
              selected.throughSeq = selected.events[0].seq; run.skipped++;
              night().cursors[id] = { seq: selected.throughSeq, checkedAt: stamp() }; await saveProgress(); continue;
            }
            const sentSeqs = new Set(selected.events.map(e => e.seq));
            const factsBefore = JSON.stringify(getStore().memories.map(({ useCount, lastUsedAt, injectionCount, lastInjectedAt, ...r }) => r));
            if (!mayLearn(id)) continue;
            run.calls++;
            const output = await callModel(llm, settings, prompt, signal, run); check(signal);
            if (!mayLearn(id)) continue;
            const factsAfter = JSON.stringify(getStore().memories.map(({ useCount, lastUsedAt, injectionCount, lastInjectedAt, ...r }) => r));
            if (factsAfter !== factsBefore) throw new Error('memory-changed-during-extraction');
            // Recheck current hidden state after network I/O before publishing any proposal.
            const safe = selectUserEvents(snapshot, cursor, startedAt - settings.lookbackDays * 86400000,
              getStore().memories.filter(r => r.visibility === 'hidden'), settings.maxInputChars);
            // Include hidden rows for local duplicate/source rejection, never in the prompt.
            // Update targets must additionally belong to the exact reference set sent above.
            if (Array.isArray(output?.changes)) output.changes = output.changes.filter(c => c?.action !== 'update' || refs.some(r => r.id === c.targetId));
            const checked = validateNightChanges(output, { events: safe.events.filter(e => sentSeqs.has(e.seq)), records: getStore().memories, project, sessionId: id });
            run.rejected += checked.rejected.length;
            if (project) rememberProject(project);
            for (const proposal of checked.proposals) {
              check(signal);
              const auto = settings.mode !== 'review-all' && !proposal.requiresReview && (!proposal.requiresParaphraseReview || settings.mode === 'auto') && (proposal.action === 'add' || settings.mode === 'auto');
              if (auto) {
                try {
                  commit(applyNightProposal(getStore(), proposal, { automatic: true, now: stamp() }));
                  if (proposal.action === 'add') run.added++; else run.updated++;
                  continue;
                } catch { /* stale/conflicting changes stay pending, never overwrite silently */ }
              }
              if (!night().pending.some(p => p.source?.sessionId === proposal.source?.sessionId && p.source?.eventSeq === proposal.source?.eventSeq && p.record?.text === proposal.record?.text && p.targetId === proposal.targetId)) {
                night().pending.push(proposal); run.pending++;
              }
            }
          }
          night().cursors[id] = { seq: selected.throughSeq, checkedAt: stamp() };
          await saveProgress();
        } catch (error) {
          if (previousCursor) night().cursors[id] = previousCursor; else delete night().cursors[id];
          check(signal); run.failed++;
          if (storageFault) throw error;
          // Do not persist provider errors that might contain credential/response fragments.
          run.lastError = '部分会话处理失败；未推进失败会话游标，下次重试';
          night().cursors[id] = { seq: previousCursor?.seq ?? -1, checkedAt: stamp() };
          await saveProgress();
        }
      }
      run.status = run.failed ? 'partial' : 'completed';
    } catch (error) {
      if (!claimed && trigger === 'schedule') night().lastSlot = previousSlot;
      run.status = storageFault ? 'storage-error' : signal.aborted || disposed ? 'cancelled' : 'failed';
      run.lastError = storageFault ? '保存失败，任务已暂停，部分内存更改可能尚未落盘；请检查磁盘并重载插件' : run.status === 'cancelled' ? '任务已停止' : '任务失败，请检查服务和模型配置';
    } finally {
      run.finishedAt = stamp();
      // Pure proposal application may clone state; replace the run by ID in current state.
      const n = night(); n.runs = n.runs.map(r => r.id === run.id ? { ...run } : r).slice(-60);
      if (!storageFault) await durableSave();
    }
    return run;
  }
  function start(trigger = 'manual', slot = null) {
    if (disposed) throw new Error('插件已卸载');
    if (storageFault) return { ok: false, error: '保存失败后任务已暂停，请检查磁盘并重载插件' };
    if (active) return { ok: false, error: '已有任务运行中' };
    if (!getQuery()?.listSessions || !getQuery()?.readSession || !getLlm()?.stream) return { ok: false, error: '会话或模型服务不可用' };
    if (!night().settings.provider || !night().settings.model) return { ok: false, error: '请先选择并保存夜间模型' };
    const controller = new AbortController();
    active = { controller, promise: null };
    const job = active;
    job.promise = execute(controller.signal, trigger, slot).catch(() => null).finally(() => { if (active === job) active = null; });
    return { ok: true, started: true };
  }
  async function tick() {
    if (disposed || storageFault || active || !night().settings.enabled) return;
    const slot = nightSlot(stamp(), night().settings);
    if (slot && slot.dueAt >= night().enabledAt && slot.slot !== night().lastSlot) start('schedule', slot.slot);
  }
  async function recover() {
    let changed = false;
    for (const run of night().runs) if (run.status === 'running') { run.status = 'interrupted'; run.finishedAt = stamp(); changed = true; }
    if (changed) await durableSave();
  }
  return { view, configure, models, decide, undo, start, tick, recover,
    cancel: () => { active?.controller.abort(); return { ok: true }; },
    wait: async () => { await active?.promise; },
    dispose: async () => { disposed = true; active?.controller.abort(); await active?.promise; } };
}

export function restoreNightState(value) {
  const base = emptyNightState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const settings = normalizeNightSettings(value.settings || {}, base.settings);
  return { ...base, settings,
    cursors: value.cursors && typeof value.cursors === 'object' && !Array.isArray(value.cursors) ? Object.fromEntries(Object.entries(value.cursors).filter(([, c]) => Number.isSafeInteger(c?.seq) && c.seq >= -1 && Number.isFinite(c.checkedAt))) : {},
    pending: Array.isArray(value.pending) ? value.pending.filter(p => p && typeof p.id === 'string' && p.record && p.source) : [],
    audit: Array.isArray(value.audit) ? value.audit.filter(a => a && typeof a.id === 'string') : [],
    runs: Array.isArray(value.runs) ? value.runs.filter(r => r && typeof r.id === 'string').slice(-60) : [],
    lastSlot: typeof value.lastSlot === 'string' ? value.lastSlot : null,
    enabledAt: Number.isFinite(value.enabledAt) ? value.enabledAt : 0 };
}
