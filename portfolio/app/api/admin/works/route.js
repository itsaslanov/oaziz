import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import { fetchAdminWorks } from '@/app/utils/portfolioSupabase';
import { buildTranslationRows, buildWorkRecord } from '@/app/utils/workPayload';
import { readJsonObject } from '@/app/utils/requestBody';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    const works = await fetchAdminWorks(auth.supabase);
    return NextResponse.json({ works });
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
  const translations = buildTranslationRows(id, body.translations);

  if (!translations[0].project_name) {
    return jsonError('English project name is required.', 422);
  }

  const { error: workError } = await auth.supabase.from('works').insert({
    id,
    ...buildWorkRecord(body),
  });

  if (workError) {
    return jsonError(workError.message, 500);
  }

  const { error: translationError } = await auth.supabase
    .from('work_translations')
    .upsert(translations, { onConflict: 'work_id,locale' });

  if (translationError) {
    return jsonError(translationError.message, 500);
  }

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
