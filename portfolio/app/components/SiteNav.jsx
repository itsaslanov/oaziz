"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import LanguageToggle from "@/app/components/LanguageToggle";
import ThemeToggle from "@/app/components/ThemeToggle";

const EASE = [0.76, 0, 0.24, 1];

const SECTIONS = [
  { id: "experience", index: "01", en: "Experience", ko: "경력" },
  { id: "work", index: "02", en: "Work", ko: "프로젝트" },
];

function useIntroReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const s = root.dataset.intro;
      setReady(!s || s === "leaving" || s === "done" || s === "skip");
    };
    check();
    const mo = new MutationObserver(check);
    mo.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    return () => mo.disconnect();
  }, []);
  return ready;
}

/* Which item (company / project) of the active section you're on. */
function useSectionItems(activeId) {
  const [state, setState] = useState({ items: [], index: -1 });

  useEffect(() => {
    if (!activeId) {
      setState({ items: [], index: -1 });
      return;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      const els = Array.from(document.querySelectorAll(`#${activeId} [data-nav-item]`));
      const line = window.innerHeight * 0.45;
      let index = -1;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) index = i;
      });
      // At the very bottom the last rows can't scroll up to the line.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && els.length) index = els.length - 1;
      const items = els.map((el) => el.dataset.navItem);
      setState((prev) =>
        prev.index === index && prev.items.join("|") === items.join("|")
          ? prev
          : { items, index: Math.max(0, index) }
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The Work filter tabs change which rows exist.
    const mo = new MutationObserver(schedule);
    const section = document.getElementById(activeId);
    if (section) mo.observe(section, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo.disconnect();
    };
  }, [activeId]);

  return state;
}

// Text that rolls up into place whenever `id` changes. Enter-only: the old
// text is replaced at once, so no outgoing copy can linger on screen.
function Roll({ id, children, className = "", reduce }) {
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <motion.span
        key={id}
        className="block"
        initial={reduce ? { opacity: 0 } : { y: "100%", opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { y: "0%", opacity: 1 }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

// Fixed top navigation. Rendered into <body> so no transformed parent
// (the page's intro slide-in) can break position: fixed.
export default function SiteNav() {
  const { locale } = useLanguage();
  const reduce = useReducedMotion();
  const ready = useIntroReady();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  // The last section you were in, so its text stays put while the label
  // slides away on the way back to the top.
  const [lastActive, setLastActive] = useState("");
  const { items, index } = useSectionItems(active);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });

  useEffect(() => setMounted(true), []);

  // Frosted once you leave the top.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Which section you're in: the last one whose top has passed 45% of the
  // screen. One deterministic check per frame, so the label never flickers
  // between the logo and a section.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.45;
      let next = "";
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= line) next = section.id;
      }
      setActive((prev) => (prev === next ? prev : next));
      if (next) setLastActive((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mounted, locale]);

  if (!mounted) return null;

  const current = SECTIONS.find((section) => section.id === active);
  const lastSection = current || SECTIONS.find((section) => section.id === lastActive) || null;
  const itemName = current ? items[index] || "" : "";

  return createPortal(
    <>
    <motion.nav
      aria-label="Main"
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled ? "border-b border-line/[0.06] bg-canvas/60 backdrop-blur-xl" : "border-b border-transparent"
      }`}
      initial={reduce ? false : { y: "-100%", opacity: 0 }}
      animate={{ y: ready ? "0%" : "-100%", opacity: ready ? 1 : 0 }}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <div className="mx-auto flex h-14 w-full max-w-[800px] items-center justify-between gap-6 px-5 text-[12.5px] font-medium text-ink-5 sm:px-6 lg:px-0">
        {/* Left: the logo at the top of the page; once you scroll into a
            section it rolls to where you are. */}
        <a href="#top" className="relative block h-5 min-w-0 flex-1 overflow-hidden" aria-live="polite">
          {/* Both layers always exist; they only slide, so they can never
              overlap or get stuck. */}
          <motion.span
            aria-hidden={Boolean(current)}
            className="absolute inset-0 flex items-center whitespace-nowrap text-[13px] font-semibold tracking-[-0.01em] text-ink"
            initial={false}
            animate={reduce ? { opacity: current ? 0 : 1 } : { y: current ? "-110%" : "0%" }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            oaziz<span className="text-ink-5">.cc</span>
          </motion.span>

          <motion.span
            aria-hidden={!current}
            className="absolute inset-0 flex items-center gap-2.5 whitespace-nowrap"
            initial={false}
            animate={reduce ? { opacity: current ? 1 : 0 } : { y: current ? "0%" : "110%" }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            {(current || lastSection) && (
              <>
                <Roll id={(current || lastSection).id} reduce={reduce} className="tabular-nums text-ink-6">
                  {(current || lastSection).index}
                </Roll>
                <Roll id={`${(current || lastSection).id}-${locale}`} reduce={reduce} className="text-[13px] text-ink">
                  {locale === "ko" ? (current || lastSection).ko : (current || lastSection).en}
                </Roll>
                {itemName && <span className="text-ink-7">—</span>}
                <Roll id={`${active}-${index}-${itemName}`} reduce={reduce} className="min-w-0 max-w-[220px] text-ink-4">
                  <span className="block truncate">{itemName}</span>
                </Roll>
              </>
            )}
          </motion.span>
        </a>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </div>

      {/* Page progress: a hairline along the bar's bottom edge */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-ink/70"
        style={{ scaleX: reduce ? scrollYProgress : progress, opacity: scrolled ? 1 : 0 }}
      />
    </motion.nav>
    </>,
    document.body
  );
}
