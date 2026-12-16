import { describe, expect, it } from 'vitest';
import { getLinkKind, getPrimaryLabel, getPrivateSourceLabel, getSiteDomain, getSourceLink } from './linkKinds';

describe('getLinkKind', () => {
  it('recognises the common hosts', () => {
    expect(getLinkKind('https://github.com/itsaslanov/kiwikorea')).toBe('github');
    expect(getLinkKind('https://www.figma.com/design/abc/File')).toBe('figma');
    expect(getLinkKind('https://www.behance.net/gallery/1/x')).toBe('behance');
    expect(getLinkKind('https://dribbble.com/shots/1')).toBe('dribbble');
    expect(getLinkKind('https://gitlab.com/a/b')).toBe('gitlab');
  });

  it('falls back to other for unknown or invalid links', () => {
    expect(getLinkKind('https://example.com')).toBe('other');
    expect(getLinkKind('not a url')).toBe('other');
    expect(getLinkKind('')).toBe('other');
    expect(getLinkKind('https://notgithub.com.evil.io')).toBe('other');
  });
});

describe('getSiteDomain', () => {
  it('returns the domain of a live site', () => {
    expect(getSiteDomain('https://myspeak.team')).toBe('myspeak.team');
    expect(getSiteDomain('https://www.kiwikorea.com/listings')).toBe('kiwikorea.com');
    expect(getSiteDomain('https://scan.oaziz.cc')).toBe('scan.oaziz.cc');
  });

  it('skips design and code hosts and bad links', () => {
    expect(getSiteDomain('https://www.behance.net/gallery/1')).toBe('');
    expect(getSiteDomain('https://www.figma.com/design/x')).toBe('');
    expect(getSiteDomain('https://github.com/a/b')).toBe('');
    expect(getSiteDomain('')).toBe('');
    expect(getSiteDomain('not a url')).toBe('');
  });
});

describe('getSourceLink', () => {
  it('labels code and design sources', () => {
    expect(getSourceLink('https://github.com/a/b')).toEqual({ kind: 'github', label: 'Source code' });
    expect(getSourceLink('https://figma.com/file/x', 'ko')).toEqual({ kind: 'figma', label: 'Figma 파일' });
    expect(getSourceLink('https://example.com').label).toBe('Source');
  });
});

describe('getPrivateSourceLabel', () => {
  it('says repo for code and file for design', () => {
    expect(getPrivateSourceLabel('https://github.com/a/b', true)).toBe('Private repo');
    expect(getPrivateSourceLabel('https://figma.com/file/x', false)).toBe('Private file');
    expect(getPrivateSourceLabel('', true)).toBe('Private file');
    expect(getPrivateSourceLabel('', false)).toBe('Private repo');
  });
});

describe('getPrimaryLabel', () => {
  it('follows where the preview link goes', () => {
    expect(getPrimaryLabel('https://www.behance.net/gallery/1', true)).toBe('View on Behance');
    expect(getPrimaryLabel('https://www.figma.com/proto/x', true)).toBe('Open in Figma');
    expect(getPrimaryLabel('https://jelsiye.netlify.app', true)).toBe('View project');
    expect(getPrimaryLabel('https://myspeak.team', false)).toBe('Visit live site');
    expect(getPrimaryLabel('https://myspeak.team', false, 'ko')).toBe('사이트 방문');
  });
});
