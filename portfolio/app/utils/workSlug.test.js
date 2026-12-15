import { describe, expect, it } from 'vitest';
import { assignWorkSlugs, slugify } from './workSlug';

describe('slugify', () => {
  it('turns a project title into a URL slug', () => {
    expect(slugify('Glowing Perfume')).toBe('glowing-perfume');
    expect(slugify('Poster for Restaurant')).toBe('poster-for-restaurant');
  });

  it('removes accents and symbols, and trims dashes', () => {
    expect(slugify('Café Noël!')).toBe('cafe-noel');
    expect(slugify('  --My Speak 2.0--  ')).toBe('my-speak-2-0');
  });

  it('returns an empty slug for Korean-only or empty titles', () => {
    expect(slugify('한국어 제목')).toBe('');
    expect(slugify(null)).toBe('');
  });
});

describe('assignWorkSlugs', () => {
  it('prefers the stored slug, then the English title, then the id', () => {
    const slugs = assignWorkSlugs([
      { storedSlug: 'myspeak', englishName: 'MySpeak Team', fallbackId: '1' },
      { storedSlug: '', englishName: 'Glowing Perfume', fallbackId: '2' },
      { storedSlug: '', englishName: '', fallbackId: 'abc-3' },
    ]);
    expect(slugs).toEqual(['myspeak', 'glowing-perfume', 'abc-3']);
  });

  it('makes duplicate titles unique, so every project stays reachable', () => {
    const slugs = assignWorkSlugs([
      { englishName: 'Landing Page' },
      { englishName: 'Landing Page' },
      { englishName: 'Landing Page' },
    ]);
    expect(slugs).toEqual(['landing-page', 'landing-page-2', 'landing-page-3']);
  });
});
