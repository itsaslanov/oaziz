import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  fetchPublicPortfolioData,
  getEmptyPortfolioData,
  normalizeLocale,
} from '@/app/utils/portfolioSupabase';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const locale = normalizeLocale(searchParams.get('locale'));
  const fallback = getEmptyPortfolioData();
  const supabase = createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json({
      data: fallback,
      source: 'fallback',
      warning: 'Database is not configured.',
    });
  }

  try {
    const data = await fetchPublicPortfolioData(supabase, locale);

    return NextResponse.json({
      data,
      source: 'supabase',
    });
  } catch {
    return NextResponse.json({
      data: fallback,
      source: 'fallback',
      warning: 'Database request failed.',
    });
  }
}
