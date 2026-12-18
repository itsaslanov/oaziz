import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BUCKET_NAME = 'portfolio-images';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

function getSafeExtension(file) {
  const mimeExtension = MIME_EXTENSIONS[file.type];

  if (mimeExtension) {
    return mimeExtension;
  }

  const filenameExtension = file.name?.split('.').pop()?.toLowerCase();
  return filenameExtension?.replace(/[^a-z0-9]/g, '') || 'jpg';
}

function getStorageErrorMessage(error) {
  const message = error?.message || 'Image upload failed.';

  if (message.toLowerCase().includes('row-level security')) {
    return 'Image upload is blocked by Storage rules. Run supabase/storage-images.sql once in the database SQL Editor.';
  }

  if (message.toLowerCase().includes('bucket not found')) {
    return 'Image storage bucket was not found. Run supabase/storage-images.sql once in the database SQL Editor.';
  }

  return message;
}

export async function POST(request) {
  const auth = await requireAdmin(request);

  if (auth.error) {
    return auth.error;
  }

  let formData;

  try {
    formData = await request.formData();
  } catch {
    return jsonError('Invalid upload request.', 400);
  }

  const file = formData.get('file');

  if (!file || typeof file.arrayBuffer !== 'function') {
    return jsonError('Please choose an image to upload.', 422);
  }

  if (!file.type?.startsWith('image/')) {
    return jsonError('Only image files can be uploaded.', 422);
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return jsonError('Image must be 5 MB or smaller.', 422);
  }

  const extension = getSafeExtension(file);
  const storagePath = `works/${Date.now()}-${randomUUID()}.${extension}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error } = await auth.supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return jsonError(getStorageErrorMessage(error), 500);
  }

  const { data } = auth.supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(storagePath);

  return NextResponse.json({
    path: storagePath,
    url: data.publicUrl,
  });
}
