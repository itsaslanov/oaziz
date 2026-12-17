import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdmin, jsonError } from '@/app/utils/adminAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BUCKET_NAME = 'portfolio-images';
const MAX_RESUME_SIZE = 10 * 1024 * 1024;

function isPdfFile(file) {
  if (file.type === 'application/pdf') return true;

  return (
    /\.pdf$/i.test(file.name || '') &&
    (!file.type || file.type === 'application/octet-stream')
  );
}

function getStorageErrorMessage(error) {
  const message = error?.message || 'Resume upload failed.';
  const lower = message.toLowerCase();

  if (
    lower.includes('mime type') ||
    lower.includes('row-level security') ||
    lower.includes('bucket not found')
  ) {
    return 'Resume upload is blocked by Storage settings. Run supabase/profile-links.sql once in the database SQL Editor, then try again.';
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
    return jsonError('Please choose a PDF resume to upload.', 422);
  }

  if (!isPdfFile(file)) {
    return jsonError('Only PDF resumes can be uploaded.', 422);
  }

  if (file.size > MAX_RESUME_SIZE) {
    return jsonError('Resume PDF must be 10 MB or smaller.', 422);
  }

  const storagePath = `resumes/${Date.now()}-${randomUUID()}.pdf`;
  const bytes = Buffer.from(await file.arrayBuffer());

  // Make sure the file is actually a PDF, not just renamed.
  if (bytes.subarray(0, 5).toString('latin1') !== '%PDF-') {
    return jsonError('The uploaded file is not a valid PDF.', 422);
  }

  const { error } = await auth.supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, bytes, {
      contentType: 'application/pdf',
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
