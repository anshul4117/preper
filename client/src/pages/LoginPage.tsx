import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { loginSchema } from '@prep-scrapbook/shared';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, apiUrl } from '../lib/api';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const { data: authConfig } = useQuery<{ googleEnabled: boolean }>({
    queryKey: ['auth-config'],
    queryFn: () => apiFetch<{ googleEnabled: boolean }>('/api/auth/config', { skipAuth: true }),
    staleTime: 10 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      await login(values.email, values.password);
      pushToast('success', 'Welcome back to your Prep Scrapbook!');
      navigate(returnTo, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError('root', { message });
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <PaperCard variant="paper" tape="top" tapeColor="teal" className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <Stamp variant="TEAL">Welcome Back</Stamp>
          <h1 className="font-display text-4xl font-bold">Open Your Scrapbook</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Sign in to sync your roadmap ticks, notes, and streaks.
          </p>
        </div>

        {errors.root && (
          <div
            role="alert"
            className="rounded-md border border-[#e4572e] bg-[#fdeae4] dark:bg-[#491d14] px-3.5 py-2.5 text-sm text-[#8a260a] dark:text-[#ffb49f]"
          >
            {errors.root.message}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="font-stamp text-xs uppercase tracking-wide block mb-1">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
            {errors.email && <p className="text-xs text-[#e4572e] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="login-password" className="font-stamp text-xs uppercase tracking-wide">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#2a9d8f] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2a9d8f] rounded"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
            {errors.password && (
              <p className="text-xs text-[#e4572e] mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-md bg-[#e4572e] text-white border-2 border-[#2b2a33] font-medium text-base shadow-[2px_3px_0px_#2b2a33] disabled:opacity-60 hover:translate-y-[-1px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {authConfig?.googleEnabled && (
          <div className="pt-2 border-t border-dashed border-[var(--border-soft)]">
            <a
              href={apiUrl('/api/auth/google')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md border-2 border-[var(--border-ink)] bg-[var(--surface-card-alt)] hover:opacity-90 text-sm font-medium"
            >
              Continue with Google
            </a>
          </div>
        )}

        <p className="text-sm text-center text-[var(--ink-muted)]">
          New here?{' '}
          <Link to="/register" className="text-[#e4572e] font-semibold hover:underline">
            Create a free account
          </Link>
        </p>
      </PaperCard>
    </div>
  );
}
