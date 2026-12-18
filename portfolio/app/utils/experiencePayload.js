// Turns an admin request body into `experiences` / `experience_translations`
// rows. Shared by POST /api/admin/experiences and PATCH /api/admin/experiences/[id].

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanDate(value) {
  return cleanText(value) || null;
}

function cleanInteger(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function buildExperienceRecord(body = {}) {
  return {
    company: cleanText(body.company),
    period_start: cleanDate(body.periodStart),
    period_end: cleanDate(body.periodEnd),
    sort_order: cleanInteger(body.sortOrder),
    is_published: Boolean(body.isPublished),
  };
}

// Korean falls back to English for any field left empty.
export function buildExperienceTranslationRows(experienceId, translations = {}) {
  const source = translations || {};

  return ['en', 'ko'].map((locale) => {
    const fallback = source.en || {};
    const item = source[locale] || fallback;

    return {
      experience_id: experienceId,
      locale,
      title: cleanText(item.title || fallback.title),
      description: cleanText(item.description || fallback.description),
    };
  });
}
