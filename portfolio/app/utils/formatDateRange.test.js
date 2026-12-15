import { describe, expect, it } from 'vitest';
import { formatDateRange } from './formatDateRange';

// Mid-month dates, so no time zone can move them into another month.
describe('formatDateRange', () => {
  it('formats an English range', () => {
    expect(formatDateRange('2021-08-15', '2022-09-15')).toBe('Aug 2021 - Sep 2022');
  });

  it('shows Present for a current job', () => {
    expect(formatDateRange('2026-03-15', null)).toBe('Mar 2026 - Present');
  });

  it('uses Korean months, 현재 and ~ for the Korean site', () => {
    expect(formatDateRange('2026-03-15', null, 'ko')).toBe('2026년 3월 ~ 현재');
  });
});
