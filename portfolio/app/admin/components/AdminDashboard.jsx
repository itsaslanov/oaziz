'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminFetch } from './adminApi';
import { ArrowRightIcon } from './AdminActionIcons';
import {
  adminAlert,
  adminBadge,
  adminButton,
  adminPanel,
  adminPanelFooter,
  adminPanelHeader,
} from './adminStyles';

const EMPTY_MODULE_SUMMARY = {
  total: 0,
};

const EMPTY_SUMMARY = {
  works: EMPTY_MODULE_SUMMARY,
  experiences: EMPTY_MODULE_SUMMARY,
  socials: EMPTY_MODULE_SUMMARY,
};

const numberFormatter = new Intl.NumberFormat('en-US');

function normalizeModuleSummary(summary) {
  return {
    total: Number(summary?.total) || 0,
  };
}

function formatCount(value) {
  return numberFormatter.format(value);
}

function MetricValue({ loading, value }) {
  if (loading) {
    return (
      <span
        className="mt-2 block h-14 w-24 rounded-md bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] motion-safe:animate-pulse"
        aria-label="Loading count"
      />
    );
  }

  return (
    <span className="mt-2 block min-h-[64px] text-[3.35rem] font-black leading-none text-white drop-shadow-[0_14px_28px_rgba(255,255,255,0.07)] sm:text-[4rem]">
      {formatCount(value)}
    </span>
  );
}

function CountGlass({ loading, metricLabel = 'Posts', progress, summary }) {
  return (
    <div className="relative min-h-[166px] overflow-hidden rounded-md border border-white/[0.10] bg-[linear-gradient(180deg,rgba(255,255,255,0.055),rgba(255,255,255,0.024))] px-4 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.065),inset_0_-1px_0_rgba(255,255,255,0.025)] backdrop-blur-xl">
      <div
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#5164ff]/65 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
        aria-hidden="true"
      />
      <div className="relative flex min-h-[134px] flex-col justify-end">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500">
            {metricLabel}
          </p>
          <MetricValue loading={loading} value={summary.total} />
        </div>
        <div
          className="mt-5 h-2.5 overflow-hidden rounded-full border border-white/[0.10] bg-black/35 shadow-[inset_0_1px_4px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.04)]"
          aria-label={`Content volume ${progress}%`}
        >
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,rgba(255,255,255,0.82),#dbe2ff,#aebaff)] shadow-[0_0_20px_rgba(174,186,255,0.28)] transition-[width] duration-500"
            style={{ width: loading ? '36%' : `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function DashboardCard({
  description,
  href,
  label,
  loading,
  metricLabel,
  progress,
  summary,
}) {
  return (
    <Link
      href={href}
      className={`${adminPanel} group flex h-full flex-col transition-colors duration-150 hover:border-white/[0.16] hover:bg-white/[0.05] active:bg-white/[0.035]`}
    >
      <div className={`${adminPanelHeader} flex min-h-[330px] flex-1 flex-col`}>
        <div className="min-w-0">
          <span className={adminBadge}>Content module</span>
          <h2 className="mt-4 text-xl font-bold text-white">{label}</h2>
          <p className="mt-2 min-h-12 max-w-[34rem] text-sm font-semibold leading-6 text-neutral-500">
            {description}
          </p>
        </div>

        <div className="mt-auto pt-7">
          <div className="border-t border-white/[0.07] pt-5">
            <CountGlass
              loading={loading}
              metricLabel={metricLabel}
              progress={progress}
              summary={summary}
            />
          </div>
        </div>
      </div>
      <div className={adminPanelFooter}>
        <span className={`${adminButton.secondary} gap-2`}>
          Open
          <ArrowRightIcon />
        </span>
      </div>
    </Link>
  );
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const maxTotal = Math.max(
    summary.works.total,
    summary.experiences.total,
    summary.socials.total
  );
  const worksProgress =
    maxTotal > 0 ? Math.round((summary.works.total / maxTotal) * 100) : 0;
  const experiencesProgress =
    maxTotal > 0 ? Math.round((summary.experiences.total / maxTotal) * 100) : 0;
  const profileProgress =
    maxTotal > 0 ? Math.round((summary.socials.total / maxTotal) * 100) : 0;

  useEffect(() => {
    let cancelled = false;

    adminFetch('/api/admin/dashboard')
      .then((payload) => {
        if (cancelled) return;

        setSummary({
          works: normalizeModuleSummary(payload.summary?.works),
          experiences: normalizeModuleSummary(payload.summary?.experiences),
          socials: normalizeModuleSummary(payload.summary?.socials),
        });
        setError('');
      })
      .catch((dashboardError) => {
        if (cancelled) return;

        setError(dashboardError.message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid gap-4 sm:gap-5">
      {error && (
        <p className={adminAlert.error}>{error}</p>
      )}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        <DashboardCard
          href="/admin/works"
          label="Works"
          description="Manage project entries, media, localized details, and visibility."
          loading={loading}
          progress={worksProgress}
          summary={summary.works}
        />
        <DashboardCard
          href="/admin/experiences"
          label="Experiences"
          description="Manage timeline entries, dates, localized details, and visibility."
          loading={loading}
          progress={experiencesProgress}
          summary={summary.experiences}
        />
        <DashboardCard
          href="/admin/profile"
          label="Profile & Links"
          description="Edit profile details, contact email, resume PDF, and social links."
          loading={loading}
          metricLabel="Links"
          progress={profileProgress}
          summary={summary.socials}
        />
      </div>
    </div>
  );
}
