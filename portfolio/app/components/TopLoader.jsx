'use client';

import { useEffect, useRef } from 'react';
import { useLoader } from '@/app/context/LoaderContext';
import { useLanguage } from '@/app/context/LanguageContext';

// Drives the loading screen rendered by IntroLoader.jsx. It runs:
//  - on the first visit ("intro"): counts 00 -> 100 while the page loads;
//  - on a language switch ("switch"): covers the page while the new
//    language's data loads, instead of leaving the screen blank.
// <html data-intro>: entering (switch only) -> active -> leaving -> done.
// <html data-intro-mode="switch"> marks a switch run (globals.css).

const HOLD_AT_100_MS = 200;
const EXIT_MS = 500; // language switch: page fade (overlay fade is 400ms, CSS)
const INTRO_EXIT_MS = 1150; // first visit: text lifts, then the curtain pulls up (CSS)
const REDUCED_EXIT_MS = 150;
const TWEEN_MS = 450; // counter catch-up per progress step

// Real progress: each finished step moves the counter forward.
// "data" + "images": images only exist once the portfolio data has loaded,
// so both are tracked.
const INTRO = {
  steps: ['fonts', 'load', 'data', 'images'],
  minVisibleMs: 900, // measured from the start of the page load
  maxVisibleMs: 4000,
};

const SWITCH = {
  steps: ['locale', 'data', 'images'],
  minVisibleMs: 700, // measured from the click
  maxVisibleMs: 5000,
};

// Keys that would scroll the page hidden under the switch overlay.
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

// cubic-bezier(.65, 0, .35, 1) is the standard ease-in-out-cubic curve.
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function waitForAboveFoldImages() {
  const pending = Array.from(document.images).filter(
    (img) => !img.complete && img.getBoundingClientRect().top < window.innerHeight
  );
  return Promise.all(
    pending.map(
      (img) =>
        new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        })
    )
  );
}

/**
 * One pass of the counter, 00 -> 100, as `steps` are marked done. Holds at
 * 100 until `minVisibleMs` (since `startedAt`) has passed, then fades the
 * overlay out. Finishes anyway after `maxVisibleMs`.
 */
function createLoaderRun(root, { steps, minVisibleMs, maxVisibleMs, startedAt, onFinish }) {
  const counter = document.querySelector('.intro-count');
  const fill = document.querySelector('.intro-fill');
  const year = document.querySelector('.intro-year');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (year) year.textContent = String(new Date().getFullYear());

  const done = new Set();
  const timers = [];
  let raf = 0;
  let stopped = false;
  let exiting = false;
  let shown = 0; // displayed progress, 0..1
  let tween = { from: 0, to: 0, start: 0 };

  const render = (value) => {
    if (counter) counter.textContent = String(Math.round(value * 100)).padStart(2, '0');
    if (fill) fill.style.transform = `scaleX(${value})`;
  };

  const finishPage = () => {
    if (stopped) return;
    stopped = true;
    root.dataset.intro = 'done';
    document.body.removeAttribute('aria-busy');
    onFinish?.();
  };

  const exit = () => {
    if (exiting || stopped) return;
    exiting = true;
    root.dataset.intro = 'leaving';
    const exitMs = root.dataset.introMode === 'switch' ? EXIT_MS : INTRO_EXIT_MS;
    timers.push(setTimeout(finishPage, reduceMotion ? REDUCED_EXIT_MS : exitMs));
  };

  // Once at 100: hold briefly, but never leave before the minimum time.
  const scheduleExit = () => {
    const elapsed = performance.now() - startedAt;
    const wait = Math.max(HOLD_AT_100_MS, minVisibleMs - elapsed);
    timers.push(setTimeout(exit, wait));
  };

  const tick = (now) => {
    if (stopped) return;
    const t = Math.min(1, (now - tween.start) / TWEEN_MS);
    shown = tween.from + (tween.to - tween.from) * easeInOutCubic(t);
    render(shown);

    if (shown >= 1) {
      scheduleExit();
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const setTarget = (target) => {
    if (target <= tween.to) return; // never backwards
    if (reduceMotion) {
      tween.to = target;
      if (target >= 1) scheduleExit();
      return;
    }
    tween = { from: shown, to: target, start: performance.now() };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  };

  const markDone = (step) => {
    if (stopped || done.has(step)) return;
    done.add(step);
    setTarget(done.size / steps.length);
  };

  document.body.setAttribute('aria-busy', 'true');
  render(reduceMotion ? 1 : 0); // reduced motion: line filled, no counting

  // Fallback: finish anyway after the maximum time.
  timers.push(
    setTimeout(
      () => steps.forEach(markDone),
      Math.max(0, maxVisibleMs - (performance.now() - startedAt))
    )
  );

  return {
    markDone,
    // Portfolio data loaded: wait for the images it brought in view.
    dataReady() {
      markDone('data');
      requestAnimationFrame(() => {
        waitForAboveFoldImages().then(() => markDone('images'));
      });
    },
    // Nothing was loaded (a cancelled switch): fade out right away.
    dismiss() {
      cancelAnimationFrame(raf);
      exit();
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    },
  };
}

function startIntro(root, onFinish) {
  const run = createLoaderRun(root, { ...INTRO, startedAt: 0, onFinish });

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() =>
    run.markDone('fonts')
  );

  const onLoad = () => run.markDone('load');
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });

  return {
    ...run,
    destroy() {
      run.destroy();
      window.removeEventListener('load', onLoad);
    },
  };
}

