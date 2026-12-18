import { normalizeWorkCategory } from './workCategories';
import {
  cleanSections,
  cleanStack,
  normalizeWorkStatus,
} from './workDetailsFields';
import { assignWorkSlugs } from './workSlug';

const SUPPORTED_LOCALES = ['en', 'ko'];

export function getEmptyPortfolioData() {
  return {
    user: {
      _id: '',
      fullName: '',
      headline: '',
      about: '',
      email: '',
      resume_pdf: '/azizbek-aslanov-resume.pdf',
    },
    experience: [],
    work: [],
    social: [],
  };
}

export function normalizeLocale(locale) {
  return SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
}

function preferredTranslation(translations, ownerKey, ownerId, locale) {
  const localeRow = translations.find(
    (item) => item[ownerKey] === ownerId && item.locale === locale
  );
  const englishRow = translations.find(
    (item) => item[ownerKey] === ownerId && item.locale === 'en'
  );

  return localeRow || englishRow || null;
}

function requestedLocales(locale) {
  return locale === 'en' ? ['en'] : [locale, 'en'];
}

export async function fetchPublicPortfolioData(supabase, locale) {
  const safeLocale = normalizeLocale(locale);
  const locales = requestedLocales(safeLocale);

  const [
    siteProfileResult,
    siteTranslationsResult,
    worksResult,
    workTranslationsResult,
    experiencesResult,
    experienceTranslationsResult,
    socialsResult,
    socialTranslationsResult,
  ] = await Promise.all([
    supabase
      .from('site_profile')
      .select('*')
      .eq('is_published', true)
      .order('updated_at', { ascending: false })
      .limit(1),
    supabase
      .from('site_profile_translations')
      .select('*')
      .in('locale', locales),
    supabase
      .from('works')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('work_translations')
      .select('*')
      .in('locale', locales),
    supabase
      .from('experiences')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('experience_translations')
      .select('*')
      .in('locale', locales),
    supabase
      .from('socials')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('social_translations')
      .select('*')
      .in('locale', locales),
  ]);

  const results = [
    siteProfileResult,
    siteTranslationsResult,
    worksResult,
    workTranslationsResult,
    experiencesResult,
    experienceTranslationsResult,
    socialsResult,
    socialTranslationsResult,
  ];
  const failed = results.find((result) => result.error);

  if (failed) {
    throw failed.error;
  }

  const siteProfile = siteProfileResult.data?.[0];
  const siteTranslation = siteProfile
    ? preferredTranslation(
        siteTranslationsResult.data || [],
        'profile_id',
        siteProfile.id,
        safeLocale
      )
    : null;

  const workRows = worksResult.data || [];
  const workTranslations = workTranslationsResult.data || [];
  // Slugs come from the English title, so a project has the same URL in
  // both languages. English rows are always fetched (see requestedLocales).
  const workSlugs = assignWorkSlugs(
    workRows.map((item) => ({
      storedSlug: item.slug,
      englishName: workTranslations.find(
        (text) => text.work_id === item.id && text.locale === 'en'
      )?.project_name,
      fallbackId: item.id,
    }))
  );

  const work = workRows.map((item, index) => {
    const text = preferredTranslation(
      workTranslations,
      'work_id',
      item.id,
      safeLocale
    );

    return {
      _id: item.id,
      slug: workSlugs[index],
      workCategory: normalizeWorkCategory(item.work_category),
      usedTech: item.used_tech || '',
      projectImage: item.project_image || '',
      projectPreview: item.project_preview || '',
      githubUrl: item.github_url || '',
      repoPrivate: Boolean(item.repo_private),
      year: item.year ?? null,
      status: normalizeWorkStatus(item.status),
      stack: cleanStack(item.stack),
      projectName: text?.project_name || '',
      description: text?.description || '',
      role: text?.role || '',
      sections: cleanSections(text?.sections),
    };
  });

  const experienceRows = experiencesResult.data || [];
  const experienceTranslations = experienceTranslationsResult.data || [];
  const experience = experienceRows.map((item) => {
    const text = preferredTranslation(
      experienceTranslations,
      'experience_id',
      item.id,
      safeLocale
    );

    return {
      _id: item.id,
      company: item.company || '',
      periodStart: item.period_start || '',
      periodEnd: item.period_end || '',
      title: text?.title || '',
      description: text?.description || '',
    };
  });

  const socialRows = socialsResult.data || [];
  const socialTranslations = socialTranslationsResult.data || [];
  const social = socialRows.map((item) => {
    const text = preferredTranslation(
      socialTranslations,
      'social_id',
      item.id,
      safeLocale
    );

    return {
      _id: item.id,
      link: item.link || '',
      name: text?.name || '',
      sortOrder: item.sort_order ?? 0,
    };
  });

  return {
    user:
      siteProfile && siteTranslation
        ? {
            _id: siteProfile.id,
            fullName: siteTranslation.full_name || '',
            headline: siteTranslation.headline || '',
            about: siteTranslation.about || '',
            email: siteProfile.contact_email || '',
            // Older databases may not have resume_pdf yet: keep the built-in
            // resume until the profile-links migration has been applied.
            resume_pdf:
              siteTranslation.resume_pdf === undefined
                ? '/azizbek-aslanov-resume.pdf'
                : siteTranslation.resume_pdf || '',
          }
        : getEmptyPortfolioData().user,
    experience,
    work,
    social,
  };
}

