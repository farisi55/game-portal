// Regression tests for static HTML iframe hardening (sandbox + referrerpolicy).
import { describe, it, expect } from 'vitest';
import gameHtml from '../game.html?raw';
import emulatorHtml from '../emulator/index.html?raw';
import runtimeHtml from '../emulator/runtime.html?raw';

function iframeTag(html, id) {
  const match = new RegExp(`<iframe[^>]*id="${id}"[^>]*>`).exec(html);
  expect(match, `iframe #${id} should exist`).toBeTruthy();
  return match[0];
}

describe('Static iframe hardening', () => {
  it('game.html iframe has a default sandbox, referrerpolicy, and no unrestricted top navigation', () => {
    const tag = iframeTag(gameHtml, 'game-frame');
    expect(tag).toContain('sandbox="allow-scripts allow-same-origin"');
    expect(tag).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(tag).not.toContain('allow-top-navigation');
    expect(tag).not.toContain('allow-top-navigation ');
  });

  it('emulator iframe has a sandbox, referrerpolicy, and the tokens the runtime needs', () => {
    const tag = iframeTag(emulatorHtml, 'emu-iframe');
    expect(tag).toContain(
      'sandbox="allow-scripts allow-same-origin allow-downloads allow-pointer-lock"'
    );
    expect(tag).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(tag).not.toContain('allow-top-navigation');
    expect(tag).not.toContain('allow-popups');
  });

  it('emulator runtime validates message origin before booting', () => {
    expect(runtimeHtml).toContain("if (e.origin !== location.origin) return;");
    expect(runtimeHtml).toContain("parent.postMessage({ type: 'gimboot:runtime-ready' }, location.origin)");
  });
});
