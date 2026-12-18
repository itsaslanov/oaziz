import { describe, expect, it } from 'vitest';
import {
  buildExperienceRecord,
  buildExperienceTranslationRows,
} from './experiencePayload';

describe('experience payload helpers', () => {
  it('cleans and normalizes the experience record', () => {
    const record = buildExperienceRecord({
      company: '  Acme  ',
      periodStart: ' 2024-01-01 ',
      periodEnd: '   ',
      sortOrder: '20',
      isPublished: 1,
    });

    expect(record).toEqual({
      company: 'Acme',
      period_start: '2024-01-01',
      period_end: null,
      sort_order: 20,
      is_published: true,
    });
  });

  it('never saves non-text values as text', () => {
    const record = buildExperienceRecord({
      company: { evil: true },
      periodStart: 42,
      periodEnd: 'not-a-date-but-text',
      sortOrder: 'abc',
      isPublished: 0,
    });

    expect(record).toEqual({
      company: '',
      period_start: null,
      period_end: 'not-a-date-but-text',
      sort_order: 0,
      is_published: false,
    });
  });

  it('builds both translation rows with English fallback', () => {
    const rows = buildExperienceTranslationRows('exp-1', {
      en: { title: '  Engineer ', description: ' Built things ' },
      ko: { title: '' },
    });

    expect(rows).toEqual([
      {
        experience_id: 'exp-1',
        locale: 'en',
        title: 'Engineer',
        description: 'Built things',
      },
      {
        experience_id: 'exp-1',
        locale: 'ko',
        title: 'Engineer',
        description: 'Built things',
      },
    ]);
  });

  it('trims Korean text and keeps an explicitly blank description blank', () => {
    const rows = buildExperienceTranslationRows('exp-1b', {
      en: { title: 'Engineer', description: 'Built things' },
      ko: { description: '  ' },
    });

    expect(rows[1]).toMatchObject({
      title: 'Engineer',
      description: '',
    });
  });

  it('uses the Korean text when present', () => {
    const rows = buildExperienceTranslationRows('exp-2', {
      en: { title: 'Engineer', description: 'Built things' },
      ko: { title: '엔지니어', description: '개발함' },
    });

    expect(rows[1]).toMatchObject({
      title: '엔지니어',
      description: '개발함',
    });
  });

  it('falls back safely when translations are missing', () => {
    expect(buildExperienceTranslationRows('exp-3')).toEqual([
      { experience_id: 'exp-3', locale: 'en', title: '', description: '' },
      { experience_id: 'exp-3', locale: 'ko', title: '', description: '' },
    ]);
  });

  it('falls back safely when translations are null', () => {
    expect(buildExperienceTranslationRows('exp-4', null)).toEqual([
      { experience_id: 'exp-4', locale: 'en', title: '', description: '' },
      { experience_id: 'exp-4', locale: 'ko', title: '', description: '' },
    ]);
  });
});
