"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/app/context/LanguageContext";
import { usePortfolioData } from "@/app/context/PortfolioDataContext";

const LEVEL_COLORS = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
const WEEKDAY_LABELS = {
  en: ["", "Mon", "", "Wed", "", "Fri", ""],
  ko: ["", "월", "", "수", "", "금", ""],
};
const COPY = {
  en: {
    eyebrow: "GitHub",
    heading: "Contribution activity",
    loading: "Syncing GitHub",
    empty: "No public contributions found yet.",
    live: "Live API",
    calendar: "GitHub calendar",
    fallback: "Recent public events",
    unavailable: "GitHub unavailable",
    contributions: "contributions",
    less: "Less",
    more: "More",
    open: "View profile",
    achievements: "Achievements",
    contribution: "contribution",
    contributionsPlural: "contributions",
  },
  ko: {
    eyebrow: "GitHub",
    heading: "기여 활동",
    loading: "GitHub 동기화 중",
    empty: "아직 공개 기여가 없습니다.",
    live: "Live API",
    calendar: "GitHub 캘린더",
    fallback: "최근 공개 활동",
    unavailable: "GitHub 연결 안 됨",
    contributions: "지난 1년간의 기여",
    less: "적음",
    more: "많음",
    open: "프로필 보기",
    achievements: "Achievements",
    contribution: "기여",
    contributionsPlural: "기여",
  },
};

