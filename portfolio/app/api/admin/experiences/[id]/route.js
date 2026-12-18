import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import {
  buildExperienceRecord,
  buildExperienceTranslationRows,
} from '@/app/utils/experiencePayload';
import { readJsonObject } from '@/app/utils/requestBody';

export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  const { body, error: bodyError } = await readJsonObject(request);

  if (bodyError) {
    return jsonError(bodyError, 400);
  }

  const { id } = await params;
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
    .update(record)
    .eq('id', id);

  if (experienceError) {
    return jsonError(experienceError.message, 500);
  }

  const { error: translationError } = await auth.supabase
    .from('experience_translations')
    .upsert(translations, { onConflict: 'experience_id,locale' });

  if (translationError) {
    return jsonError(translationError.message, 500);
  }

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(request, { params }) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  const { id } = await params;
  const { error } = await auth.supabase
    .from('experiences')
    .delete()
    .eq('id', id);

  if (error) {
    return jsonError(error.message, 500);
  }

  return NextResponse.json({ ok: true, id });
}
