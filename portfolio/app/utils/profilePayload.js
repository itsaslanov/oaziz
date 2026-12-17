// Pure helpers for the admin "Profile & Links" page and its API routes.

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

export function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(cleanText(value));
}

export function isValidHttpUrl(value) {
  try {
    const url = new URL(cleanText(value));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// A resume can be a public path on this site ("/resume.pdf") or an http(s) URL
// (for example a Supabase Storage public URL).
export function isValidResumeUrl(value) {
  const resume = cleanText(value);

  if (!resume) return true;
  if (resume.startsWith('/') && !resume.startsWith('//') && !resume.includes('\\')) return true;

  return isValidHttpUrl(resume);
}

export function buildProfileTranslationRows(profileId, translations = {}, resumePdf = '') {
  const en = translations?.en || {};
  const ko = translations?.ko || {};
  const fallback = (field) => cleanText(ko[field]) || cleanText(en[field]);
  const resume = cleanText(resumePdf);

  return [
    {
      profile_id: profileId,
      locale: 'en',
      full_name: cleanText(en.fullName),
      headline: cleanText(en.headline),
      about: cleanText(en.about),
      resume_pdf: resume,
    },
    {
      profile_id: profileId,
      locale: 'ko',
      full_name: fallback('fullName'),
      headline: fallback('headline'),
      about: fallback('about'),
      resume_pdf: resume,
    },
  ];
}

/**
 * Turns the admin social-links list into rows for `socials` and
 * `social_translations`. Returns `{ error }` when the input is invalid.
 */
export function buildSocialRows(socials, makeId) {
  if (!Array.isArray(socials)) {
    return { error: 'Social links must be a list.' };
  }

  const rows = [];
  const translations = [];
  const ids = [];
  const seenIds = new Set();

  for (let index = 0; index < socials.length; index += 1) {
    const item = socials[index] || {};
    const en = item.translations?.en || {};
    const ko = item.translations?.ko || {};
    const nameEn = cleanText(en.name);
    const link = cleanText(item.link);

    if (!nameEn) {
      return { error: `Name is required for social link ${index + 1}.` };
    }

    if (!isValidHttpUrl(link)) {
      return { error: `Enter a valid http(s) URL for ${nameEn}.` };
    }

    let id = cleanText(item.id);
    if (!id || seenIds.has(id)) {
      id = makeId();
    }
    seenIds.add(id);
    ids.push(id);

    const rawOrder = Number(item.sortOrder);
    rows.push({
      id,
      link,
      sort_order: Number.isFinite(rawOrder) ? Math.trunc(rawOrder) : index * 10,
      is_published: item.isPublished !== false,
    });
    translations.push(
      { social_id: id, locale: 'en', name: nameEn },
      { social_id: id, locale: 'ko', name: cleanText(ko.name) || nameEn }
    );
  }

  return { rows, translations, ids };
}
