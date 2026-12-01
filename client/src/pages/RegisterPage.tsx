import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { registerSchema } from '@prep-scrapbook/shared';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, apiUrl } from '../lib/api';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

type RegisterForm = z.infer<typeof registerSchema>;

export function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: 'Enter a password', color: 'var(--border-soft)' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: '#e4572e' };
  if (score === 2) return { score: 2, label: 'Fair', color: '#f2b134' };
  if (score === 3) return { score: 3, label: 'Good', color: '#4ea8de' };
  return { score: 4, label: 'Strong', color: '#2a9d8f' };
}

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const { data: authConfig } = useQuery<{ googleEnabled: boolean }>({
    queryKey: ['auth-config'],
    queryFn: () => apiFetch<{ googleEnabled: boolean }>('/api/auth/config', { skipAuth: true }),
    staleTime: 10 * 60 * 1000,
  });

  const {
    register,
    watch,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const passwordVal = watch('password', '');
  const strength = getPasswordStrength(passwordVal);

  const onSubmit = async (values: RegisterForm) => {
    try {
      await registerAccount(values.name, values.email, values.password);
      pushToast('success', 'Scrapbook created! Welcome aboard.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setError('root', { message });
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <PaperCard variant="paper" tape="top" tapeColor="mustard" className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <Stamp variant="MUST">Start Free</Stamp>
          <h1 className="font-display text-4xl font-bold">Create Your Scrapbook</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Permanent cloud storage for all your CS, Backend, AI, and DSA prep.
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
            <label htmlFor="reg-name" className="font-stamp text-xs uppercase tracking-wide block mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              {...register('name')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
            {errors.name && <p className="text-xs text-[#e4572e] mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="font-stamp text-xs uppercase tracking-wide block mb-1">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
            {errors.email && <p className="text-xs text-[#e4572e] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="font-stamp text-xs uppercase tracking-wide block mb-1">
              Password (min 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
            {/* Strength Meter */}
            <div className="mt-2 space-y-1">
              <div className="grid grid-cols-4 gap-1.5 h-1.5">
                {[1, 2, 3, 4].map((bar) => (
                  <div
                    key={bar}
                    className="rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        strength.score >= bar ? strength.color : 'var(--border-soft)',
                    }}
                  />
                ))}
              </div>
              <p className="font-stamp text-[11px] text-[var(--ink-muted)]">
                Strength: {strength.label}
              </p>
            </div>
            {errors.password && (
              <p className="text-xs text-[#e4572e] mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-md bg-[#e4572e] text-white border-2 border-[#2b2a33] font-medium text-base shadow-[2px_3px_0px_#2b2a33] disabled:opacity-60 hover:translate-y-[-1px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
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
          Already have an account?{' '}
          <Link to="/login" className="text-[#2a9d8f] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </PaperCard>
    </div>
  );
}
