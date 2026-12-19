import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import manifest from '../public/manifest.json';
import { MSG } from '../src/shared/constants';
import type { ShowResult } from '../src/shared/types';

const tab = { id: 7, incognito: false, url: 'https://example.com/' };
const sendMessage = vi.fn();
const create = vi.fn();
const onCommand = vi.fn();
const listen = { addListener: vi.fn() };
const run = (name: string) => onCommand.mock.calls[0][0](name, tab);

beforeAll(async () => {
  vi.stubGlobal('chrome', {
    commands: { onCommand: { addListener: onCommand } },
    contextMenus: { onClicked: listen },
    runtime: {
      onInstalled: listen, onStartup: listen, onConnect: listen, onMessage: listen,
      getURL: (path: string) => 'chrome-extension://test/' + path,
    },
    tabs: { sendMessage, create },
    storage: { local: { get: async () => ({}) } },
  });
  await import('../src/background/message-handler');
});
afterAll(() => vi.unstubAllGlobals());

async function runSelection(name: string, text: string): Promise<ShowResult['payload']> {
  sendMessage.mockClear();
  sendMessage.mockResolvedValueOnce(text);
  await run(name);
  expect(sendMessage).toHaveBeenCalledWith(tab.id, { type: MSG.GET_SELECTION, fallbackToUrl: false });
  const output = sendMessage.mock.calls.at(-1)![1];
  expect(output.type).toBe(MSG.SHOW_RESULT);
  return output.payload;
}

describe('registered shortcuts', () => {
  it('uses four distinct defaults', () => {
    const defaults = Object.values(manifest.commands).flatMap(c => 'suggested_key' in c ? [c.suggested_key.default] : []);
    expect(defaults).toHaveLength(4);
    expect(new Set(defaults).size).toBe(4);
  });
  it('opens history without accessing the page selection', async () => {
    await run('open-history');
    expect(create).toHaveBeenCalledWith({ url: 'chrome-extension://test/src/options/index.html#history' });
    expect(sendMessage).not.toHaveBeenCalled();
  });
  it('scans the current tab on every press without reading selected text', async () => {
    expect(manifest.commands['toggle-page-decode'].suggested_key.default).toBe('Alt+Shift+P');
    sendMessage.mockClear();
    await run('toggle-page-decode');
    await run('toggle-page-decode');
    expect(sendMessage.mock.calls).toEqual([
      [tab.id, { type: MSG.PAGE_SCAN }],
      [tab.id, { type: MSG.PAGE_SCAN }],
    ]);
  });
  it('routes the selected text through local processors', async () => {
    expect(await runSelection('auto-decode', '534756736247383d')).toMatchObject({ content: 'Hello', autoCopy: true });
    expect(await runSelection('base64-encode', 'Hello')).toMatchObject({ content: 'SGVsbG8=' });
    expect(await runSelection('json-format', '{"x":1}')).toMatchObject({ content: '{\n  "x": 1\n}' });
  });
  it('does not copy errors or missing selection messages', async () => {
    for (const text of ['', 'not encoded']) {
      const output = await runSelection('auto-decode', text);
      expect(output.error).toBe(true);
      expect(output.autoCopy).toBeFalsy();
    }
  });
});