const sectionMotion = {
  hidden: { opacity: 0, y: 18, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

function buildSkeletonWeeks() {
  return Array.from({ length: 53 }, (_, weekIndex) => ({
    firstDay: `skeleton-${weekIndex}`,
    days: Array.from({ length: 7 }, (_, dayIndex) => ({
      date: `skeleton-${weekIndex}-${dayIndex}`,
      contributionCount: 0,
      level: 0,
      color: LEVEL_COLORS[0],
    })),
  }));
}

function getSkeletonMonthLabels(locale) {
  const formatter = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const monthStarts = [0, 4, 8, 13, 17, 22, 26, 31, 35, 39, 44, 48];

  return monthStarts.map((index, month) => ({
    index,
    label: formatter.format(new Date(Date.UTC(2026, month, 1))),
  }));
}

function LoadingLine({ className = "" }) {
  return (
    <span
      className={`block animate-pulse rounded-sm bg-gradient-to-r from-line/[0.06] via-line/[0.13] to-line/[0.06] ${className}`}
      aria-hidden="true"
    />
  );
}

function LoadingAchievements() {
  return (
    <div className="mt-4">
      <LoadingLine className="h-3 w-24" />
      <div className="mt-2 flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <span
            key={index}
            className="size-11 animate-pulse rounded-full border border-line/[0.1] bg-line/[0.045] shadow-[0_10px_24px_rgba(0,0,0,0.18)]"
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

function parseGithubUsername(link = "") {
  try {
    const url = new URL(link);

    if (!url.hostname.toLowerCase().includes("github.com")) {
      return null;
    }

    const [username] = url.pathname.split("/").filter(Boolean);

    return username || null;
  } catch {
    return null;
  }
}

function parseIsoDate(date) {
  return new Date(`${date}T00:00:00.000Z`);
}

function getMonthLabels(weeks, locale) {
  const formatter = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const labels = [];
  let previousMonth = null;

  weeks.forEach((week, index) => {
    const labelDay = week.days.find((day) => {
      if (!day?.date || day.date.startsWith("skeleton")) return false;

      return parseIsoDate(day.date).getUTCDate() <= 7;
    });

    if (!labelDay) return;

    const date = parseIsoDate(labelDay.date);
    const month = date.getUTCMonth();

    if (month !== previousMonth) {
      labels.push({
        index,
        label: formatter.format(date),
      });
      previousMonth = month;
    }
  });

  return labels;
}

function formatDayTitle(day, locale, text) {
  if (!day?.date || day.date.startsWith("skeleton")) {
    return "";
  }

  const formatter = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const count = day.contributionCount || 0;
  const contributionWord =
    count === 1 ? text.contribution : text.contributionsPlural;

  return `${count} ${contributionWord} on ${formatter.format(parseIsoDate(day.date))}`;
}

function statusLabel(source, text) {
  if (source === "graphql") return text.live;
  if (source === "calendar") return text.calendar;
  if (source === "events") return text.fallback;

  return text.unavailable;
}

function totalContributionText(total, year, locale, text) {
  if (locale === "ko") {
    return `${year}년 ${total.toLocaleString()}개 기여`;
  }

  return `${total.toLocaleString()} ${text.contributions} in ${year}`;
}

export default function GithubContributions() {
  const { locale } = useLanguage();
  const { data } = usePortfolioData();
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const defaultYears = useMemo(
    () => Array.from({ length: 6 }, (_, index) => currentYear - index),
    [currentYear]
  );
  const text = COPY[locale] || COPY.en;
  const githubUsername = useMemo(() => {
    const githubSocial = data.social.find(
      (item) =>
        item.name?.toLowerCase().includes("github") ||
        item.link?.toLowerCase().includes("github.com")
    );

    return parseGithubUsername(githubSocial?.link) || "";
  }, [data.social]);
  const [contributions, setContributions] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [availableYears, setAvailableYears] = useState(defaultYears);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const yearMenuRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      year: String(selectedYear),
    });

    if (githubUsername) {
      params.set("username", githubUsername);
    }

    setIsLoading(true);
    setContributions(null);

    fetch(`/api/github-contributions?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => response.json())
      .then((payload) => {
        if (!controller.signal.aborted) {
          setContributions(payload);

          if (Array.isArray(payload.years) && payload.years.length > 0) {
            setAvailableYears(payload.years);
          }

          if (payload.year && payload.year !== selectedYear) {
            setSelectedYear(payload.year);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setContributions(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [githubUsername, selectedYear]);

  useEffect(() => {
    if (!yearMenuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!yearMenuRef.current?.contains(event.target)) {
        setYearMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setYearMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [yearMenuOpen]);

  const weeks = contributions?.weeks?.length
    ? contributions.weeks
    : buildSkeletonWeeks();
  const monthLabels = isLoading && !contributions
    ? getSkeletonMonthLabels(locale)
    : getMonthLabels(weeks, locale);
  const weekdayLabels = WEEKDAY_LABELS[locale] || WEEKDAY_LABELS.en;
  const cellSize = weeks.length > 35 ? 10 : 11;
  const cellGap = 1;
  const rowLabelWidth = 28;
  const rowLabelGap = 8;
  const weekGridWidth =
    weeks.length * cellSize + Math.max(0, weeks.length - 1) * cellGap;
  const heatmapWidth = rowLabelWidth + rowLabelGap + weekGridWidth;
  const weekColumns = `repeat(${weeks.length}, ${cellSize}px)`;
  const totalContributions = contributions?.totalContributions || 0;
  const achievements = contributions?.achievements || [];
  const displayYear = contributions?.year || selectedYear;
  const profileUrl =
    contributions?.profileUrl ||
    (githubUsername ? `https://github.com/${githubUsername}` : "https://github.com");
  const hasLiveData = Boolean(contributions?.weeks?.length) && !isLoading;

  return (
    <motion.section
      className="c-space section-spacing relative mb-14 md:mb-16"
      variants={sectionMotion}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-90px" }}
    >
      <div className="mb-6 flex items-end justify-between gap-4 md:mb-[36px]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line/[0.07] bg-canvas/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-5 sm:px-3 sm:text-[11px] sm:tracking-[0.16em]">
            <motion.span
              className="size-1.5 rounded-full bg-[#39d353]"
              animate={{ opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            />
            {text.eyebrow}
          </span>
          <h2 className="mt-3 text-lg font-bold text-ink sm:text-xl">
            {text.heading}
          </h2>
        </div>
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden rounded-full border border-line/[0.08] bg-canvas/25 px-3 py-1 text-xs font-bold text-ink-5 transition-colors duration-100 hover:border-[#39d353]/40 hover:text-ink sm:inline-flex"
        >
          {text.open}
        </a>
      </div>

      <motion.div
        className="group relative overflow-hidden rounded-sm border border-line/[0.07] bg-canvas/15 p-4 backdrop-blur-sm transition-colors duration-200 hover:border-line/[0.11] hover:bg-line/[0.018] sm:p-6"
        whileHover={{ y: -2 }}
        transition={{ type: "spring", stiffness: 240, damping: 24 }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(440px_circle_at_18%_0%,rgba(57,211,83,0.11),transparent_62%)] opacity-80" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-line/25 to-transparent" />
        <div className="pointer-events-none absolute left-2 top-2 size-5 border-l border-t border-line/[0.12]" />
        <div className="pointer-events-none absolute bottom-2 right-2 size-5 border-b border-r border-line/[0.12]" />

        <div className="relative z-10" ref={yearMenuRef}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              {isLoading && !contributions ? (
                <>
                  <LoadingLine className="h-5 w-56 sm:w-64" />
                  <LoadingLine className="mt-2 h-3 w-28" />
                  <LoadingAchievements />
                </>
              ) : (
                <>
                  <p className="text-base font-bold leading-none text-ink sm:text-lg">
                    {totalContributionText(totalContributions, displayYear, locale, text)}
                  </p>
                  <p className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-ink-6">
                    @{contributions?.username || githubUsername || "github"}
                  </p>
                </>
              )}
              {!isLoading && achievements.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-5">
                    {text.achievements}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {achievements.map((achievement) => (
                      <a
                        key={achievement.slug}
                        href={achievement.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/badge relative size-11 overflow-hidden rounded-full border border-line/[0.14] bg-line/[0.035] p-0.5 shadow-[0_10px_24px_rgba(0,0,0,0.22)] transition duration-150 hover:-translate-y-0.5 hover:border-[#39d353]/45 hover:shadow-[0_14px_30px_rgba(57,211,83,0.12)]"
                        title={achievement.name}
                        aria-label={achievement.name}
                      >
                        <img
                          src={achievement.imageUrl}
                          alt=""
                          className="h-full w-full rounded-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-line/[0.18] to-transparent opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full border border-[#39d353]/18 bg-[#39d353]/[0.07] px-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-live shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
                <span className={`size-1 rounded-full bg-[#39d353] ${isLoading ? "animate-ping" : ""}`} />
                {hasLiveData ? statusLabel(contributions?.source, text) : text.loading}
              </span>
              <button
                type="button"
                onClick={() => setYearMenuOpen((open) => !open)}
                className="group/year inline-flex h-8 min-w-[96px] items-center justify-between gap-2 rounded-sm border border-line/[0.1] bg-canvas/35 px-3 text-sm font-bold text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_12px_28px_rgba(0,0,0,0.28)] outline-none transition-colors duration-150 hover:border-[#2F44CE]/60 hover:bg-line/[0.04] focus:border-[#2F44CE] focus:ring-2 focus:ring-[#2F44CE]/25"
                aria-haspopup="listbox"
                aria-expanded={yearMenuOpen}
              >
                <span>{displayYear}</span>
                <span
                  className={`size-2 rotate-45 border-b border-r border-ink-3 transition duration-150 group-hover/year:border-ink ${
                    yearMenuOpen ? "translate-y-0.5 rotate-[225deg]" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {yearMenuOpen && (
            <motion.div
              className="mt-3 grid grid-cols-3 gap-1.5 rounded-sm border border-line/[0.08] bg-canvas/45 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_18px_46px_rgba(0,0,0,0.32)] backdrop-blur-md sm:grid-cols-6"
              role="listbox"
              initial={{ opacity: 0, y: -4, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.16 }}
            >
              {availableYears.map((year) => {
                const active = year === displayYear;

                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setSelectedYear(year);
                      setYearMenuOpen(false);
                    }}
                    className={`h-9 rounded-sm border px-3 text-sm font-bold transition-colors duration-150 ${
                      active
                        ? "border-[#5164ff]/60 bg-[#2F44CE] text-white shadow-[0_10px_24px_rgba(47,68,206,0.24)]"
                        : "border-line/[0.055] bg-canvas/20 text-ink-4 hover:border-line/[0.12] hover:bg-line/[0.045] hover:text-ink"
                    }`}
                    role="option"
                    aria-selected={active}
                  >
                    {year}
                  </button>
                );
              })}
            </motion.div>
          )}
        </div>

        <div className="relative z-10 mt-5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="w-max" style={{ width: `${heatmapWidth}px` }}>
            <div
              className="ml-9 grid h-4 gap-px text-[10px] font-bold leading-none text-ink-5"
              style={{ gridTemplateColumns: weekColumns }}
            >
              {monthLabels.map((month) => (
                <span
                  key={`${month.label}-${month.index}`}
                  className="whitespace-nowrap"
                  style={{ gridColumnStart: month.index + 1 }}
                >
                  {month.label}
                </span>
              ))}
            </div>

            <div className="mt-1 flex gap-2">
              <div
                className="grid w-7 grid-rows-7 gap-px pt-px text-[10px] font-bold text-ink-4"
                style={{ lineHeight: `${cellSize}px` }}
              >
                {weekdayLabels.map((label, index) => (
                  <span
                    key={`${label}-${index}`}
                    style={{ height: `${cellSize}px` }}
                  >
                    {label}
                  </span>
                ))}
              </div>

              <div
                className="grid gap-px"
                style={{ gridTemplateColumns: weekColumns }}
                aria-label={`${totalContributions} ${text.contributions}`}
              >
                {weeks.map((week) => (
                  <div
                    key={week.firstDay}
                    className="grid grid-rows-7 gap-px"
                  >
                    {week.days.map((day, dayIndex) => {
                      const level = day?.level || 0;
                      const color = day?.color || LEVEL_COLORS[level];

                      return (
                        <span
                          key={day?.date || `${week.firstDay}-${dayIndex}`}
                          title={formatDayTitle(day, locale, text)}
                          className={`rounded-[2px] border border-black/20 transition duration-150 ${
                            day
                              ? "hover:scale-125 hover:border-white/30"
                              : "opacity-100"
                          } ${isLoading ? "animate-pulse" : ""}`}
                          style={{
                            height: `${cellSize}px`,
                            width: `${cellSize}px`,
                            backgroundColor: color,
                            boxShadow:
                              level >= 3
                                ? "0 0 12px rgba(57, 211, 83, 0.2)"
                                : "none",
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-5 flex flex-col gap-3 border-t border-line/[0.06] pt-4 text-xs text-ink-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold">
            {totalContributions > 0 || isLoading ? profileUrl.replace("https://", "") : text.empty}
          </p>
          <div className="flex items-center gap-2 font-bold">
            <span>{text.less}</span>
            {LEVEL_COLORS.map((color, index) => (
              <span
                key={color}
                className="rounded-[2px] border border-black/20"
                style={{
                  height: `${cellSize}px`,
                  width: `${cellSize}px`,
                  backgroundColor: color,
                  boxShadow:
                    index >= 3 ? "0 0 12px rgba(57, 211, 83, 0.18)" : "none",
                }}
              />
            ))}
            <span>{text.more}</span>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
