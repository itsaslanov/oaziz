// Builds the request for the screenshot service (Microlink) used by the
// admin "Generate cover" studio. Pure helpers, no network, so they can be
// unit tested.

export const SCREENSHOT_DEVICES = {
  // 1440×900 at 2× → 2880×1800, the same shape as the 16:10 browser frame.
  desktop: { width: 1440, height: 900, deviceScaleFactor: 2, isMobile: false },
  // iPhone-sized viewport at 3× → 1170×2532.
  mobile: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true },
};

const FREE_ENDPOINT = 'https://api.microlink.io/';
const PRO_ENDPOINT = 'https://pro.microlink.io/';

// Give loaders and entrance animations time to finish before the capture.
const WAIT_MS = 2500;

const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

/**
 * Checks that a URL is a public http(s) page we may ask the service to open.
 * Returns the normalised URL string, or throws an Error with a message that
 * can be shown to the admin.
 */
export function normalizeScreenshotUrl(input) {
  const raw = String(input ?? '').trim();

  if (!raw) {
    throw new Error('Add a Preview URL first.');
  }

  let url;

  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new Error('That Preview URL is not a valid web address.');
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Only http and https pages can be captured.');
  }

  if (url.username || url.password) {
    throw new Error('Remove the login details from the URL.');
  }

  const host = url.hostname.toLowerCase();

  if (
    PRIVATE_HOST.test(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    !host.includes('.')
  ) {
    throw new Error('Only public websites can be captured (not localhost or private addresses).');
  }

  return url.toString();
}

/**
 * Returns { endpoint, headers } for one capture. `apiKey` is optional:
 * without it the free endpoint is used (small daily limit).
 */
export function buildScreenshotRequest(input, device = 'desktop', apiKey = '', { withMeta = false } = {}) {
  const target = normalizeScreenshotUrl(input);
  const viewport = SCREENSHOT_DEVICES[device];

  if (!viewport) {
    throw new Error('Unknown device. Use "desktop" or "mobile".');
  }

  const params = new URLSearchParams({
    url: target,
    screenshot: 'true',
    // Title and description come back in the same request (no extra cost).
    meta: withMeta ? 'true' : 'false',
    waitForTimeout: String(WAIT_MS),
    'viewport.width': String(viewport.width),
    'viewport.height': String(viewport.height),
    'viewport.deviceScaleFactor': String(viewport.deviceScaleFactor),
    'viewport.isMobile': String(viewport.isMobile),
    'viewport.hasTouch': String(viewport.isMobile),
    // Hide scrollbars so they never show up on the device screens.
    'styles.0': 'html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}html{scrollbar-width:none}',
  });

  const key = String(apiKey || '').trim();

  return {
    endpoint: `${key ? PRO_ENDPOINT : FREE_ENDPOINT}?${params.toString()}`,
    headers: key ? { 'x-api-key': key } : {},
  };
}

const TITLE_SEPARATORS = /\s+[|\u2014\u2013\-\u00b7:]\s+/;

function trimToWords(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).replace(/[\s,.;:\u2014\u2013-]+$/, '')}\u2026`;
}

/**
 * Turns page metadata into a cover title + one-line description.
 * "MySpeak — Voice rooms for gamers" → { name: "MySpeak", description: "Voice rooms for gamers" }
 */
export function pageInfoFromMeta({ title = '', description = '', publisher = '' } = {}) {
  const cleanTitle = String(title || '').replace(/\s+/g, ' ').trim();
  const parts = cleanTitle.split(TITLE_SEPARATORS).map((part) => part.trim()).filter(Boolean);
  const cleanPublisher = String(publisher || '').trim();

  let name = parts[0] || cleanPublisher;
  if (cleanPublisher && cleanPublisher.length < name.length && cleanTitle.toLowerCase().includes(cleanPublisher.toLowerCase())) {
    name = cleanPublisher;
  }

  const tagline = parts.filter((part) => part !== name).join(' \u2014 ');

  // Many sites start the description with their own name ("MySpeak — Real-time voice rooms").
  // Drop that prefix so the name isn't shown twice.
  const stripName = (text) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!name) return clean;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return clean.replace(new RegExp(`^${escaped}(\\s*[|\u2014\u2013\\-\u00b7:,]\\s*|\\s+(is|helps)\\s+)`, 'i'), '').trim();
  };
  const cleanDescription = stripName(description);
  const finalDescription =
    cleanDescription && cleanDescription.toLowerCase() !== name.toLowerCase() ? cleanDescription : tagline;

  return {
    name: trimToWords(name, 40),
    description: trimToWords(finalDescription.charAt(0).toUpperCase() + finalDescription.slice(1), 120),
  };
}
