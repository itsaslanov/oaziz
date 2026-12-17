import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';

export const dynamic = 'force-dynamic';

async function countRows(supabase, table) {
  const { count, error } = await supabase
    .from(table)
    .select('id', { count: 'exact', head: true });

  if (error) {
    throw error;
  }

  return count || 0;
}

export async function GET(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  try {
    const [works, experiences, socials] = await Promise.all([
      countRows(auth.supabase, 'works'),
      countRows(auth.supabase, 'experiences'),
      countRows(auth.supabase, 'socials'),
    ]);

    return NextResponse.json({
      summary: {
        works: { total: works },
        experiences: { total: experiences },
        socials: { total: socials },
      },
    });
  } catch (error) {
    return jsonError(error.message, 500);
  }
}
