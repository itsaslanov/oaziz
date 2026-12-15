"use client";

import { motion } from "framer-motion";
import React, { useMemo } from "react";
import { useLanguage } from "@/app/context/LanguageContext";
import { usePortfolioData } from "@/app/context/PortfolioDataContext";
import { formatDateRange } from "../utils/formatDateRange";
import SectionHeading from "./SectionHeading";

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] },
  }),
};

// Whole months between two dates, counting the start month.
function monthsBetween(start, end) {
  const s = new Date(start);
  const e = end ? new Date(end) : new Date();
  return Math.max(
    1,
    (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1
  );
}

function formatDuration(months, locale) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (locale === "ko") {
    return [y && `${y}년`, m && `${m}개월`].filter(Boolean).join(" ");
  }
  return [
    y && `${y} yr${y > 1 ? "s" : ""}`,
    m && `${m} mo${m > 1 ? "s" : ""}`,
  ]
    .filter(Boolean)
    .join(" ");
}

// Back-to-back roles at the same company become one block, so a promotion
// reads as growth instead of two unrelated jobs.
function groupByCompany(items) {
  const groups = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.company === item.company) {
      last.roles.push(item);
    } else {
      groups.push({ company: item.company, roles: [item] });
    }
  }
  return groups.map((group) => {
    const starts = group.roles.map((r) => new Date(r.periodStart).getTime());
    const hasOpenEnd = group.roles.some((r) => !r.periodEnd);
    const ends = group.roles.map((r) => new Date(r.periodEnd).getTime());
    return {
      ...group,
      start: new Date(Math.min(...starts)),
      end: hasOpenEnd ? null : new Date(Math.max(...ends)),
      current: hasOpenEnd,
    };
  });
}

function Role({ role, locale, showLine }) {
  const current = !role.periodEnd;
  return (
    <div className="relative pl-6">
      {/* small marker + connector between roles at one company */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-[9px] size-[7px] rounded-full ${
          current ? "bg-emerald-400" : "bg-neutral-600"
        }`}
      />
      {showLine && (
        <span
          aria-hidden="true"
          className="absolute left-[3px] top-[22px] bottom-[-26px] w-px bg-neutral-800"
        />
      )}

      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.01em] text-white">
          {role.title}
        </h3>
        <p className="shrink-0 text-[13px] text-neutral-500 tabular-nums">
          {formatDateRange(role.periodStart, role.periodEnd, locale)}
          <span className="mx-1.5 text-neutral-700">·</span>
          {formatDuration(monthsBetween(role.periodStart, role.periodEnd), locale)}
        </p>
      </div>

      {role.description && (
        <p className="mt-2.5 max-w-[620px] text-[14.5px] leading-[1.7] text-neutral-400">
          {role.description}
        </p>
      )}

      {current && (
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] font-medium text-neutral-300">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          {locale === "ko" ? "현재 진행 중" : "Currently here"}
        </span>
      )}
    </div>
  );
}

function CompanyBlock({ group, index, locale }) {
  const total = formatDuration(monthsBetween(group.start, group.end), locale);
  return (
    <motion.li
      data-nav-item={group.company}
      custom={index}
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className="grid gap-5 border-t border-white/[0.07] py-9 first:border-t-0 md:grid-cols-[220px_1fr] md:gap-10"
    >
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-semibold text-white">{group.company}</p>
        <p className="text-[13px] text-neutral-500">
          {group.start.getFullYear()} – {group.current ? (locale === "ko" ? "현재" : "now") : group.end.getFullYear()}
          {group.roles.length > 1 && (
            <>
              <span className="mx-1.5 text-neutral-700">·</span>
              {total}
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-7">
        {group.roles.map((role, i) => (
          <Role
            key={role._id}
            role={role}
            locale={locale}
            showLine={i < group.roles.length - 1}
          />
        ))}
      </div>
    </motion.li>
  );
}

export function ExperienceComponent() {
  const { locale } = useLanguage();
  const { data } = usePortfolioData();
  const groups = useMemo(() => groupByCompany(data.experience || []), [data.experience]);

  return (
    <section id="experience" className="relative pt-24 md:pt-32">
      <motion.div
        className="flex items-end justify-between gap-4 border-b border-[#1c1c1c] pb-3"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
      >
        <SectionHeading index="01">
          {locale === "ko" ? "경력" : "Experience"}
        </SectionHeading>
      </motion.div>

      <ol className="mb-10 md:mb-16">
        {groups.map((group, index) => (
          <CompanyBlock
            key={`${group.company}-${index}`}
            group={group}
            index={index}
            locale={locale}
          />
        ))}
      </ol>
    </section>
  );
}

export default ExperienceComponent;
