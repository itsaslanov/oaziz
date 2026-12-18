import { normalizeWorkCategory } from './workCategories';
import {
  cleanSections,
  cleanStack,
  cleanYear,
  normalizeWorkStatus,
} from './workDetailsFields';

// Turns an admin request body into `works` / `work_translations` rows.
// Shared by POST /api/admin/works and PATCH /api/admin/works/[id].

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanInteger(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function buildWorkRecord(body = {}) {
  return {
    work_category: normalizeWorkCategory(body.workCategory),
    used_tech: cleanText(body.usedTech),
    project_image: cleanText(body.projectImage),
    project_preview: cleanText(body.projectPreview),
    github_url: cleanText(body.githubUrl),
    repo_private: Boolean(body.repoPrivate),
    year: cleanYear(body.year),
    status: normalizeWorkStatus(body.status),
    stack: cleanStack(body.stack),
    sort_order: cleanInteger(body.sortOrder),
    is_published: Boolean(body.isPublished),
  };
}

// Korean falls back to English for any field left empty.
export function buildTranslationRows(workId, translations = {}) {
  const source = translations || {};
  const fallback = source.en || {};

  return ['en', 'ko'].map((locale) => {
    const item = source[locale] || fallback;
    const sections = cleanSections(item.sections);

    return {
      work_id: workId,
      locale,
      project_name: cleanText(item.projectName || fallback.projectName),
      description: cleanText(item.description || fallback.description),
      role: cleanText(item.role || fallback.role),
      sections: sections.length > 0 ? sections : cleanSections(fallback.sections),
    };
  });
}
