"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import {
  getWorkCategoryLabel,
  normalizeWorkCategory,
} from "@/app/utils/workCategories";
import {
  getWorkStatusLabel,
  normalizeWorkStatus,
} from "@/app/utils/workDetailsFields";
import { PROJECT_QUERY_PARAM } from "@/app/utils/workSlug";
import { getPrimaryLabel, getPrivateSourceLabel, getSourceLink } from "@/app/utils/linkKinds";

// Same open/close motion as before: backdrop fades, the panel springs up from
// a slightly smaller scale, then the content staggers in.
const EASE = [0.76, 0, 0.24, 1];
const panelTransition = { duration: 0.8, ease: EASE };

const contentVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.35 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Display-name fixes for tags typed loosely in the admin.
const TECH_NAME_FIXES = {
  "next.js": "Next.js",
  nextjs: "Next.js",
  buymeacoffe: "Buy Me a Coffee",
  buymeacoffee: "Buy Me a Coffee",
  framermotion: "Framer Motion",
  tailwindcss: "Tailwind CSS",
  adobephotoshop: "Photoshop",
  css3: "CSS3",
  "es6+": "ES6+",
};

function fixTechName(name) {
  return TECH_NAME_FIXES[name.toLowerCase().replace(/\s+/g, "")] || name;
}

function cleanTechItems(items = []) {
  const seen = new Set();
  return items
    .map((item) => fixTechName(String(item).trim()))
    .filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * Role, year, status, sections, stack and GitHub URL are optional: each is
 * hidden when a project doesn't have it. Without `stack`, the flat tag list
 * is shown as one ungrouped row.
 */
function buildStackGroups(work, techList) {
  if (Array.isArray(work.stack) && work.stack.length > 0) {
    return work.stack
      .map((group) => ({
        group: group.group || "",
        items: cleanTechItems(group.items),
      }))
      .filter((group) => group.items.length > 0);
  }

  const items = cleanTechItems(techList);
  return items.length > 0 ? [{ group: "", items }] : [];
}

function TechTag({ children }) {
  return (
    <span className="text-[14px] text-neutral-300">
      {children}
    </span>
  );
}

// "Visit live site" + the source link (GitHub, Figma...), shown in a floating
// dock pinned to the bottom of the screen while the project is open.
function ProjectActions({ primaryHref, primaryLabel, source }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {primaryHref && (
        <a
          href={primaryHref}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex h-12 items-center gap-3 rounded-full bg-[#f0efea] pl-6 pr-2 text-[14px] font-medium text-[#0b0b0b] outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0b]"
        >
          {primaryLabel}
          <span className="flex size-8 items-center justify-center rounded-full bg-[#0b0b0b] text-white transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] group-hover:rotate-45">
            <ArrowUpRightIcon />
          </span>
        </a>
      )}
      {source && (
        <a
          href={source.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center gap-2.5 rounded-full border border-white/15 px-5 text-[14px] text-neutral-300 outline-none transition-colors duration-300 hover:border-white/40 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <SourceIcon kind={source.kind} />
          {source.label}
        </a>
      )}
    </div>
  );
}

function ArrowUpRightIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

// Copies https://oaziz.cc/?project=<slug> and briefly shows "Copied".
function CopyLinkButton({ slug, isKo }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?${PROJECT_QUERY_PARAM}=${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return; // Clipboard blocked (e.g. insecure context): do nothing.
    }
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1600);
  };

  const copiedLabel = isKo ? "복사됨" : "Copied";

  return (
    <button
      type="button"
      onClick={copyLink}
      aria-label={isKo ? "프로젝트 링크 복사" : "Copy link to this project"}
      className="relative inline-flex size-10 items-center justify-center rounded-full border border-white/15 text-white/70 outline-none transition-colors duration-300 hover:border-white/40 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40"
    >
      {copied ? <CheckIcon /> : <LinkIcon />}
      <span
        aria-live="polite"
        className={`pointer-events-none absolute right-0 top-full mt-2 whitespace-nowrap rounded-md border border-white/[0.12] bg-black/70 px-2 py-1 text-xs font-medium text-white backdrop-blur-md transition-opacity duration-150 ${
          copied ? "opacity-100" : "opacity-0"
        }`}
      >
        {copied ? copiedLabel : ""}
      </span>
    </button>
  );
}

function SourceIcon({ kind }) {
  if (kind === "github") return <GitHubIcon />;
  if (kind === "figma") return <FigmaIcon />;
  return <SourceLinkIcon />;
}

function FigmaIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M8.5 3h3.5v6H8.5a3 3 0 0 1 0-6Z" />
      <path d="M12 3h3.5a3 3 0 0 1 0 6H12V3Z" />
      <path d="M8.5 9H12v6H8.5a3 3 0 0 1 0-6Z" />
      <circle cx="15.5" cy="12" r="3" />
      <path d="M8.5 15H12v3a3 3 0 1 1-3.5-3Z" />
    </svg>
  );
}

function SourceLinkIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1 1" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1-1" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export default function WorkDetails({ work, techList = [], closeModal, returnFocusEl, nextWork, onNext }) {
  const { locale } = useLanguage();
  const isKo = locale === "ko";
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  const category = normalizeWorkCategory(work.workCategory);
  const isDesign = category === "design";
  const sections = Array.isArray(work.sections)
    ? work.sections.filter((section) => section?.title || section?.body)
    : [];
  const stackGroups = buildStackGroups(work, techList);

  const status = normalizeWorkStatus(work.status);
  const isLive = status === "live";
  // Role is sometimes saved as "Role: UI/UX Designer · Tool: Figma"; the
  // label is already shown, and tools are listed under Stack.
  const role = (work.role || "").split(/\s+·\s+/)[0].replace(/^[^:]{1,12}:\s*/, "");
  // Same as the list card: skip a "Project: Company, Year" first line.
  const description = (work.description || "").replace(/^[^\n]*:\s[^\n]*\n/, "").trim();
  const metaRows = [
    { label: isKo ? "역할" : "Role", value: role },
    { label: isKo ? "연도" : "Year", value: work.year },
    {
      label: isKo ? "상태" : "Status",
      value: status && (
        <span
          className={`inline-flex items-center gap-2 ${isLive ? "text-[#4ade80]" : ""}`}
        >
          {isLive && (
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#4ade80]" />
          )}
          {getWorkStatusLabel(status, locale)}
        </span>
      ),
    },
    {
      label: isDesign ? (isKo ? "소스" : "Source") : isKo ? "코드" : "Code",
      value: work.repoPrivate && (
        <span className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a1aa]">
          <LockIcon />
          {getPrivateSourceLabel(work.githubUrl, isDesign, locale)}
        </span>
      ),
    },
  ].filter((row) => row.value);

  // Main button: the preview link, labelled by where it goes (Behance,
  // Figma, a live site...).
  const primaryHref = work.projectPreview;
  const primaryLabel = getPrimaryLabel(primaryHref, isDesign, locale);
  // Second button: the source link (GitHub repo, Figma file...). A private
  // source hides the button even if a link is saved.
  const sourceHref = work.repoPrivate ? "" : work.githubUrl;
  const source = sourceHref ? { href: sourceHref, ...getSourceLink(sourceHref, locale) } : null;

  // Scroll lock, Escape to close, initial focus, and focus return on close.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKey = (event) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
      returnFocusEl?.focus({ preventScroll: true });
    };
  }, [closeModal, returnFocusEl]);

  // Keep Tab / Shift+Tab inside the dialog.
  const handleTrapKeyDown = (event) => {
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      dialogRef.current?.querySelectorAll(FOCUSABLE) || []
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const closeOnBackdrop = (event) => {
    if (event.target === event.currentTarget) closeModal();
  };

  const metaLine = [getWorkCategoryLabel(category, locale), work.year]
    .filter(Boolean)
    .join(" · ");
  const titleWords = (work.projectName || "").split(" ");

  if (typeof document === "undefined") return null;

  // Rendered into <body> so it sits above the fixed site nav.
  return createPortal(
    <motion.div
      className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain"
      initial={{ backgroundColor: "rgba(0,0,0,0)" }}
      animate={{ backgroundColor: "rgba(0,0,0,0.75)" }}
      exit={{ backgroundColor: "rgba(0,0,0,0)" }}
      transition={{ duration: 0.5 }}
      onClick={closeOnBackdrop}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleTrapKeyDown}
        className="relative mt-[6vh] min-h-[94vh] w-full overflow-clip rounded-t-[28px] border-t border-white/[0.08] bg-[#0b0b0b] shadow-[0_-30px_80px_rgba(0,0,0,0.6)]"
        initial={{ y: "100%" }}
        animate={{ y: "0%" }}
        exit={{ y: "100%" }}
        transition={panelTransition}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#0b0b0b]/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[800px] items-center justify-between px-5 sm:px-6 lg:px-0">
            <p className="text-[12.5px] font-medium text-neutral-500">
              {isKo ? "프로젝트" : "Work"}
              <span className="mx-2 text-neutral-700">/</span>
              <span className="text-neutral-300">{work.projectName}</span>
            </p>
            <div className="flex items-center gap-2">
              {work.slug && <CopyLinkButton slug={work.slug} isKo={isKo} />}
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label={isKo ? "프로젝트 상세 닫기" : "Close project details"}
                className="group inline-flex size-10 items-center justify-center rounded-full bg-[#f0efea] text-black outline-none transition-transform duration-500 ease-[cubic-bezier(.76,0,.24,1)] hover:rotate-90 focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <motion.div
          variants={contentVariants}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-[800px] px-5 pb-[max(4rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-0"
        >
          {/* Header */}
          <header className="pt-14 sm:pt-20">
            <motion.p variants={itemVariants} className="text-[13px] font-medium text-neutral-500 tabular-nums">
              {metaLine}
            </motion.p>
            <h2
              id={titleId}
              aria-label={work.projectName}
              className="mt-4 font-[family-name:var(--font-inter)] text-[40px] font-light leading-[1.02] tracking-[-0.045em] text-white sm:text-[64px]"
            >
              {titleWords.map((word, i) => (
                <span key={i} aria-hidden="true" className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-bottom last:mr-0">
                  <motion.span
                    className="inline-block"
                    initial={{ y: "105%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 1, ease: EASE, delay: 0.35 + i * 0.06 }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h2>
            {description && (
              <motion.p
                variants={itemVariants}
                className="mt-6 max-w-[640px] whitespace-pre-line text-[17px] leading-[1.7] text-neutral-300 sm:text-[18px]"
              >
                {description}
              </motion.p>
            )}
          </header>

          {/* Credits strip */}
          {(metaRows.length > 0 || stackGroups.length > 0) && (
            <motion.dl
              variants={itemVariants}
              className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-white/[0.08] py-6 sm:grid-cols-4"
            >
              {metaRows.map((row) => (
                <div key={row.label}>
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">{row.label}</dt>
                  <dd className="mt-1.5 text-[14px] text-neutral-100">{row.value}</dd>
                </div>
              ))}
            </motion.dl>
          )}

          {/* Image */}
          {work.projectImage && (
            <motion.div
              variants={itemVariants}
              className="mt-12 overflow-hidden rounded-[14px] bg-[#111] ring-1 ring-white/[0.06]"
            >
              <motion.img
                src={work.projectImage}
                alt={work.projectName}
                className="w-full object-cover"
                initial={{ scale: 1.08 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
              />
            </motion.div>
          )}

          {/* Write-up: same 220px | content grid as the rest of the site */}
          {(sections.length > 0 || stackGroups.length > 0) && (
            <motion.div variants={itemVariants} className="mt-16">
              {sections.map((section, index) => (
                <section
                  key={`${section.title}-${index}`}
                  className="grid gap-3 border-t border-white/[0.08] py-8 md:grid-cols-[220px_1fr] md:gap-10"
                >
                  <h3 className="text-[15px] font-semibold text-white">{section.title}</h3>
                  {section.body && (
                    <p className="whitespace-pre-line text-[15.5px] leading-[1.75] text-neutral-400">
                      {section.body}
                    </p>
                  )}
                </section>
              ))}

              {stackGroups.length > 0 && (
                <section className="grid gap-3 border-t border-white/[0.08] py-8 md:grid-cols-[220px_1fr] md:gap-10">
                  <h3 className="text-[15px] font-semibold text-white">{isKo ? "기술 스택" : "Stack"}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {stackGroups.map((group, index) => (
                      <div key={group.group || index}>
                        {group.group && (
                          <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">{group.group}</p>
                        )}
                        <p className="mt-1.5 flex flex-wrap items-center gap-y-1 leading-[1.8]">
                          {group.items.map((item, i) => (
                            <span key={item}>
                              {i > 0 && <span className="mx-2 text-neutral-700">·</span>}
                              <TechTag>{item}</TechTag>
                            </span>
                          ))}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {/* Floating dock: pinned to the bottom of the screen; it settles above
              "Next project" at the end. */}
          {(primaryHref || source) && (
            <div className="pointer-events-none sticky bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 mt-10 flex justify-center">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.7 }}
                className="pointer-events-auto rounded-full border border-white/[0.1] bg-[#0b0b0b]/75 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
              >
                <ProjectActions
                  primaryHref={primaryHref}
                  primaryLabel={primaryLabel}
                  source={source}
                />
              </motion.div>
            </div>
          )}

          {/* Next project */}
          {nextWork && nextWork._id !== work._id && (
            <motion.button
              variants={itemVariants}
              type="button"
              onClick={onNext}
              className="group mt-20 block w-full border-t border-white/[0.08] pt-8 text-left outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            >
              <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-neutral-500">
                {isKo ? "다음 프로젝트" : "Next project"}
              </span>
              <span className="mt-3 flex items-center justify-between gap-6">
                <span className="font-[family-name:var(--font-inter)] text-[30px] font-light leading-tight tracking-[-0.04em] text-neutral-400 transition-colors duration-500 group-hover:text-white sm:text-[44px]">
                  {nextWork.projectName}
                </span>
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/15 text-neutral-300 transition-all duration-500 ease-[cubic-bezier(.76,0,.24,1)] group-hover:border-white group-hover:bg-white group-hover:text-black">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-500 group-hover:translate-x-0.5">
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </span>
              </span>
            </motion.button>
          )}
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
