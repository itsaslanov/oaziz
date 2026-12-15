import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';
import { buildScreenshotRequest, pageInfoFromMeta } from '@/app/utils/screenshotRequest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const SERVICE_TIMEOUT_MS = 25000;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function serviceErrorMessage(status, payload) {
  if (status === 429) {
    return 'The free screenshot limit for today is used up. Add MICROLINK_API_KEY to the environment, or upload screenshots yourself.';
  }

  return payload?.message || payload?.data?.message || 'The screenshot service could not open that page.';
}

// POST { url, device: "desktop" | "mobile" } → the screenshot image itself
// (desktop also sends the page name/description in X-Page-* headers).
// The image is returned from our own origin so the browser can draw it on a
// canvas and export it without CORS problems.
export async function POST(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  const body = await request.json().catch(() => ({}));
  let serviceRequest;

  try {
    serviceRequest = buildScreenshotRequest(
      body?.url,
      body?.device,
      process.env.MICROLINK_API_KEY,
      { withMeta: body?.device === 'desktop' },
    );
  } catch (validationError) {
    return jsonError(validationError.message, 422);
  }

  try {
    const serviceResponse = await fetch(serviceRequest.endpoint, {
      headers: serviceRequest.headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(SERVICE_TIMEOUT_MS),
    });
    const payload = await serviceResponse.json().catch(() => null);
    const imageUrl = payload?.data?.screenshot?.url;

    if (!serviceResponse.ok || payload?.status !== 'success' || !imageUrl) {
      return jsonError(serviceErrorMessage(serviceResponse.status, payload), 502);
    }

    if (!/^https:\/\//i.test(imageUrl)) {
      return jsonError('The screenshot service returned an unexpected address.', 502);
    }

    const imageResponse = await fetch(imageUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(SERVICE_TIMEOUT_MS),
    });
    const contentType = imageResponse.headers.get('content-type') || '';

    if (!imageResponse.ok || !contentType.startsWith('image/')) {
      return jsonError('Could not download the screenshot.', 502);
    }

    const bytes = await imageResponse.arrayBuffer();

    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return jsonError('The screenshot is too large.', 502);
    }

    // Page title/description ride along in headers (URI-encoded: headers are ASCII only).
    const info = pageInfoFromMeta(payload.data);

    return new NextResponse(bytes, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
        'X-Page-Name': encodeURIComponent(info.name),
        'X-Page-Description': encodeURIComponent(info.description),
      },
    });
  } catch (serviceError) {
    const timedOut = serviceError?.name === 'TimeoutError' || serviceError?.name === 'AbortError';

    return jsonError(
      timedOut
        ? 'The page took too long to load. Try again, or upload screenshots yourself.'
        : 'Could not reach the screenshot service.',
      504,
    );
  }
}