function startSwitch(root, onFinish) {
  const blockScroll = (event) => event.preventDefault();
  const blockScrollKeys = (event) => {
    if (SCROLL_KEYS.has(event.key)) event.preventDefault();
  };
  const cleanUp = () => {
    window.removeEventListener('wheel', blockScroll);
    window.removeEventListener('touchmove', blockScroll);
    window.removeEventListener('keydown', blockScrollKeys);
    delete root.dataset.introMode;
  };

  // Scroll stays unlocked in CSS (hiding the scrollbar would shift the
  // page sideways); input is blocked instead while the overlay is up.
  window.addEventListener('wheel', blockScroll, { passive: false });
  window.addEventListener('touchmove', blockScroll, { passive: false });
  window.addEventListener('keydown', blockScrollKeys);

  root.dataset.introMode = 'switch';
  // "entering" shows the overlay at opacity 0; "active" on the next frames
  // lets it fade in (globals.css) alongside the page's fade-out.
  root.dataset.intro = 'entering';
  let enterFrame = requestAnimationFrame(() => {
    enterFrame = requestAnimationFrame(() => {
      if (root.dataset.intro === 'entering') root.dataset.intro = 'active';
    });
  });

  const run = createLoaderRun(root, {
    ...SWITCH,
    startedAt: performance.now(),
    onFinish: () => {
      cleanUp();
      onFinish();
    },
  });

  return {
    ...run,
    destroy() {
      cancelAnimationFrame(enterFrame);
      run.destroy();
      cleanUp();
      root.dataset.intro = 'done';
      document.body.removeAttribute('aria-busy');
    },
  };
}

export default function TopLoader() {
  const { loading, loadingKey } = useLoader();
  const { locale, isSwitching } = useLanguage();
  // { kind, run, startKey, startLocale, localeApplied } for the run on screen.
  const activeRef = useRef(null);
  const loadingKeyRef = useRef(loadingKey);

  useEffect(() => {
    loadingKeyRef.current = loadingKey;
  }, [loadingKey]);

  // First visit.
  useEffect(() => {
    const root = document.documentElement;

    if (root.dataset.intro === 'active') {
      const entry = { kind: 'intro' };
      entry.run = startIntro(root, () => {
        if (activeRef.current === entry) activeRef.current = null;
      });
      activeRef.current = entry;
    }

    return () => {
      activeRef.current?.run.destroy();
      activeRef.current = null;
    };
  }, []);

  // Language switch: starts on the click; the "locale" step is done once
  // the new language is applied (after the fade-out).
  useEffect(() => {
    const active = activeRef.current;

    if (isSwitching) {
      if (active) return; // overlay already up
      const entry = {
        kind: 'switch',
        startKey: loadingKeyRef.current,
        startLocale: locale,
        localeApplied: false,
      };
      entry.run = startSwitch(document.documentElement, () => {
        if (activeRef.current === entry) activeRef.current = null;
      });
      activeRef.current = entry;
      return;
    }

    if (active?.kind === 'switch' && !active.localeApplied) {
      active.localeApplied = true;
      // Clicked back to the current language mid-fade: nothing will load.
      if (locale === active.startLocale) active.run.dismiss();
      else active.run.markDone('locale');
    }
  }, [isSwitching, locale]);

  // Portfolio data finished loading.
  useEffect(() => {
    const active = activeRef.current;
    if (!active || loading || loadingKey === 0) return;
    // A switch only counts loads that started after the click.
    if (active.kind === 'switch' && loadingKey <= active.startKey) return;
    active.run.dataReady();
  }, [loading, loadingKey]);

  return null;
}
