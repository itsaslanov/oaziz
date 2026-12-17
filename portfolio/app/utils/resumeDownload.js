// Browsers ignore the HTML `download` attribute on cross-origin URLs, so a
// Supabase Storage resume would open in a tab instead of downloading.
// Supabase's `?download=name` parameter sends `Content-Disposition: attachment`.
// Only same-site paths ("/resume.pdf") and http(s) URLs are allowed; anything
// else (javascript:, data:, "//host", ...) is rejected.
export function getResumeDownloadHref(href, filename = 'Azizbek-Aslanov-Resume.pdf') {
  const value = String(href || '').trim();

  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
  if (!/^https?:\/\//i.test(value)) return '';

  try {
    const url = new URL(value);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    if (!url.searchParams.has('download')) {
      url.searchParams.set('download', filename);
    }
    return url.toString();
  } catch {
    return '';
  }
}
