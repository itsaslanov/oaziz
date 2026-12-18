// Known social profiles the admin panel edits as usernames only. The full
// profile URL is rebuilt from the username before it is saved.
const SOCIAL_PLATFORMS = {
  github: {
    label: 'GitHub',
    names: ['github', '깃허브'],
    hosts: ['github.com'],
    prefix: 'https://github.com/',
    example: 'itsaslanov',
  },
  linkedin: {
    label: 'LinkedIn',
    names: ['linkedin', '링크드인'],
    hosts: ['linkedin.com'],
    prefix: 'https://www.linkedin.com/in/',
    example: 'itsaslanov',
  },
  instagram: {
    label: 'Instagram',
    names: ['instagram', '인스타그램'],
    hosts: ['instagram.com'],
    prefix: 'https://www.instagram.com/',
    example: 'kr.oaziz',
  },
};

export function getSocialPlatformConfig(platform) {
  return SOCIAL_PLATFORMS[platform] || null;
}

function platformFromName(name) {
  const normalized = String(name || '').trim().toLowerCase();
  if (!normalized) return null;

  return (
    Object.keys(SOCIAL_PLATFORMS).find((platform) =>
      SOCIAL_PLATFORMS[platform].names.some((keyword) => normalized.includes(keyword))
    ) || null
  );
}

function platformFromLink(link) {
  try {
    const host = new URL(String(link || '').trim()).hostname.toLowerCase();
    return (
      Object.keys(SOCIAL_PLATFORMS).find((platform) =>
        SOCIAL_PLATFORMS[platform].hosts.some(
          (domain) => host === domain || host.endsWith(`.${domain}`)
        )
      ) || null
    );
  } catch {
    return null;
  }
}

/** GitHub / LinkedIn / Instagram from the link name, falling back to the URL. */
export function detectSocialPlatform({ nameEn = '', nameKo = '', link = '' } = {}) {
  return platformFromName(nameEn) || platformFromName(nameKo) || platformFromLink(link);
}

/**
 * Reduces an admin input to just the username. Accepts a bare username, an
 * "@handle", a handle with a trailing slash, or a full profile URL.
 */
export function normalizeSocialUsername(value, platform) {
  const config = SOCIAL_PLATFORMS[platform];
  if (!config) return '';

  let raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';

  raw = raw.split(/[?#]/)[0];

  const isUrl =
    /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ||
    /^(www\.)?(github\.com|linkedin\.com|instagram\.com)\//i.test(raw);

  let handle = raw;

  if (isUrl) {
    try {
      const url = new URL(
        /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`
      );
      const parts = url.pathname.split('/').filter(Boolean);

      if (platform === 'linkedin' && (parts[0] === 'in' || parts[0] === 'company')) {
        handle = parts[1] || '';
      } else {
        handle = parts[0] || '';
      }
    } catch {
      return '';
    }
  } else {
    handle = handle.replace(/^\/+|\/+$/g, '');
    if (platform === 'linkedin') {
      handle = handle.replace(/^in\//i, '');
    }
    handle = handle.split('/')[0] || '';
  }

  return handle.replace(/\s+/g, '').replace(/^@+/, '');
}

/** Full profile URL for a known platform, or "" when there is no username. */
export function buildSocialUrl(platform, username) {
  const config = SOCIAL_PLATFORMS[platform];
  if (!config) return '';

  const handle = normalizeSocialUsername(username, platform);
  return handle ? `${config.prefix}${handle}` : '';
}
