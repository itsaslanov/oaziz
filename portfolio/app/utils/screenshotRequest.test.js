import { describe, expect, it } from 'vitest';
import { buildScreenshotRequest, normalizeScreenshotUrl, pageInfoFromMeta } from './screenshotRequest';

describe('normalizeScreenshotUrl', () => {
  it('accepts public https and http pages', () => {
    expect(normalizeScreenshotUrl('https://myspeak.team')).toBe('https://myspeak.team/');
    expect(normalizeScreenshotUrl('http://example.com/a?b=1')).toBe('http://example.com/a?b=1');
  });

  it('adds https when the scheme is missing', () => {
    expect(normalizeScreenshotUrl('  scan.oaziz.cc/menu ')).toBe('https://scan.oaziz.cc/menu');
  });

  it('rejects empty, invalid and non-web URLs', () => {
    expect(() => normalizeScreenshotUrl('')).toThrow(/Preview URL/);
    expect(() => normalizeScreenshotUrl('https://')).toThrow(/valid/);
    expect(() => normalizeScreenshotUrl('ftp://example.com')).toThrow(/http/);
    expect(() => normalizeScreenshotUrl('javascript:alert(1)')).toThrow();
  });

  it('rejects local and private hosts', () => {
    for (const url of [
      'http://localhost:3000',
      'http://127.0.0.1',
      'http://10.0.0.5',
      'http://192.168.1.10',
      'http://172.20.1.1',
      'http://169.254.169.254/latest',
      'http://[::1]/',
      'http://printer.local',
      'http://intranet',
    ]) {
      expect(() => normalizeScreenshotUrl(url), url).toThrow(/public/);
    }
  });

  it('rejects URLs with credentials', () => {
    expect(() => normalizeScreenshotUrl('https://user:pass@example.com')).toThrow(/login/);
  });
});

describe('buildScreenshotRequest', () => {
  it('uses the free endpoint without a key', () => {
    const { endpoint, headers } = buildScreenshotRequest('example.com', 'desktop');
    const url = new URL(endpoint);
    expect(url.origin).toBe('https://api.microlink.io');
    expect(url.searchParams.get('url')).toBe('https://example.com/');
    expect(url.searchParams.get('screenshot')).toBe('true');
    expect(url.searchParams.get('viewport.width')).toBe('1440');
    expect(url.searchParams.get('viewport.isMobile')).toBe('false');
    expect(headers).toEqual({});
  });

  it('uses a phone viewport for mobile', () => {
    const url = new URL(buildScreenshotRequest('example.com', 'mobile').endpoint);
    expect(url.searchParams.get('viewport.width')).toBe('390');
    expect(url.searchParams.get('viewport.deviceScaleFactor')).toBe('3');
    expect(url.searchParams.get('viewport.isMobile')).toBe('true');
  });

  it('uses the pro endpoint and header with a key', () => {
    const { endpoint, headers } = buildScreenshotRequest('example.com', 'desktop', 'abc');
    expect(endpoint.startsWith('https://pro.microlink.io/')).toBe(true);
    expect(headers).toEqual({ 'x-api-key': 'abc' });
  });

  it('rejects unknown devices', () => {
    expect(() => buildScreenshotRequest('example.com', 'watch')).toThrow(/device/);
  });
});

describe('buildScreenshotRequest meta', () => {
  it('asks for metadata only when requested', () => {
    expect(new URL(buildScreenshotRequest('example.com').endpoint).searchParams.get('meta')).toBe('false');
    expect(new URL(buildScreenshotRequest('example.com', 'desktop', '', { withMeta: true }).endpoint).searchParams.get('meta')).toBe('true');
  });
});

describe('pageInfoFromMeta', () => {
  it('splits a title into name and tagline', () => {
    expect(pageInfoFromMeta({ title: 'MySpeak \u2014 Voice rooms for gamers' })).toEqual({ name: 'MySpeak', description: 'Voice rooms for gamers' });
    expect(pageInfoFromMeta({ title: 'Kiwi | Buy and sell in Korea' }).name).toBe('Kiwi');
  });

  it('prefers the meta description', () => {
    expect(pageInfoFromMeta({ title: 'Oaziz Menu - QR menus', description: 'QR menus for restaurants in Korea.' }).description).toBe('QR menus for restaurants in Korea.');
  });

  it('uses a shorter publisher name when the title contains it', () => {
    expect(pageInfoFromMeta({ title: 'Welcome to Kiwi Korea marketplace', publisher: 'Kiwi Korea' }).name).toBe('Kiwi Korea');
  });

  it('trims long text on a word boundary', () => {
    const { description } = pageInfoFromMeta({ title: 'A', description: 'word '.repeat(60) });
    expect(description.length).toBeLessThanOrEqual(121);
    expect(description.endsWith('\u2026')).toBe(true);
  });

  it('removes the name when the description repeats it', () => {
    expect(
      pageInfoFromMeta({ title: 'MySpeak \u2014 Live Voice Rooms', description: 'MySpeak \u2014 Real-time voice rooms' }),
    ).toEqual({ name: 'MySpeak', description: 'Real-time voice rooms' });
    expect(pageInfoFromMeta({ title: 'Kiwi', description: 'Kiwi is a marketplace for foreigners' }).description).toBe(
      'A marketplace for foreigners',
    );
    expect(pageInfoFromMeta({ title: 'Kiwi - Buy and sell', description: 'Kiwi' }).description).toBe('Buy and sell');
  });

  it('handles missing metadata', () => {
    expect(pageInfoFromMeta({})).toEqual({ name: '', description: '' });
  });
});
