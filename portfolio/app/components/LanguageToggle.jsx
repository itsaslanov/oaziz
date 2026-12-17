'use client';

import { useLanguage } from '@/app/context/LanguageContext';

// Quiet text toggle: "KO / EN". The active language is white.
export default function LanguageToggle({ className = '' }) {
  // selectedLocale flips immediately on click, while the page fades out.
  const { selectedLocale: locale, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`flex items-center gap-1.5 text-[12px] font-medium tracking-[0.04em] ${className}`}
    >
      {['ko', 'en'].map((lang, i) => {
        const active = locale === lang;
        return (
          <span key={lang} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true" className="text-ink-7">/</span>}
            <button
              type="button"
              aria-pressed={active}
              aria-label={lang === 'ko' ? '한국어' : 'English'}
              onClick={() => !active && setLanguage(lang)}
              className={`rounded px-0.5 transition-colors duration-150 focus-visible:outline focus-visible:outline-1 focus-visible:outline-line/40 ${
                active ? 'text-ink' : 'text-ink-5 hover:text-ink-3'
              }`}
            >
              {lang === 'ko' ? <span lang="ko">한국어</span> : 'EN'}
            </button>
          </span>
        );
      })}
    </div>
  );
}
