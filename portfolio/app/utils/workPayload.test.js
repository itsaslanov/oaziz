import { describe, expect, it } from 'vitest';
import { buildTranslationRows, buildWorkRecord } from './workPayload';

describe('buildWorkRecord (admin form → database row)', () => {
  it('cleans and normalizes every field', () => {
    const record = buildWorkRecord({
      workCategory: 'frontend',
      usedTech: '  Next.js  ',
      year: '2026',
      status: 'live',
      stack: [{ group: 'Frontend', items: ['Next.js', '  '] }],
      sortOrder: 'abc',
      isPublished: 'yes',
    });

    expect(record).toMatchObject({
      work_category: 'development',
      used_tech: 'Next.js',
      year: 2026,
      status: 'live',
      stack: [{ group: 'Frontend', items: ['Next.js'] }],
      sort_order: 0,
      is_published: true,
      repo_private: false,
    });
  });

  it('never saves non-text values as text', () => {
    const record = buildWorkRecord({ githubUrl: { evil: true }, projectImage: 42 });
    expect(record.github_url).toBe('');
    expect(record.project_image).toBe('');
  });
});

describe('buildTranslationRows', () => {
  it('makes one English and one Korean row', () => {
    const rows = buildTranslationRows('w1', {
      en: { projectName: 'MySpeak', description: 'Voice rooms' },
      ko: { projectName: '마이스피크', description: '음성 채팅방' },
    });
    expect(rows.map((r) => [r.locale, r.project_name])).toEqual([
      ['en', 'MySpeak'],
      ['ko', '마이스피크'],
    ]);
  });

  it('fills empty Korean fields from English', () => {
    const rows = buildTranslationRows('w1', {
      en: { projectName: 'MySpeak', description: 'Voice rooms', sections: [{ title: 'Result', body: 'Live' }] },
      ko: { projectName: '마이스피크' },
    });
    const ko = rows[1];
    expect(ko.project_name).toBe('마이스피크');
    expect(ko.description).toBe('Voice rooms');
    expect(ko.sections).toEqual([{ title: 'Result', body: 'Live' }]);
  });

  it('falls back safely when translations are null', () => {
    expect(buildTranslationRows('w2', null)).toEqual([
      { work_id: 'w2', locale: 'en', project_name: '', description: '', role: '', sections: [] },
      { work_id: 'w2', locale: 'ko', project_name: '', description: '', role: '', sections: [] },
    ]);
  });
});
