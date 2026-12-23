import { describe, it, expect } from 'vitest';
import {
  normalizeAddressInput,
  isSafeNavigationUrl,
  isLikelyUrl,
  resolveInternalPanelId,
  SEARCH_ENGINES,
} from '@shared/url';

describe('URL vs Search detection (@shared/url)', () => {
  it('normalizes public domains to https://', () => {
    expect(normalizeAddressInput('github.com')).toEqual({
      url: 'https://github.com',
      isSearch: false,
      displayTitle: 'github.com',
    });
    expect(normalizeAddressInput('youtube.com/watch?v=123')).toEqual({
      url: 'https://youtube.com/watch?v=123',
      isSearch: false,
      displayTitle: 'youtube.com',
    });
  });

  it('normalizes localhost and LAN IPv4 addresses to http://', () => {
    expect(normalizeAddressInput('localhost:3000')?.url).toBe('http://localhost:3000');
    expect(normalizeAddressInput('localhost:5173/dashboard')?.url).toBe('http://localhost:5173/dashboard');
    expect(normalizeAddressInput('192.168.1.1')?.url).toBe('http://192.168.1.1');
    expect(normalizeAddressInput('127.0.0.1:8080')?.url).toBe('http://127.0.0.1:8080');
  });

  it('preserves explicit http:// and https:// URLs', () => {
    expect(normalizeAddressInput('https://github.com/openai')?.url).toBe('https://github.com/openai');
    expect(normalizeAddressInput('http://localhost:3000')?.url).toBe('http://localhost:3000/');
  });

  it('treats natural language queries as URL-encoded web searches', () => {
    const res1 = normalizeAddressInput('React tutorials');
    expect(res1?.isSearch).toBe(true);
    expect(res1?.url).toBe('https://www.google.com/search?q=React%20tutorials');

    const ddg = SEARCH_ENGINES.find((e) => e.key === 'duckduckgo')!.url;
    const res2 = normalizeAddressInput('how to learn DSA', ddg);
    expect(res2?.isSearch).toBe(true);
    expect(res2?.url).toBe('https://duckduckgo.com/?q=how%20to%20learn%20DSA');
  });

  it('rejects dangerous protocols and empty input', () => {
    expect(normalizeAddressInput('')).toBeNull();
    expect(normalizeAddressInput('   ')).toBeNull();
    expect(normalizeAddressInput('javascript:alert(1)')).toBeNull();
    expect(normalizeAddressInput('file:///etc/passwd')).toBeNull();
    expect(isSafeNavigationUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeNavigationUrl('https://github.com')).toBe(true);
    expect(isSafeNavigationUrl('lumen://newtab')).toBe(true);
  });

  it('handles internal lumen:// URLs and panel routing cleanly', () => {
    expect(normalizeAddressInput('lumen://newtab')).toEqual({
      url: 'lumen://newtab',
      isSearch: false,
      displayTitle: 'New Tab',
    });
    expect(resolveInternalPanelId('lumen://settings')).toBe('settings');
    expect(resolveInternalPanelId('lumen://canvas')).toBe('canvas');
    expect(resolveInternalPanelId('lumen://resources')).toBe('monitor');
    expect(resolveInternalPanelId('lumen://privacy')).toBe('privacy');
    expect(resolveInternalPanelId('https://example.com')).toBeNull();
  });

  it('does not treat invalid IP octets as URLs', () => {
    expect(isLikelyUrl('999.999.999.999')).toBe(false);
    expect(normalizeAddressInput('999.999.999.999')?.isSearch).toBe(true);
  });
});
