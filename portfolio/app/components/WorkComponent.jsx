"use client";

import {
  useCallback,
  useId,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
} from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import { usePortfolioData } from "@/app/context/PortfolioDataContext";
import {
  getWorkCategoryLabel,
  normalizeWorkCategory,
} from "@/app/utils/workCategories";
import {
  closeProjectInUrl,
  getProjectTrigger,
  switchProjectInUrl,
  isPlainLeftClick,
  openProjectInUrl,
  useProjectSlug,
} from "@/app/utils/projectUrl";
import { FEATURED_PROJECT_SLUG } from "@/app/utils/featuredProject";
import { getSiteDomain } from "@/app/utils/linkKinds";
import WorkDetails from "./WorkDetails";
import SectionHeading from "./SectionHeading";
const sectionMotion = {
  hidden: { opacity: 0, y: 18, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const rowMotion = {
  hidden: { opacity: 0, y: 24, filter: "blur(10px)" },
  show: (index) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.58,
      delay: index * 0.05,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

const WORK_FILTERS = [
  {
    value: "all",
    labels: {
      en: "All",
      ko: "\uc804\uccb4",
    },
  },
  {
    value: "design",
    labels: {
      en: "Design",
      ko: "\ub514\uc790\uc778",
    },
  },
  {
    value: "development",
    labels: {
      en: "Development",
      ko: "\uac1c\ubc1c",
    },
  },
];

function matchesWorkFilter(card, filter) {
  const category = normalizeWorkCategory(card.workCategory);

  if (filter === "design") {
    return category === "design";
  }

  if (filter === "development") {
    return category === "development";
  }

  return true;
}

export function parseTechList(usedTech) {
  if (!usedTech) return [];

  // Drop duplicates (case-insensitive) so a tag typed twice shows once.
  const seen = new Set();
  return usedTech
    .split(",")
    .map((tech) => tech.trim())
    .filter((tech) => {
      const key = tech.toLowerCase();
      if (!tech || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function ArrowRightIcon() {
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
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function WorkRow({ card, index, locale, openDetails }) {
  const category = normalizeWorkCategory(card.workCategory);
  const categoryLabel = getWorkCategoryLabel(category, locale);
  const techList = parseTechList(card.usedTech).slice(0, 3);
  const meta = [categoryLabel, card.year].filter(Boolean).join(" · ");
  // Live products also show their address: "Development · 2026 · myspeak.team".
  const domain = getSiteDomain(card.projectPreview);
  // First line of some descriptions is a "Project: Company, Year" header;
  // the meta line already says that, so the card skips it.
  const description = (card.description || "").replace(/^[^\n]*:\s[^\n]*\n/, "").trim();

  // A real link: plain left-click opens the details modal; modified or
  // middle clicks (and no-JS) go straight to the project.
  const handleClick = (event) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    openDetails(card, event.currentTarget);
  };

  return (
    <motion.li
      data-nav-item={card.projectName}
      custom={index}
      variants={rowMotion}
      initial="hidden"
      animate="show"
      className="peer/row border-b border-[#1c1c1c]"
    >
      <a
        href={card.projectPreview || "#"}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="group grid gap-5 py-8 outline-none transition-opacity duration-500 group-hover/list:opacity-40 hover:opacity-100! focus-visible:opacity-100! focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:ring-offset-4 focus-visible:ring-offset-black md:grid-cols-[220px_minmax(0,1fr)_auto] md:items-center md:gap-10"
      >
        <div className="aspect-[16/10] w-full overflow-hidden rounded-[10px] bg-[#0d0d0d] ring-1 ring-white/[0.12] transition-shadow duration-500 group-hover:ring-white/[0.24]">
          {card.projectImage && (
            <img
              className="h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.05]"
              src={card.projectImage}
              alt=""
              loading="lazy"
            />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[12px] font-medium text-neutral-500 tabular-nums">
            {meta}
            {domain && (
              <>
                {meta && " · "}
                <span className="text-neutral-400">{domain}</span>
              </>
            )}
          </p>
          <h3 className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.015em] text-white sm:text-[22px]">
            {card.projectName}
          </h3>
          {description && (
            <p className="mt-2 line-clamp-2 text-[14.5px] leading-[1.65] text-neutral-400">
              {description}
            </p>
          )}
          {techList.length > 0 && (
            <p className="mt-3 text-[12.5px] text-neutral-500">
              {techList.join("  ·  ")}
            </p>
          )}
        </div>

        <span
          aria-hidden="true"
          className="hidden size-11 shrink-0 items-center justify-center rounded-full border border-white/15 text-neutral-300 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:border-white group-hover:bg-white group-hover:text-black md:flex"
        >
          <span className="transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-rotate-45">
            <ArrowRightIcon />
          </span>
        </span>
        <span className="sr-only">{locale === "ko" ? "자세히 보기" : "Read more"}</span>
      </a>
    </motion.li>
  );
}

function WorkFilterTabs({ locale, counts, activeFilter, panelId, onChange }) {
  const tabRefs = useRef({});

  // Arrow keys / Home / End move between tabs (WAI-ARIA tabs pattern).
  const handleKeyDown = (event) => {
    const values = WORK_FILTERS.map((filter) => filter.value);
    const current = values.indexOf(activeFilter);
    const nextIndex = {
      ArrowRight: (current + 1) % values.length,
      ArrowLeft: (current - 1 + values.length) % values.length,
      Home: 0,
      End: values.length - 1,
    }[event.key];

    if (nextIndex === undefined) return;

    event.preventDefault();
    const next = values[nextIndex];
    onChange(next);
    tabRefs.current[next]?.focus();
  };

  return (
    // -mb-px lays the tabs over the row's bottom border, so the active
    // underline covers it exactly. Scrolls sideways on narrow screens.
    <div
      role="tablist"
      aria-label={locale === "ko" ? "프로젝트 필터" : "Filter projects"}
      onKeyDown={handleKeyDown}
      className="-mb-px flex gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {WORK_FILTERS.map((filter) => {
        const active = activeFilter === filter.value;

        return (
          <button
            key={filter.value}
            ref={(node) => {
              tabRefs.current[filter.value] = node;
            }}
            id={`${panelId}-tab-${filter.value}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(filter.value)}
            className={`relative shrink-0 whitespace-nowrap rounded-sm pb-3 pt-1 text-[13px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/30 sm:text-sm ${
              active ? "text-white" : "text-[#8a8a8a] hover:text-white"
            }`}
          >
            {filter.labels[locale] || filter.labels.en}
            <span
              className={`ml-1.5 tabular-nums ${
                active ? "text-[#a1a1aa]" : "text-[#5f5f5f]"
              }`}
            >
              {counts[filter.value] || 0}
            </span>
            {active && (
              <motion.span
                layoutId={`${panelId}-tab-underline`}
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-white"
                transition={{ duration: 0.2, ease: "easeOut" }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function WorkComponent() {
  const { locale } = useLanguage();
  const { data } = usePortfolioData();
  const { work } = data;
  // Unknown slugs match nothing, so no modal opens. Looks in the full list,
  // so a shared link (?project=slug) opens even if the current filter hides it.
  const selectedSlug = useProjectSlug();
  const selectedWork = selectedSlug
    ? work.find((card) => card.slug === selectedSlug) || null
    : null;

  // Myspeak (the main project) is pinned to the top of the list.
  const listedWork = [
    ...work.filter((card) => card.slug === FEATURED_PROJECT_SLUG),
    ...work.filter((card) => card.slug !== FEATURED_PROJECT_SLUG),
  ];
  const filterCounts = {
    all: listedWork.length,
    design: listedWork.filter((card) => normalizeWorkCategory(card.workCategory) === "design").length,
    development: listedWork.filter((card) => normalizeWorkCategory(card.workCategory) === "development").length,
  };
  const [activeFilter, setActiveFilter] = useState("all");
  const panelId = useId();
  const filteredWork = listedWork.filter((card) =>
    matchesWorkFilter(card, activeFilter)
  );

  // "Next project" inside the details sheet: the following project in the
  // list, wrapping round to the first.
  const selectedIndex = selectedWork
    ? listedWork.findIndex((card) => card._id === selectedWork._id)
    : -1;
  const nextWork =
    selectedIndex >= 0 ? listedWork[(selectedIndex + 1) % listedWork.length] : null;

  // The "Read more" link that opened the modal gets focus back on close.
  const openDetails = (card, trigger) => {
    openProjectInUrl(card.slug, trigger);
  };
  // Stable so the modal's open/close effect doesn't re-run on every render.
  const closeDetails = useCallback(() => closeProjectInUrl(), []);

  return (
    <motion.section
      id="work"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-90px" }}
    >
      <motion.div
        className="flex flex-col gap-4 border-b border-[#1c1c1c] sm:flex-row sm:items-end sm:justify-between sm:gap-6"
        variants={sectionMotion}
      >
        <div className="sm:pb-3">
          <SectionHeading index="02">
            {locale === "ko" ? "프로젝트" : "Work"}
          </SectionHeading>
        </div>

        <WorkFilterTabs
          locale={locale}
          counts={filterCounts}
          activeFilter={activeFilter}
          panelId={panelId}
          onChange={(value) => {
            setActiveFilter(value);
          }}
        />
      </motion.div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${panelId}-tab-${activeFilter}`}
      >
        {filteredWork.length === 0 ? (
          <p className="px-3.5 py-5 text-sm font-semibold text-neutral-500 sm:px-5">
            {locale === "ko" ? "\uc774 \ubdf0\uc5d0 \ud45c\uc2dc\ud560 \uc791\uc5c5\uc774 \uc544\uc9c1 \uc5c6\uc2b5\ub2c8\ub2e4." : "No posts in this view yet."}
          </p>
        ) : (
          <ul className="group/list">
            {filteredWork.map((card, index) => (
              <WorkRow
                key={card._id}
                card={card}
                index={index}
                locale={locale}
                openDetails={openDetails}
              />
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence mode="wait">
        {selectedWork && (
          <WorkDetails
            key={selectedWork._id}
            work={selectedWork}
            techList={parseTechList(selectedWork.usedTech)}
            closeModal={closeDetails}
            returnFocusEl={getProjectTrigger()}
            nextWork={nextWork}
            onNext={() => switchProjectInUrl(nextWork?.slug)}
          />
        )}
      </AnimatePresence>

    </motion.section>
  );
}
