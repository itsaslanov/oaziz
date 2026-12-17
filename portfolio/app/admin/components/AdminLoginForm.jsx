'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowRightIcon,
  ExternalLinkIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
} from './AdminActionIcons';
import { adminFetch, getSupabaseForAdmin } from './adminApi';
import useLockDarkTheme from './useLockDarkTheme';
import {
  adminAlert,
  adminButton,
  adminInput,
  adminPanel,
} from './adminStyles';

export default function AdminLoginForm() {
  useLockDarkTheme();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const supabase = getSupabaseForAdmin();
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError) {
        throw loginError;
      }

      await adminFetch('/api/admin/session');
      router.replace('/admin/works');
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative left-1/2 flex min-h-screen w-[min(900px,calc(100vw-32px))] -translate-x-1/2 items-center justify-center py-6 sm:w-[min(900px,calc(100vw-48px))] sm:py-10">
      <form
        onSubmit={handleSubmit}
        className={`w-full ${adminPanel}`}
      >
        <div className="grid md:grid-cols-[0.88fr_1.12fr]">
          <section className="border-b border-white/[0.075] bg-white/[0.025] px-4 py-5 md:border-b-0 md:border-r md:px-6 md:py-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.10] bg-white/[0.035] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <ShieldCheckIcon className="size-3.5" />
                Portfolio Admin Console
              </span>

              <div className="mt-8 flex items-center gap-3 sm:mt-10 sm:gap-4">
                <img
                  className="size-14 rounded-full border border-white/[0.12] bg-black/35 object-cover p-1 sm:size-16"
                  src="/user.png"
                  alt=""
                />
                <div className="min-w-0">
                  <h1 className="text-[1.65rem] font-bold leading-tight text-white sm:text-2xl">
                    Admin login
                  </h1>
                  <p className="mt-1 text-sm font-semibold text-neutral-500">
                    oaziz.cc control room
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <div className="border-b border-white/[0.075] px-4 py-5 sm:px-6">
              <h2 className="text-lg font-bold text-white">Secure access</h2>
              <p className="mt-1 text-sm font-semibold leading-6 text-neutral-500">
                Sign in with your database admin account.
              </p>
            </div>

            <div className="grid gap-4 px-4 py-5 sm:px-6">
              <label className="grid gap-2" htmlFor="admin-email">
                <span className="text-sm font-bold text-white">Email</span>
                <span className="relative">
                  <MailIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-600" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={`${adminInput} pl-10`}
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    autoFocus
                  />
                </span>
              </label>

              <label className="grid gap-2" htmlFor="admin-password">
                <span className="text-sm font-bold text-white">Password</span>
                <span className="relative">
                  <LockIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-600" />
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={`${adminInput} pl-10`}
                    autoComplete="current-password"
                    placeholder="Type your password"
                    required
                  />
                </span>
              </label>
            </div>

            {error && (
              <div className="border-t border-white/[0.06] px-4 py-4 sm:px-6">
                <p className={adminAlert.error}>{error}</p>
              </div>
            )}
          </section>
        </div>

        <div className="grid border-t border-white/[0.075] bg-black/25 md:grid-cols-[0.88fr_1.12fr]">
          <div className="border-b border-white/[0.075] px-4 py-4 md:border-b-0 md:border-r md:px-6">
            <p className="max-w-[280px] text-sm leading-6 text-neutral-500">
              Manage portfolio content with a verified admin session.
            </p>
          </div>
          <div className="flex flex-col items-stretch justify-between gap-2 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
            <Link href="/" className={`${adminButton.secondary} gap-2`}>
              <ExternalLinkIcon />
              <span>Back to site</span>
            </Link>
            <button
              type="submit"
              disabled={loading}
              className={`${adminButton.primary} min-w-28 gap-2`}
            >
              {loading ? (
                <span className="size-3.5 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin" />
              ) : (
                <ArrowRightIcon />
              )}
              <span>{loading ? 'Logging in...' : 'Login'}</span>
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
