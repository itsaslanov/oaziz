"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import { usePortfolioData } from "@/app/context/PortfolioDataContext";
import { sortSocialLinks } from "@/app/utils/socialLinks";

const EASE = [0.76, 0, 0.24, 1]; // slow in, slow out — editorial feel
const EASE_OUT = [0.22, 1, 0.36, 1];
const CONTACT_EMAIL = "its.aslanov@gmail.com";
const BIO_LINK_TEXT = "myspeak.team";
const BIO_LINK_URL = "https://myspeak.team";
const MOBILE_BIO_LENGTH = 120;
const BRAND_NAMES = { github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram", behance: "Behance" };
const prettyName = (name = "") => BRAND_NAMES[name.trim().toLowerCase()] || name;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* ------------------------------------------------------------------ */
/* The intro loader marks <html data-intro>. The hero waits for it to  */
/* leave so its entrance is the first thing a visitor actually sees.   */
function useIntroReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const state = root.dataset.intro;
      setReady(!state || state === "leaving" || state === "done" || state === "skip");
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    return () => observer.disconnect();
  }, []);
  return ready;
}

/* The name, sized so it runs exactly edge to edge of the container,
   letters rising through a mask. */
function FitName({ text, play, reduce }) {
  const wrapRef = useRef(null);
  const textRef = useRef(null);

  useIsoLayoutEffect(() => {
    const wrap = wrapRef.current;
    const el = textRef.current;
    if (!wrap || !el) return;
    const fit = () => {
      el.style.fontSize = "100px";
      const ratio = wrap.clientWidth / el.scrollWidth;
      el.style.fontSize = `${Math.min(100 * ratio, 220)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [text]);

  const words = text.split(" ");
  let letterIndex = 0;

  return (
    <div ref={wrapRef} className="w-full">
      <h1
        ref={textRef}
        aria-label={text}
        className="inline-block whitespace-nowrap font-[family-name:var(--font-inter)] font-light leading-[0.92] tracking-[-0.055em] text-white"
        style={{ fontSize: "clamp(48px, 11vw, 120px)" }}
      >
        {words.map((word, w) => (
          <span key={w} aria-hidden="true" className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            {word.split("").map((char) => {
              const i = letterIndex++;
              return (
                <motion.span
                  key={i}
                  className="inline-block will-change-transform"
                  initial={reduce ? false : { y: "105%" }}
                  animate={play || reduce ? { y: "0%" } : { y: "105%" }}
                  transition={{ duration: 1.1, ease: EASE, delay: 0.05 + i * 0.035 }}
                >
                  {char}
                </motion.span>
              );
            })}
            {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </h1>
    </div>
  );
}

/* "Full-Stack Developer & UI/UX Designer" → the two halves take turns. */
function RotatingRole({ headline, reduce }) {
  const parts = (headline || "").split(/\s*&\s*/).filter(Boolean);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduce || parts.length < 2) return;
    const id = setInterval(() => setIndex((v) => (v + 1) % parts.length), 2800);
    return () => clearInterval(id);
  }, [reduce, parts.length]);

  if (parts.length < 2) return <span>{headline}</span>;

  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <span className="sr-only">{headline}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={parts[index]}
          aria-hidden="true"
          className="inline-block whitespace-nowrap"
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          {parts[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* Contact button that leans toward the cursor. */
function MagneticButton({ href, children, reduce }) {
  const ref = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 220, damping: 18, mass: 0.4 });

  const onMove = (e) => {
    if (reduce) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - (r.left + r.width / 2)) * 0.3);
    my.set((e.clientY - (r.top + r.height / 2)) * 0.4);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.a
      ref={ref}
      href={href}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ x, y }}
      className="group relative inline-flex h-12 items-center gap-3 overflow-hidden rounded-full bg-[#f0efea] pl-6 pr-2 text-[14px] font-medium text-[#0b0b0b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/50"
    >
      <span>{children}</span>
      <span className="relative flex size-8 items-center justify-center overflow-hidden rounded-full bg-[#0b0b0b] text-white">
        <svg viewBox="0 0 16 16" className="size-3.5 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] group-hover:translate-x-6" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg viewBox="0 0 16 16" className="absolute size-3.5 -translate-x-6 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] group-hover:translate-x-0" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </motion.a>
  );
}

function withBioLinks(text) {
  return text.split(BIO_LINK_TEXT).flatMap((part, index) =>
    index === 0
      ? [part]
      : [
          <a
            key={index}
            href={BIO_LINK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-200 underline decoration-white/25 underline-offset-4 transition-colors duration-150 hover:text-white hover:decoration-white/60"
          >
            {BIO_LINK_TEXT}
          </a>,
          part,
        ]
  );
}

/* ------------------------------------------------------------------ */

export default function UserComponent() {
  const { locale } = useLanguage();
  const { data } = usePortfolioData();
  const { user, work, social } = data;
  const isKo = locale === "ko";
  const reduce = useReducedMotion();
  const ready = useIntroReady();
  const play = ready || reduce;
  const [isExpanded, setIsExpanded] = useState(false);
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const nameY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const nameOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.15]);

  useEffect(() => setIsExpanded(false), [locale]);

  const about = typeof user.about === "string" ? user.about : "";
  const isShortened = about.length > MOBILE_BIO_LENGTH;
  const mobileBio =
    isExpanded || !isShortened
      ? about
      : about.slice(0, about.lastIndexOf(" ", MOBILE_BIO_LENGTH)).replace(/[,.;:]$/, "");
  const links = sortSocialLinks(social).slice(0, 3);
  const nameLength = (user.fullName || "").length;

  const facts = [
    { k: isKo ? "경력" : "Experience", v: isKo ? "4년+" : "4+ years" },
    { k: isKo ? "프로젝트" : "Projects", v: String(work.length).padStart(2, "0") },
    { k: isKo ? "위치" : "Based in", v: isKo ? "부산, 한국" : "Busan, Korea" },
  ];

  // Everything after the name waits for the letters to land.
  const after = 0.35 + nameLength * 0.035;
  const fade = (d = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 14 },
    animate: play ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    transition: { duration: 0.8, ease: EASE_OUT, delay: after + d },
  });

  return (
    <header id="top" ref={heroRef} className="pt-14">
      {/* Status */}
      <motion.div
        className="mt-16 flex items-center gap-2 text-[13px] text-neutral-400 sm:mt-24"
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 }}
      >
        <span className="relative flex size-1.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60 [animation-duration:2.4s]" />
          <span className="relative size-1.5 rounded-full bg-emerald-400" />
        </span>
        {isKo ? "새로운 기회를 찾고 있습니다" : "Open to new roles"}
      </motion.div>

      {/* Name: full container width */}
      <motion.div className="mt-5" style={reduce ? undefined : { y: nameY, opacity: nameOpacity }}>
        <FitName text={user.fullName || ""} play={play} reduce={reduce} />
      </motion.div>

      {/* Hairline that draws across */}
      <motion.div
        className="mt-8 h-px origin-left bg-white/15 sm:mt-10"
        initial={reduce ? false : { scaleX: 0 }}
        animate={play ? { scaleX: 1 } : { scaleX: 0 }}
        transition={{ duration: 1.4, ease: EASE, delay: after - 0.2 }}
      />

      {/* Same grid as Experience: 220px | content */}
      <div className="grid gap-8 pt-8 md:grid-cols-[220px_1fr] md:gap-10 sm:pt-10">
        <motion.div className="flex gap-6 md:flex-col md:gap-7" {...fade(0)}>
          <img
            src="user.png"
            alt={user.fullName}
            className="size-16 shrink-0 rounded-full object-cover grayscale transition duration-500 hover:grayscale-0 md:size-20"
          />
          <dl className="grid grid-cols-3 gap-x-5 gap-y-1 md:grid-cols-1 md:gap-y-3">
            {facts.map((f) => (
              <div key={f.k}>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-neutral-600">{f.k}</dt>
                <dd className="mt-0.5 text-[14px] text-neutral-200 tabular-nums">{f.v}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <div className="min-w-0">
          <motion.p
            className="text-[22px] leading-tight tracking-[-0.02em] text-neutral-300 sm:text-[26px]"
            {...fade(0.08)}
          >
            <RotatingRole headline={user.headline} reduce={reduce} />
          </motion.p>

          <motion.div className="mt-5 text-[15px] leading-[1.75] text-neutral-400 sm:text-[16px]" {...fade(0.16)}>
            <p className="hidden sm:block [text-wrap:pretty]">{withBioLinks(about)}</p>
            <p className="sm:hidden">
              {withBioLinks(mobileBio)}
              {!isExpanded && isShortened && "… "}
              {isShortened && (
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  className="text-neutral-200 underline decoration-white/25 underline-offset-4"
                >
                  {isExpanded ? (isKo ? "접기" : "Less") : isKo ? "더 보기" : "More"}
                </button>
              )}
            </p>
          </motion.div>

          <motion.div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-5" {...fade(0.24)}>
            <MagneticButton href={`mailto:${CONTACT_EMAIL}`} reduce={reduce}>
              {isKo ? "연락하기" : "Get in touch"}
            </MagneticButton>

            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {links.map((link) => (
                <li key={link._id}>
                  <a
                    href={link.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative inline-flex items-center gap-1 text-[14px] text-neutral-400 transition-colors duration-300 hover:text-white"
                  >
                    {prettyName(link.name)}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 12 12"
                      className="size-2.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    >
                      <path d="M3 9 9 3M4.5 3H9v4.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="absolute -bottom-1 left-0 h-px w-full origin-right scale-x-0 bg-white/60 transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] group-hover:origin-left group-hover:scale-x-100" />
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </header>
  );
}
