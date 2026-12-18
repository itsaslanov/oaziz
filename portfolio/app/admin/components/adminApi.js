'use client';

import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export function getSupabaseForAdmin() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    throw new Error('Database environment variables are not configured.');
  }

  return supabase;
}

// Sends an authenticated request to an admin API route.
async function authorizedFetch(path, options = {}) {
  const supabase = getSupabaseForAdmin();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session) {
    throw new Error('Please login again.');
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${session.access_token}`);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(path, {
    ...options,
    headers,
    cache: 'no-store',
  });
}

async function responseError(response) {
  const payload = await response.json().catch(() => ({}));
  return new Error(payload.error || 'Admin request failed.');
}

export async function adminFetch(path, options = {}) {
  const response = await authorizedFetch(path, options);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || 'Admin request failed.');
  }

  return payload;
}

// Like adminFetch, but for endpoints that return a file (e.g. a screenshot).
// Resolves to { blob, headers }.
export async function adminFetchBlob(path, options = {}) {
  const response = await authorizedFetch(path, options);

  if (!response.ok) {
    throw await responseError(response);
  }

  return { blob: await response.blob(), headers: response.headers };
}
