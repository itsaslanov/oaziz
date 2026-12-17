import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import { buildSocialRows } from '@/app/utils/profilePayload';
import { fetchAdminSocials } from '@/app/utils/portfolioSupabase';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    const socials = await fetchAdminSocials(auth.supabase);
    return NextResponse.json({ socials });
  } catch (error) {
    return jsonError(error.message, 500);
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

    const built = buildSocialRows(body.socials, () => crypto.randomUUID());

    if (built.error) {
      return jsonError(built.error, 422);
    }

    const { data: existingRows, error: listError } = await auth.supabase
      .from('socials')
      .select('id');

    if (listError) {
      return jsonError(listError.message, 500);
    }

    if (built.rows.length > 0) {
      const { error: socialError } = await auth.supabase
        .from('socials')
        .upsert(built.rows, { onConflict: 'id' });

      if (socialError) {
        return jsonError(socialError.message, 500);
      }

      const { error: translationError } = await auth.supabase
        .from('social_translations')
        .upsert(built.translations, { onConflict: 'social_id,locale' });

      if (translationError) {
        return jsonError(translationError.message, 500);
      }
    }

    const keptIds = new Set(built.ids);
    const removedIds = (existingRows || [])
      .map((row) => row.id)
      .filter((id) => !keptIds.has(id));

    if (removedIds.length > 0) {
      const { error: deleteError } = await auth.supabase
        .from('socials')
        .delete()
        .in('id', removedIds);

      if (deleteError) {
        return jsonError(deleteError.message, 500);
      }
    }

    const socials = await fetchAdminSocials(auth.supabase);
    return NextResponse.json({ ok: true, socials });
  } catch (error) {
    return jsonError(error.message, 500);
  }
}
