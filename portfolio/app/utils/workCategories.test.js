import { describe, expect, it } from 'vitest';
import {
  getWorkCategoryDotColor,
  getWorkCategoryLabel,
  normalizeWorkCategory,
} from './workCategories';

describe('normalizeWorkCategory', () => {
  it('keeps known categories', () => {
    expect(normalizeWorkCategory('design')).toBe('design');
    expect(normalizeWorkCategory('development')).toBe('development');
  });

  it('maps old frontend/backend values to development', () => {
    expect(normalizeWorkCategory('frontend')).toBe('development');
    expect(normalizeWorkCategory('backend')).toBe('development');
  });

  it('falls back to development for anything unknown', () => {
    expect(normalizeWorkCategory('marketing')).toBe('development');
    expect(normalizeWorkCategory(undefined)).toBe('development');
  });
});

describe('category label and colour', () => {
  it('shows the label in the visitor language', () => {
    expect(getWorkCategoryLabel('design', 'en')).toBe('Design');
    expect(getWorkCategoryLabel('design', 'ko')).toBe('디자인');
  });

  it('uses English when the language is missing', () => {
    expect(getWorkCategoryLabel('development', 'fr')).toBe('Development');
  });

  it('gives each category its dot colour', () => {
    expect(getWorkCategoryDotColor('design')).toBe('#f87171');
    expect(getWorkCategoryDotColor('something-else')).toBe('#7c86ff');
  });
});
