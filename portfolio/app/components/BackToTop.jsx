"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/app/context/LanguageContext";

const SIZE = 44; // touch target
const EDGE = 24; // distance from the viewport edge (plus safe-area insets)
const RING_RADIUS = 20.5;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * Floating "back to top" button, bottom-right. Shows after about one screen
 * of scrolling, draws scroll progress as a ring, and lifts itself above any
 * element marked [data-back-to-top-avoid] (the footer's bottom row) so it
 * never covers it.
 */
export default function BackToTop() {
  const { locale } = useLanguage();
  const [visible, setVisible] = useState(false);
  const wrapperRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const { scrollY, innerHeight, innerWidth } = window;
      const scrollable = document.documentElement.scrollHeight - innerHeight;
      const progress = scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0;

      setVisible(scrollY > innerHeight * 0.8);

      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(RING_LENGTH * (1 - progress));
      }

      // Lift above the footer's bottom row when they would overlap.
      let lift = 0;
      const avoid = document.querySelector("[data-back-to-top-avoid]");
      if (avoid && wrapperRef.current) {
        const rect = avoid.getBoundingClientRect();
        const bottom = innerHeight - EDGE;
        const top = bottom - SIZE;
        const left = innerWidth - EDGE - SIZE;
        const overlaps = rect.top < bottom && rect.bottom > top && rect.right > left;
        if (overlaps) lift = bottom - rect.top + 12;
      }
      if (wrapperRef.current) {
        wrapperRef.current.style.transform = lift ? `translateY(${-lift}px)` : "";
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });

    // Move keyboard focus to the top too, so the next Tab starts there.
    const heading = document.querySelector("h1");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  };

  const label = locale === "ko" ? "맨 위로" : "Back to top";

  return (
    <div
      ref={wrapperRef}
      className="fixed z-40 transition-transform duration-300 ease-out"
      style={{
        right: `max(${EDGE}px, env(safe-area-inset-right))`,
        bottom: `max(${EDGE}px, env(safe-area-inset-bottom))`,
      }}
    >
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={label}
        title={label}
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        className={`group relative inline-flex size-11 items-center justify-center rounded-full border border-line/[0.12] bg-canvas/70 text-ink/80 outline-none backdrop-blur-md transition-[opacity,transform,border-color,color] duration-200 ease-out hover:-translate-y-0.5 hover:border-line/25 hover:text-ink focus-visible:ring-2 focus-visible:ring-line/40 motion-reduce:transition-opacity ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-2 scale-90 opacity-0"
        }`}
      >
        {/* Scroll progress ring */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -rotate-90"
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeLinecap="round"
            ref={ringRef}
            style={{ strokeDasharray: RING_LENGTH, strokeDashoffset: RING_LENGTH }}
          />
        </svg>

        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-200 group-hover:-translate-y-0.5"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      </button>
    </div>
  );
}
