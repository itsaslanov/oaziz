'use client';

import { useEffect } from 'react';

// The admin UI is designed on the dark palette. Lock the document to the dark
// theme while an admin screen is mounted, then restore the visitor's choice.
export default function useLockDarkTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = 'dark';

    return () => {
      if (previous) root.dataset.theme = previous;
      else delete root.dataset.theme;
    };
  }, []);
}
