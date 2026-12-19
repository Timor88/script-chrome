import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeHistory, recordResult } from '../src/background/history';
import { getHistory, HISTORY_LIMIT, HISTORY_MAX_LENGTH } from '../src/shared/history';

const result = { title: '二维码识别', content: '你好', format: 'text' } as const;
const enable = () => changeHistory({ action: 'enable', enabled: true });

describe('local result history', () => {
  beforeEach(() => {
    const store = {};
    vi.stubGlobal('chrome', { storage: { local: {
      get: async () => structuredClone(store),
      set: vi.fn(async values => { Object.assign(store, values); }),
    } } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('makes no writes until explicitly enabled', async () => {
    await recordResult(result, Date.now(), false);
    expect(chrome.storage.local.set).not.toHaveBeenCalled();
    expect(await getHistory()).toEqual({ enabledSince: null, entries: [] });
  });

  it('excludes errors, images, private tabs, empty results and oversized text', async () => {
    await enable();
    await recordResult(result, Date.now(), true);
    for (const fields of [{ error: true }, { format: 'image' as const }, { content: '' }, { content: 'x'.repeat(HISTORY_MAX_LENGTH + 1) }]) {
      await recordResult({ ...result, ...fields }, Date.now(), false);
    }
    expect((await getHistory()).entries).toHaveLength(0);
  });

  it('serializes concurrent writes, limits size and deletes individual entries', async () => {
    await enable();
    const writes = Array.from({ length: HISTORY_LIMIT + 3 }, (_, i) =>
      recordResult({ ...result, content: String(i) }, Date.now(), false));
    await Promise.all(writes);
    const { entries } = await getHistory();
    expect(entries).toHaveLength(HISTORY_LIMIT);
    expect(entries[0].content).toEqual(String(HISTORY_LIMIT + 2));
    expect(entries.at(-1)?.content).toBe('3');
    await changeHistory({ action: 'remove', id: entries[0].id });
    expect((await getHistory()).entries).toEqual(entries.slice(1));
  });

  it('prevents late writes after clearing or disabling', async () => {
    await enable();
    await recordResult(result, Date.now(), false);
    await changeHistory({ action: 'clear' });
    await recordResult(result, 0, false);
    expect((await getHistory()).entries).toHaveLength(0);
    await recordResult(result, Date.now(), false);
    expect((await getHistory()).entries).toHaveLength(1);
    await changeHistory({ action: 'enable', enabled: false });
    await recordResult(result, Date.now(), false);
    expect(await getHistory()).toEqual({ enabledSince: null, entries: [] });
  });
});
