import { describe, expect, it } from 'vitest';
import {
  nextSortOrder,
  reorderByKey,
  reorderByOffset,
  withSortOrder,
} from './sortableOrder';

const items = [
  { id: 'a', sortOrder: 10 },
  { id: 'b', sortOrder: 20 },
  { id: 'c', sortOrder: 30 },
];

describe('sortableOrder', () => {
  it('moves an item to the target key position', () => {
    expect(reorderByKey(items, 'c', 'a').map((item) => item.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(reorderByKey(items, 'a', 'c').map((item) => item.id)).toEqual([
      'b',
      'c',
      'a',
    ]);
    expect(reorderByKey(items, 'a', 'a')).toBe(items);
    expect(reorderByKey(items, 'missing', 'a')).toBe(items);
  });

  it('moves an item by an offset', () => {
    expect(reorderByOffset(items, 'b', -1).map((item) => item.id)).toEqual([
      'b',
      'a',
      'c',
    ]);
    expect(reorderByOffset(items, 'b', 1).map((item) => item.id)).toEqual([
      'a',
      'c',
      'b',
    ]);
    expect(reorderByOffset(items, 'a', -1)).toBe(items);
    expect(reorderByOffset(items, 'c', 1)).toBe(items);
  });

  it('renumbers sortOrder and computes the next value', () => {
    const ordered = withSortOrder(reorderByKey(items, 'c', 'a'));
    expect(ordered.map((item) => [item.id, item.sortOrder])).toEqual([
      ['c', 10],
      ['a', 20],
      ['b', 30],
    ]);
    expect(nextSortOrder(ordered)).toBe(40);
    expect(nextSortOrder([])).toBe(10);
  });
});
