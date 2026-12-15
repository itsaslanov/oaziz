import { describe, expect, it } from 'vitest';
import {
  cleanYear,
  getWorkStatusLabel,
  normalizeWorkStatus,
  parseSectionsText,
  parseStackText,
  sectionsToText,
  stackToText,
} from './workDetailsFields';

describe('cleanYear', () => {
  it('accepts a real year', () => {
    expect(cleanYear('2026')).toBe(2026);
    expect(cleanYear(2021)).toBe(2021);
  });

  it('rejects empty, wrong or impossible years', () => {
    expect(cleanYear('')).toBeNull();
    expect(cleanYear('20x6')).toBeNull();
    expect(cleanYear(1800)).toBeNull();
    expect(cleanYear(2026.5)).toBeNull();
  });
});

describe('project status', () => {
  it('keeps known statuses and drops unknown ones', () => {
    expect(normalizeWorkStatus('live')).toBe('live');
    expect(normalizeWorkStatus('deleted')).toBeNull();
  });

  it('shows the status in the visitor language', () => {
    expect(getWorkStatusLabel('in_progress', 'ko')).toBe('진행 중');
    expect(getWorkStatusLabel('unknown')).toBe('');
  });
});

describe('admin stack text', () => {
  it('reads one group per line', () => {
    expect(parseStackText('Frontend: Next.js, Tailwind CSS\nBackend: Supabase')).toEqual([
      { group: 'Frontend', items: ['Next.js', 'Tailwind CSS'] },
      { group: 'Backend', items: ['Supabase'] },
    ]);
  });

  it('keeps a line without a group as an ungrouped row', () => {
    expect(parseStackText('Figma, Framer')).toEqual([{ group: '', items: ['Figma', 'Framer'] }]);
  });

  it('turns the stack back into the same text', () => {
    const text = 'Frontend: Next.js, Tailwind CSS\nBackend: Supabase';
    expect(stackToText(parseStackText(text))).toBe(text);
  });
});

describe('admin sections text', () => {
  it('splits blocks on blank lines: title first, then body', () => {
    const text = 'What I built\nThe whole frontend.\n\nResult\nLive at myspeak.team';
    expect(parseSectionsText(text)).toEqual([
      { title: 'What I built', body: 'The whole frontend.' },
      { title: 'Result', body: 'Live at myspeak.team' },
    ]);
    expect(sectionsToText(parseSectionsText(text))).toBe(text);
  });
});
