import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import { fetchAdminExperiences } from '@/app/utils/portfolioSupabase';
import {
  buildExperienceRecord,
  buildExperienceTranslationRows,
} from '@/app/utils/experiencePayload';
import { readJsonObject } from '@/app/utils/requestBody';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    const experiences = await fetchAdminExperiences(auth.supabase);
    return NextResponse.json({ experiences });
  } catch (error) {
    return jsonError(error.message, 500);
  }
}

export async function POST(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  const { body, error: bodyError } = await readJsonObject(request);

  if (bodyError) {
    return jsonError(bodyError, 400);
  }

  const id = body.id || crypto.randomUUID();
  const translations = buildExperienceTranslationRows(id, body.translations);

  if (!translations[0].title) {
    return jsonError('English title is required.', 422);
  }

  const record = buildExperienceRecord(body);

  if (!record.company || !record.period_start) {
    return jsonError('Company and start date are required.', 422);
  }

  const { error: experienceError } = await auth.supabase
    .from('experiences')
    .insert({ id, ...record });

  if (experienceError) {
    return jsonError(experienceError.message, 500);
  }

  const { error: translationError } = await auth.supabase
    .from('experience_translations')
    .upsert(translations, { onConflict: 'experience_id,locale' });

  if (translationError) {
    return jsonError(translationError.message, 500);
  }

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
