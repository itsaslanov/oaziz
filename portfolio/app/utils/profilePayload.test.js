import { describe, expect, it } from 'vitest';
import {
  buildProfileTranslationRows,
  buildSocialRows,
  isValidEmail,
  isValidResumeUrl,
} from './profilePayload';

describe('profile payload helpers', () => {
  it('validates contact email and resume URLs', () => {
    expect(isValidEmail('its.aslanov@gmail.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a@b.com\r\nBcc: victim@example.com')).toBe(false);
    expect(isValidEmail('a?subject=spam@b.com')).toBe(false);

    expect(isValidResumeUrl('')).toBe(true);
    expect(isValidResumeUrl('/azizbek-aslanov-resume.pdf')).toBe(true);
    expect(isValidResumeUrl('https://example.com/resume.pdf')).toBe(true);
    expect(isValidResumeUrl('//example.com/resume.pdf')).toBe(false);
    expect(isValidResumeUrl('/\\example.com/resume.pdf')).toBe(false);
    expect(isValidResumeUrl('javascript:alert(1)')).toBe(false);
    expect(isValidResumeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isValidResumeUrl('vbscript:msgbox(1)')).toBe(false);
  });

  it('builds EN and KO profile rows with English fallbacks', () => {
    const rows = buildProfileTranslationRows(
      'main',
      {
        en: { fullName: ' Jane Doe ', headline: 'Engineer', about: 'Hello' },
        ko: { fullName: '', headline: '엔지니어', about: '' },
      },
      ' https://example.com/resume.pdf '
    );

    expect(rows).toEqual([
      {
        profile_id: 'main',
        locale: 'en',
        full_name: 'Jane Doe',
        headline: 'Engineer',
        about: 'Hello',
        resume_pdf: 'https://example.com/resume.pdf',
      },
      {
        profile_id: 'main',
        locale: 'ko',
        full_name: 'Jane Doe',
        headline: '엔지니어',
        about: 'Hello',
        resume_pdf: 'https://example.com/resume.pdf',
      },
    ]);
  });

  it('handles missing translation objects without throwing', () => {
    const rows = buildProfileTranslationRows('main', undefined, '');

    expect(rows).toEqual([
      {
        profile_id: 'main',
        locale: 'en',
        full_name: '',
        headline: '',
        about: '',
        resume_pdf: '',
      },
      {
        profile_id: 'main',
        locale: 'ko',
        full_name: '',
        headline: '',
        about: '',
        resume_pdf: '',
      },
    ]);
  });

  it('builds social rows, keeps existing ids and creates new ones', () => {
    let counter = 0;
    const result = buildSocialRows(
      [
        {
          id: 'github-id',
          link: ' https://github.com/itsaslanov ',
          sortOrder: 10,
          isPublished: true,
          translations: { en: { name: 'GitHub' }, ko: { name: '깃허브' } },
        },
        {
          link: 'https://www.linkedin.com/in/itsaslanov',
          isPublished: false,
          translations: { en: { name: 'LinkedIn' } },
        },
      ],
      () => `new-${(counter += 1)}`
    );

    expect(result.rows).toEqual([
      { id: 'github-id', link: 'https://github.com/itsaslanov', sort_order: 10, is_published: true },
      { id: 'new-1', link: 'https://www.linkedin.com/in/itsaslanov', sort_order: 10, is_published: false },
    ]);
    expect(result.translations).toEqual([
      { social_id: 'github-id', locale: 'en', name: 'GitHub' },
      { social_id: 'github-id', locale: 'ko', name: '깃허브' },
      { social_id: 'new-1', locale: 'en', name: 'LinkedIn' },
      { social_id: 'new-1', locale: 'ko', name: 'LinkedIn' },
    ]);
  });

  it('rejects social rows without a name or a valid URL', () => {
    expect(buildSocialRows([{ link: 'https://github.com/x', translations: { en: {} } }], () => 'x').error).toBe(
      'Name is required for social link 1.'
    );
    expect(
      buildSocialRows(
        [{ link: 'github.com/x', translations: { en: { name: 'GitHub' } } }],
        () => 'x'
      ).error
    ).toBe('Enter a valid http(s) URL for GitHub.');
    expect(buildSocialRows(null, () => 'x').error).toBe('Social links must be a list.');

    for (const dangerous of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      '//evil.example',
    ]) {
      expect(
        buildSocialRows(
          [{ link: dangerous, translations: { en: { name: 'Bad link' } } }],
          () => 'x'
        ).error
      ).toBe('Enter a valid http(s) URL for Bad link.');
    }
  });
});
