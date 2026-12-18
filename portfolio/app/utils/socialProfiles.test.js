import { describe, expect, it } from 'vitest';
import {
  buildSocialUrl,
  detectSocialPlatform,
  getSocialPlatformConfig,
  normalizeSocialUsername,
} from './socialProfiles';

describe('social profiles', () => {
  it('detects GitHub, LinkedIn and Instagram by name or link', () => {
    expect(detectSocialPlatform({ nameEn: 'GitHub' })).toBe('github');
    expect(detectSocialPlatform({ nameKo: '깃허브' })).toBe('github');
    expect(detectSocialPlatform({ nameEn: 'LinkedIn' })).toBe('linkedin');
    expect(detectSocialPlatform({ nameKo: '링크드인' })).toBe('linkedin');
    expect(detectSocialPlatform({ nameEn: 'Instagram' })).toBe('instagram');
    expect(detectSocialPlatform({ nameKo: '인스타그램' })).toBe('instagram');

    expect(detectSocialPlatform({ link: 'https://github.com/itsaslanov' })).toBe('github');
    expect(detectSocialPlatform({ link: 'https://www.linkedin.com/in/itsaslanov' })).toBe(
      'linkedin'
    );
    expect(detectSocialPlatform({ link: 'https://www.instagram.com/kr.oaziz' })).toBe(
      'instagram'
    );
    expect(detectSocialPlatform({ nameEn: 'Behance', link: 'https://www.behance.net/x' })).toBe(
      null
    );
  });

  it('extracts usernames from links or bare handles', () => {
    expect(normalizeSocialUsername('https://github.com/itsaslanov', 'github')).toBe(
      'itsaslanov'
    );
    expect(
      normalizeSocialUsername('https://www.linkedin.com/in/itsaslanov/', 'linkedin')
    ).toBe('itsaslanov');
    expect(
      normalizeSocialUsername('https://www.instagram.com/kr.oaziz?hl=en', 'instagram')
    ).toBe('kr.oaziz');

    expect(normalizeSocialUsername('  @itsaslanov  ', 'github')).toBe('itsaslanov');
    expect(normalizeSocialUsername('kr.oaziz', 'instagram')).toBe('kr.oaziz');
    expect(normalizeSocialUsername('www.instagram.com/kr.oaziz/', 'instagram')).toBe(
      'kr.oaziz'
    );
    expect(normalizeSocialUsername('', 'github')).toBe('');
    expect(normalizeSocialUsername('someone', 'other')).toBe('');
  });

  it('builds the full profile URL from a username', () => {
    expect(buildSocialUrl('github', 'itsaslanov')).toBe(
      'https://github.com/itsaslanov'
    );
    expect(buildSocialUrl('linkedin', '@itsaslanov')).toBe(
      'https://www.linkedin.com/in/itsaslanov'
    );
    expect(buildSocialUrl('instagram', 'kr.oaziz')).toBe(
      'https://www.instagram.com/kr.oaziz'
    );
    expect(buildSocialUrl('instagram', 'https://www.instagram.com/kr.oaziz')).toBe(
      'https://www.instagram.com/kr.oaziz'
    );
    expect(buildSocialUrl('github', '')).toBe('');
    expect(buildSocialUrl('other', 'x')).toBe('');
  });

  it('exposes placeholder examples and labels', () => {
    expect(getSocialPlatformConfig('github')).toEqual(
      expect.objectContaining({ label: 'GitHub', example: 'itsaslanov' })
    );
    expect(getSocialPlatformConfig('other')).toBeNull();
  });
});
