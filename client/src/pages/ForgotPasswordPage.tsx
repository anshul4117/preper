import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@prep-scrapbook/shared';
import { z } from 'zod';
import { apiFetch } from '../lib/api';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

type ForgotForm = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [submittedMsg, setSubmittedMsg] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotForm) => {
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: values,
        skipAuth: true,
      });
      setSubmittedMsg(res.message);
    } catch (err) {
      setError('root', { message: err instanceof Error ? err.message : 'Request failed' });
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <PaperCard variant="paper" tape="top" tapeColor="sky" className="p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <Stamp variant="INK">Recovery</Stamp>
          <h1 className="font-display text-4xl font-bold">Reset Password</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Enter your email. In dev mode, the one-time 30-minute reset link is printed in the
            server terminal.
          </p>
        </div>

        {submittedMsg ? (
          <div className="rounded-md border border-[#2a9d8f] bg-[#e3f5f1] dark:bg-[#173b36] p-4 text-sm space-y-2">
            <p>{submittedMsg}</p>
            <Link to="/login" className="inline-block font-semibold text-[#2a9d8f] underline">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {errors.root && (
              <p className="text-sm text-[#e4572e]">{errors.root.message}</p>
            )}
            <div>
              <label htmlFor="forgot-email" className="font-stamp text-xs uppercase block mb-1">
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                {...register('email')}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
              {errors.email && (
                <p className="text-xs text-[#e4572e] mt-1">{errors.email.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-md bg-[#2a9d8f] text-white border-2 border-[#2b2a33] font-medium shadow-[2px_3px_0px_#2b2a33]"
            >
              {isSubmitting ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}
      </PaperCard>
    </div>
  );
}
