// Module-private: only `normalizeWorkCategory` reads this.
const WORK_CATEGORY_DEFAULT = 'development';

export const WORK_CATEGORY_OPTIONS = [
  {
    value: 'design',
    labels: {
      en: 'Design',
      ko: '\ub514\uc790\uc778',
    },
    descriptions: {
      en: 'UI, visual systems, and Figma work',
      ko: 'UI, \ube44\uc8fc\uc5bc \uc2dc\uc2a4\ud15c, Figma \uc791\uc5c5',
    },
  },
  {
    value: 'development',
    labels: {
      en: 'Development',
      ko: '\uac1c\ubc1c',
    },
    descriptions: {
      en: 'Apps, APIs, and production-ready builds',
      ko: '\uc571, API, \ud504\ub85c\ub355\uc158 \uad6c\ud604',
    },
  },
];

export function normalizeWorkCategory(value) {
  if (value === 'frontend' || value === 'backend') {
    return 'development';
  }

  return WORK_CATEGORY_OPTIONS.some((option) => option.value === value)
    ? value
    : WORK_CATEGORY_DEFAULT;
}

// Module-private: only `getWorkCategoryLabel` reads this.
function getWorkCategoryOption(value) {
  const category = normalizeWorkCategory(value);

  return (
    WORK_CATEGORY_OPTIONS.find((option) => option.value === category) ||
    WORK_CATEGORY_OPTIONS[0]
  );
}

export function getWorkCategoryLabel(value, locale = 'en') {
  const option = getWorkCategoryOption(value);

  return option.labels[locale] || option.labels.en;
}
