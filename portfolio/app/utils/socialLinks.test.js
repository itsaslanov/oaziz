import { describe, expect, it } from 'vitest';
import { sortSocialLinks } from './socialLinks';

describe('sortSocialLinks', () => {
  const links = [
    { name: 'Behance', link: 'https://www.behance.net/itsaslanov' },
    { name: 'Instagram', link: 'https://www.instagram.com/kr.oaziz' },
    { name: 'GitHub', link: 'https://github.com/itsaslanov' },
    { name: 'LinkedIn', link: 'https://www.linkedin.com/in/itsaslanov' },
  ];

  it('orders GitHub, LinkedIn, Instagram, then the rest', () => {
    expect(sortSocialLinks(links).map((l) => l.name)).toEqual([
      'GitHub',
      'LinkedIn',
      'Instagram',
      'Behance',
    ]);
  });

  it('does not change the original list', () => {
    const copy = [...links];
    sortSocialLinks(links);
    expect(links).toEqual(copy);
  });

  it('handles a missing list', () => {
    expect(sortSocialLinks()).toEqual([]);
  });
});
