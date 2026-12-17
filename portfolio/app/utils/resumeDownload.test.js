import { describe, expect, it } from 'vitest';
import { getResumeDownloadHref } from './resumeDownload';

describe('getResumeDownloadHref', () => {
  it('adds the download parameter to remote URLs', () => {
    expect(
      getResumeDownloadHref(
        'https://ipwokmwbmpuksbuovbcx.supabase.co/storage/v1/object/public/portfolio-images/resumes/cv.pdf'
      )
    ).toBe(
      'https://ipwokmwbmpuksbuovbcx.supabase.co/storage/v1/object/public/portfolio-images/resumes/cv.pdf?download=Azizbek-Aslanov-Resume.pdf'
    );
  });

  it('keeps an existing download parameter', () => {
    expect(
      getResumeDownloadHref('https://example.com/cv.pdf?download=custom-name.pdf')
    ).toBe('https://example.com/cv.pdf?download=custom-name.pdf');
  });

  it('leaves local paths and empty values alone', () => {
    expect(getResumeDownloadHref('/azizbek-aslanov-resume.pdf')).toBe(
      '/azizbek-aslanov-resume.pdf'
    );
    expect(getResumeDownloadHref('')).toBe('');
  });

  it('rejects dangerous or protocol-relative URLs', () => {
    expect(getResumeDownloadHref('javascript:alert(1)')).toBe('');
    expect(getResumeDownloadHref('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(getResumeDownloadHref('//evil.example/resume.pdf')).toBe('');
    expect(getResumeDownloadHref('/\\evil.example/resume.pdf')).toBe('');
    expect(getResumeDownloadHref('vbscript:msgbox(1)')).toBe('');
  });
});
