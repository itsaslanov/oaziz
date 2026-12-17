import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import {
  buildProfileTranslationRows,
  cleanText,
  isValidEmail,
  isValidResumeUrl,
} from '@/app/utils/profilePayload';
import {
  fetchAdminSiteProfile,
} from '@/app/utils/portfolioSupabase';

export const dynamic = 'force-dynamic';

function profileSaveError(error) {
  const message = error?.message || 'Unable to save profile.';

  if (/contact_email|resume_pdf/i.test(message) && /column|schema/i.test(message)) {
    return jsonError(
      'Profile columns are missing. Run supabase/profile-links.sql once in the Supabase SQL Editor, then try again.',
      500
    );
  }

  return jsonError(message, 500);
}

export async function GET(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    const profile = await fetchAdminSiteProfile(auth.supabase);
    return NextResponse.json({ profile });
  } catch (error) {
    return profileSaveError(error);
  }
}

export async function PUT(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonError('Invalid request body.', 400);
    }

    const contactEmail = cleanText(body.contactEmail);
    const resumeUrl = cleanText(body.resumeUrl);

    if (contactEmail && !isValidEmail(contactEmail)) {
      return jsonError('Enter a valid contact email.', 422);
    }

    if (!isValidResumeUrl(resumeUrl)) {
      return jsonError('Resume must be a /path or an http(s) URL.', 422);
    }

    const { data: existingProfile, error: profileLookupError } = await auth.supabase
      .from('site_profile')
      .select('id')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (profileLookupError) {
      return profileSaveError(profileLookupError);
    }

    const profileId = existingProfile?.id || cleanText(body.profileId) || 'main';
    const translations = buildProfileTranslationRows(
      profileId,
      body.translations,
      resumeUrl
    );
    const english = translations[0];

    if (!english.full_name || !english.headline || !english.about) {
      return jsonError('English full name, headline and about are required.', 422);
    }

    const profileWrite = existingProfile
      ? auth.supabase
          .from('site_profile')
          .update({ contact_email: contactEmail })
          .eq('id', profileId)
      : auth.supabase
          .from('site_profile')
          .insert({ id: profileId, contact_email: contactEmail, is_published: true });

    const { error: profileError } = await profileWrite;

    if (profileError) {
      return profileSaveError(profileError);
    }

    const { error: translationError } = await auth.supabase
      .from('site_profile_translations')
      .upsert(translations, { onConflict: 'profile_id,locale' });

    if (translationError) {
      return profileSaveError(translationError);
    }

    const profile = await fetchAdminSiteProfile(auth.supabase);
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    return profileSaveError(error);
  }
}
