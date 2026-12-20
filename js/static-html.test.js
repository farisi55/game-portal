// Regression tests for static HTML iframe hardening (sandbox + referrerpolicy).
import { describe, it, expect } from 'vitest';
import gameHtml from '../game.html?raw';
import emulatorHtml from '../emulator/index.html?raw';
import runtimeHtml from '../emulator/runtime.html?raw';
import playerJs from '../js/player.js?raw';

function iframeTag(html, id) {
  const match = new RegExp(`<iframe[^>]*id="${id}"[^>]*>`).exec(html);
  expect(match, `iframe #${id} should exist`).toBeTruthy();
  return match[0];
}

function sandboxTokens(tag) {
  const match = /\bsandbox="([^"]*)"/.exec(tag);
  return match ? match[1].split(/\s+/).filter(Boolean) : [];
}

describe('Static iframe hardening', () => {
  it('game.html iframe has no unsafe sandbox combination, has referrerpolicy, and no unrestricted top navigation', () => {
    const tag = iframeTag(gameHtml, 'game-frame');
    const tokens = sandboxTokens(tag);
    expect(tokens).not.toContain('allow-same-origin');
    expect(tokens.includes('allow-scripts') && tokens.includes('allow-same-origin')).toBe(false);
    expect(tag).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(tag).not.toContain('allow-top-navigation');
    expect(tag).not.toContain('allow-top-navigation ');
  });

  it('emulator iframe does not combine allow-scripts and allow-same-origin and keeps referrerpolicy', () => {
    const tag = iframeTag(emulatorHtml, 'emu-iframe');
    const tokens = sandboxTokens(tag);
    expect(tokens.includes('allow-scripts') && tokens.includes('allow-same-origin')).toBe(false);
    expect(tag).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(tag).not.toContain('allow-top-navigation');
    expect(tag).not.toContain('allow-popups');
  });

  it('player.js never assigns allow-same-origin or an unsafe sandbox attribute to the game frame', () => {
    expect(playerJs).not.toContain('allow-same-origin');
    expect(playerJs).not.toMatch(/setAttribute\(\s*['"]sandbox['"]/);
  });

  it('emulator runtime validates message origin before booting', () => {
    expect(runtimeHtml).toContain("if (e.origin !== location.origin) return;");
    expect(runtimeHtml).toContain("parent.postMessage({ type: 'gimboot:runtime-ready' }, location.origin)");
  });
});
