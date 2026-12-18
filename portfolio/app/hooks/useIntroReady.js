'use client';

import { useEffect, useState } from 'react';

// The intro loader marks <html data-intro>. The hero and nav wait for it to
// leave so their entrance is the first thing a visitor actually sees.
export function useIntroReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const state = root.dataset.intro;
      setReady(!state || state === 'leaving' || state === 'done' || state === 'skip');
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
    return () => observer.disconnect();
  }, []);

  return ready;
}
