import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { passwordSchema } from '@prep-scrapbook/shared';
import { z } from 'zod';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';
import { getPasswordStrength } from './RegisterPage';

const formSchema = z.object({ password: passwordSchema });
type ResetForm = z.infer<typeof formSchema>;

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [done, setDone] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({
    resolver: zodResolver(formSchema),
  });

  const strength = getPasswordStrength(watch('password', ''));

  const onSubmit = async (values: ResetForm) => {
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password: values.password },
        skipAuth: true,
      });
      setDone(true);
      pushToast('success', 'Password reset! Please log in with your new password.');
      setTimeout(() => navigate('/login'), 1400);
    } catch (err) {
      setError('root', { message: err instanceof Error ? err.message : 'Reset failed' });
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <PaperCard variant="paper" tape="top" tapeColor="pink" className="p-6 sm:p-8 space-y-5">
        <Stamp variant="NEW">New Password</Stamp>
        <h1 className="font-display text-4xl font-bold">Choose a New Password</h1>

        {done ? (
          <p className="text-sm text-[#2a9d8f] font-semibold">
            Password updated! Redirecting to <Link to="/login" className="underline">login</Link>...
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {errors.root && <p className="text-sm text-[#e4572e]">{errors.root.message}</p>}
            <div>
              <label htmlFor="new-pw" className="font-stamp text-xs uppercase block mb-1">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                {...register('password')}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
              <p className="font-stamp text-[11px] text-[var(--ink-muted)] mt-1">
                Strength: {strength.label}
              </p>
              {errors.password && (
                <p className="text-xs text-[#e4572e] mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-md bg-[#e4572e] text-white border-2 border-[#2b2a33] font-medium shadow-[2px_3px_0px_#2b2a33]"
            >
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </PaperCard>
    </div>
  );
}
