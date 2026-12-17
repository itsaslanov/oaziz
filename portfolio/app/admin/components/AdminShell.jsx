'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  BriefcaseIcon,
  DashboardIcon,
  ExternalLinkIcon,
  TimelineIcon,
  UserIcon,
} from './AdminActionIcons';
import { adminFetch, getSupabaseForAdmin } from './adminApi';
import useLockDarkTheme from './useLockDarkTheme';
import {
  adminAlert,
  adminBadge,
  adminButton,
  adminDivider,
  adminPanel,
  adminPanelHeader,
} from './adminStyles';

export default function AdminShell({ title, children }) {
  useLockDarkTheme();
  const router = useRouter();
  const pathname = usePathname();
  const adminName = 'Admin user';
  const [status, setStatus] = useState('checking');
  const [adminEmail, setAdminEmail] = useState('');
  const [error, setError] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const adminFrameClass =
    'relative left-1/2 w-[min(1120px,calc(100vw-32px))] -translate-x-1/2 text-neutral-300 sm:w-[min(1120px,calc(100vw-48px))]';

  useEffect(() => {
    let cancelled = false;

    adminFetch('/api/admin/session')
      .then((payload) => {
        if (cancelled) return;
        setAdminEmail(payload.user?.email || '');
        setStatus('ready');
      })
      .catch((sessionError) => {
        if (cancelled) return;

        setError(sessionError.message);
        setStatus('error');

        if (sessionError.message.includes('login')) {
          router.replace('/admin/login');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const handlePointerDown = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const handleLogout = async () => {
    const supabase = getSupabaseForAdmin();
    await supabase.auth.signOut();
    router.replace('/admin/login');
  };

  if (status === 'checking') {
    return (
      <main className={`${adminFrameClass} py-6 sm:py-10`}>
        <div className={adminPanel}>
          <div className={adminPanelHeader}>
            <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
              Admin
            </p>
            <h1 className="mt-1 text-lg font-bold text-white">
              Checking session
            </h1>
          </div>
          <div className="px-4 py-8 text-sm text-neutral-400 sm:px-5">
            Checking admin session...
          </div>
        </div>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className={`${adminFrameClass} py-6 sm:py-10`}>
        <div className={adminPanel}>
          <div className={adminPanelHeader}>
            <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">
              Admin
            </p>
            <h1 className="mt-1 text-lg font-bold text-white">
              Session error
            </h1>
          </div>
          <div className="p-4 sm:p-5">
            <p className={adminAlert.error}>{error}</p>
          </div>
        </div>
      </main>
    );
  }

  const navLink = (href, label, Icon, EndIcon) => {
    const active = pathname === href;

    return (
      <Link
        href={href}
        className={
          active
            ? 'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full border border-white/80 bg-white px-3.5 py-2 text-sm font-bold text-black shadow-[0_10px_30px_rgba(255,255,255,0.08)] transition-colors duration-150 hover:bg-neutral-200 active:bg-neutral-300 sm:flex-none'
            : 'inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full border border-transparent px-3.5 py-2 text-sm font-bold text-neutral-500 transition-colors duration-150 hover:border-white/[0.10] hover:bg-white/[0.045] hover:text-neutral-200 active:bg-white/[0.025] active:text-neutral-400 sm:flex-none'
        }
      >
        {Icon && <Icon />}
        {label}
        {EndIcon && <EndIcon />}
      </Link>
    );
  };

  const profileMenu = (
    <div
      ref={profileMenuRef}
      className="group relative ml-0 w-full max-w-full shrink-0 sm:ml-auto sm:w-[250px]"
    >
      <button
        type="button"
        onClick={() => setProfileMenuOpen((open) => !open)}
        className="flex min-h-12 w-full items-center gap-3 rounded-full border border-white/[0.10] bg-white/[0.035] py-1.5 pl-1.5 pr-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-md transition-colors duration-150 hover:border-white/[0.18] hover:bg-white/[0.06] active:bg-white/[0.035]"
        aria-expanded={profileMenuOpen}
        aria-haspopup="menu"
      >
        <img
          className="size-10 rounded-full border border-white/[0.12] bg-black/40 object-cover p-0.5"
          src="/user.png"
          alt=""
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-white">
            {adminName}
          </span>
          {adminEmail && (
            <span className="block truncate text-xs font-semibold text-neutral-500">
              {adminEmail}
            </span>
          )}
        </span>
      </button>

      <div
        className={`absolute right-0 top-[calc(100%+0.5rem)] z-20 w-full rounded-md border border-white/[0.10] bg-black/85 p-2 shadow-[0_22px_60px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl transition duration-150 ${
          profileMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        role="menu"
      >
        <div className="border-b border-white/[0.07] px-2 pb-2">
          <p className="truncate text-sm font-bold text-white">{adminName}</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-600">
            Admin
          </p>
          {adminEmail && (
            <p className="mt-1 truncate text-xs font-semibold text-neutral-500">
              {adminEmail}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className={`${adminButton.ghost} mt-2 w-full justify-start`}
          role="menuitem"
        >
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <main className={`${adminFrameClass} py-6 sm:py-8`}>
      <header className="mb-5 sm:mb-6">
        <div className="mb-5">
          <span className={adminBadge}>Portfolio Admin Console</span>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <h1 className="min-w-0 text-[1.65rem] font-bold leading-tight text-white sm:text-3xl">
              {title}
            </h1>
            {profileMenu}
          </div>
          <p className="mt-3 max-w-xl text-sm font-semibold leading-6 text-neutral-500 sm:mt-1 sm:text-[15px]">
            Manage the database content that powers the live portfolio.
          </p>
        </div>

        <div className={adminDivider} />

        <nav className="mt-4 flex flex-col items-stretch gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="grid w-full grid-cols-1 gap-1 rounded-md border border-white/[0.10] bg-white/[0.025] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] backdrop-blur-md sm:flex sm:w-auto sm:flex-wrap sm:rounded-full">
            {navLink('/admin', 'Dashboard', DashboardIcon)}
            {navLink('/admin/works', 'Works', BriefcaseIcon)}
            {navLink('/admin/experiences', 'Experiences', TimelineIcon)}
            {navLink('/admin/profile', 'Profile', UserIcon)}
          </div>

          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.035] px-4 py-2 text-sm font-bold text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] backdrop-blur-md transition-colors duration-150 hover:border-white/[0.18] hover:bg-white/[0.06] hover:text-white active:bg-white/[0.035]"
            href="/"
          >
            <ExternalLinkIcon />
            View site
          </Link>
        </nav>
      </header>

      {children}
    </main>
  );
}
