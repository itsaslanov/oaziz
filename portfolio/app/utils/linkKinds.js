// Works out what a project link points to (GitHub, Figma, Behance...) so the
// project details can show the right icon and label. Pure helpers, tested.

const HOSTS = [
  { kind: 'github', match: /(^|\.)github\.com$/ },
  { kind: 'gitlab', match: /(^|\.)gitlab\.com$/ },
  { kind: 'figma', match: /(^|\.)figma\.com$/ },
  { kind: 'behance', match: /(^|\.)behance\.net$/ },
  { kind: 'dribbble', match: /(^|\.)dribbble\.com$/ },
];

export function getLinkKind(url) {
  try {
    const host = new URL(String(url || '').trim()).hostname.toLowerCase();
    return HOSTS.find((entry) => entry.match.test(host))?.kind || 'other';
  } catch {
    return 'other';
  }
}

/**
 * Short domain of a live site ("myspeak.team"), or "" for links to Behance,
 * Figma, GitHub and the like, which aren't the product's own address.
 */
export function getSiteDomain(url) {
  if (getLinkKind(url) !== 'other') return '';
  try {
    return new URL(String(url || '').trim()).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

const SOURCE_LABELS = {
  github: { en: 'Source code', ko: '소스 코드' },
  gitlab: { en: 'Source code', ko: '소스 코드' },
  figma: { en: 'Figma file', ko: 'Figma 파일' },
  behance: { en: 'Behance', ko: 'Behance' },
  dribbble: { en: 'Dribbble', ko: 'Dribbble' },
  other: { en: 'Source', ko: '소스' },
};

const PRIVATE_LABELS = {
  code: { en: 'Private repo', ko: '비공개 저장소' },
  design: { en: 'Private file', ko: '비공개 파일' },
};

/** Second button in the project details ("Source code", "Figma file"...). */
export function getSourceLink(url, locale = 'en') {
  const kind = getLinkKind(url);
  const labels = SOURCE_LABELS[kind];
  return { kind, label: labels[locale] || labels.en };
}

/** Text for a private source: "Private repo" for code, "Private file" otherwise. */
export function getPrivateSourceLabel(url, isDesign, locale = 'en') {
  const kind = getLinkKind(url);
  const isCode = kind === 'github' || kind === 'gitlab' || (kind === 'other' && !isDesign);
  const labels = PRIVATE_LABELS[isCode ? 'code' : 'design'];
  return labels[locale] || labels.en;
}

const PRIMARY_LABELS = {
  behance: { en: 'View on Behance', ko: 'Behance에서 보기' },
  dribbble: { en: 'View on Dribbble', ko: 'Dribbble에서 보기' },
  figma: { en: 'Open in Figma', ko: 'Figma에서 보기' },
  design: { en: 'View project', ko: '프로젝트 보기' },
  site: { en: 'Visit live site', ko: '사이트 방문' },
};

/** Main button label, from where the preview link goes. */
export function getPrimaryLabel(url, isDesign, locale = 'en') {
  const kind = getLinkKind(url);
  const key = PRIMARY_LABELS[kind] ? kind : isDesign ? 'design' : 'site';
  return PRIMARY_LABELS[key][locale] || PRIMARY_LABELS[key].en;
}