export async function fetchAdminWorks(supabase) {
  const [worksResult, translationsResult] = await Promise.all([
    supabase
      .from('works')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase.from('work_translations').select('*'),
  ]);

  if (worksResult.error) {
    throw worksResult.error;
  }

  if (translationsResult.error) {
    throw translationsResult.error;
  }

  return (worksResult.data || []).map((item) => ({
    id: item.id,
    workCategory: normalizeWorkCategory(item.work_category),
    usedTech: item.used_tech,
    projectImage: item.project_image,
    projectPreview: item.project_preview,
    githubUrl: item.github_url || '',
    repoPrivate: Boolean(item.repo_private),
    year: item.year ?? null,
    status: normalizeWorkStatus(item.status),
    stack: cleanStack(item.stack),
    sortOrder: item.sort_order,
    isPublished: item.is_published,
    translations: Object.fromEntries(
      (translationsResult.data || [])
        .filter((text) => text.work_id === item.id)
        .map((text) => [
          text.locale,
          {
            projectName: text.project_name,
            description: text.description,
            role: text.role || '',
            sections: cleanSections(text.sections),
          },
        ])
    ),
  }));
}

export async function fetchAdminExperiences(supabase) {
  const [experiencesResult, translationsResult] = await Promise.all([
    supabase
      .from('experiences')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase.from('experience_translations').select('*'),
  ]);

  if (experiencesResult.error) {
    throw experiencesResult.error;
  }

  if (translationsResult.error) {
    throw translationsResult.error;
  }

  return (experiencesResult.data || []).map((item) => ({
    id: item.id,
    company: item.company,
    periodStart: item.period_start,
    periodEnd: item.period_end,
    sortOrder: item.sort_order,
    isPublished: item.is_published,
    translations: Object.fromEntries(
      (translationsResult.data || [])
        .filter((text) => text.experience_id === item.id)
        .map((text) => [
          text.locale,
          {
            title: text.title,
            description: text.description,
          },
        ])
    ),
  }));
}

export async function fetchAdminSiteProfile(supabase) {
  const [profileResult, translationsResult] = await Promise.all([
    supabase
      .from('site_profile')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1),
    supabase.from('site_profile_translations').select('*'),
  ]);

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (translationsResult.error) {
    throw translationsResult.error;
  }

  const profile = profileResult.data?.[0] || null;
  const translations = Object.fromEntries(
    ['en', 'ko'].map((locale) => {
      const text = profile
        ? (translationsResult.data || []).find(
            (item) => item.profile_id === profile.id && item.locale === locale
          )
        : null;

      return [
        locale,
        {
          fullName: text?.full_name || '',
          headline: text?.headline || '',
          about: text?.about || '',
          resumePdf: text?.resume_pdf || '',
        },
      ];
    })
  );

  return {
    id: profile?.id || 'main',
    isPublished: profile ? Boolean(profile.is_published) : true,
    contactEmail: profile?.contact_email || '',
    translations,
  };
}

export async function fetchAdminSocials(supabase) {
  const [socialsResult, translationsResult] = await Promise.all([
    supabase.from('socials').select('*').order('sort_order', { ascending: true }),
    supabase.from('social_translations').select('*'),
  ]);

  if (socialsResult.error) {
    throw socialsResult.error;
  }

  if (translationsResult.error) {
    throw translationsResult.error;
  }

  return (socialsResult.data || []).map((item) => ({
    id: item.id,
    link: item.link || '',
    sortOrder: item.sort_order ?? 0,
    isPublished: Boolean(item.is_published),
    translations: Object.fromEntries(
      ['en', 'ko'].map((locale) => {
        const text = (translationsResult.data || []).find(
          (entry) => entry.social_id === item.id && entry.locale === locale
        );
        return [locale, { name: text?.name || '' }];
      })
    ),
  }));
}
