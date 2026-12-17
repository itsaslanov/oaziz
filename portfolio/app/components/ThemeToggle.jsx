"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLanguage } from "@/app/context/LanguageContext";
import {
  THEME_STORAGE_KEY,
  writePreference,
} from "@/app/utils/preferenceStorage";

const THEME_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

function SunIcon() {
  return (
    <svg
      aria-hidden="true"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      aria-hidden="true"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}

// Quiet icon toggle: sun in light mode, moon in dark. The <html data-theme>
// attribute (set before first paint by THEME_SCRIPT in layout.js) is the
// source of truth; this component only reflects and updates it.
export default function ThemeToggle({ className = "" }) {
  const { locale } = useLanguage();
  const [theme, setTheme] = useState("dark");
  const buttonRef = useRef(null);
  const transitionRef = useRef(null);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "light" || current === "dark") setTheme(current);
  }, []);

  const next = theme === "dark" ? "light" : "dark";
  const isKo = locale === "ko";
  const label =
    next === "light"
      ? isKo
        ? "라이트 모드로 전환"
        : "Switch to light mode"
      : isKo
        ? "다크 모드로 전환"
        : "Switch to dark mode";

  const toggle = () => {
    if (transitionRef.current) return;

    const root = document.documentElement;
    const applyTheme = () => {
      flushSync(() => {
        root.dataset.theme = next;
        setTheme(next);
      });
      writePreference(THEME_STORAGE_KEY, next);
    };

    if (
      typeof document.startViewTransition !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      applyTheme();
      return;
    }

    const button = buttonRef.current;
    if (!button) {
      applyTheme();
      return;
    }

    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const duration = window.innerWidth < 768 ? 500 : 700;

    root.style.setProperty("--theme-transition-x", `${x}px`);
    root.style.setProperty("--theme-transition-y", `${y}px`);
    root.style.setProperty("--theme-transition-radius", `${maxRadius}px`);
    root.style.setProperty("--theme-transition-duration", `${duration}ms`);
    root.style.setProperty("--theme-transition-easing", THEME_EASING);
    root.dataset.themeTransition = `to-${next}`;
    root.dataset.themeTransitioning = "true";

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        root.dataset.theme = next;
        setTheme(next);
      });
      writePreference(THEME_STORAGE_KEY, next);
    });

    transitionRef.current = transition;

    const cleanup = () => {
      root.style.removeProperty("--theme-transition-x");
      root.style.removeProperty("--theme-transition-y");
      root.style.removeProperty("--theme-transition-radius");
      root.style.removeProperty("--theme-transition-duration");
      root.style.removeProperty("--theme-transition-easing");
      delete root.dataset.themeTransition;
      delete root.dataset.themeTransitioning;
      transitionRef.current = null;
    };

    transition.finished.then(cleanup, cleanup);
  };

  return (
    <button
      type="button"
      ref={buttonRef}
      onClick={toggle}
      aria-label={label}
      title={label}
      style={{ viewTransitionName: "theme-toggle" }}
      className={`inline-flex size-8 items-center justify-center rounded-full text-ink-5 transition-colors duration-150 hover:text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-line/40 ${className}`}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
