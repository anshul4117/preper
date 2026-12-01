import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  changePasswordSchema,
  PublicUser,
  ThemePreference,
} from '@prep-scrapbook/shared';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../hooks/useTheme';
import { apiFetch } from '../lib/api';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

type PasswordForm = z.infer<typeof changePasswordSchema>;

export function SettingsPage() {
  const { user, setUser, logoutAll } = useAuth();
  const { theme, setTheme } = useTheme();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const importInputRef = useRef<HTMLInputElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(changePasswordSchema),
  });

  const handleThemeChange = async (next: ThemePreference) => {
    setTheme(next);
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: { theme: next },
      });
      setUser(res.user);
      pushToast('success', `Theme switched to ${next}`);
    } catch {
      // local preference still saved
    }
  };

  const onChangePassword = async (values: PasswordForm) => {
    try {
      await apiFetch('/api/profile/password', {
        method: 'POST',
        body: values,
      });
      reset();
      pushToast('success', 'Password changed! Other devices signed out.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not change password');
    }
  };

  const handleExport = async () => {
    try {
      const data = await apiFetch<Record<string, unknown>>('/api/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prep-scrapbook-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('success', 'Data exported to JSON.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Export failed');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await apiFetch<{ ok: boolean; importedItems: number }>('/api/profile/import', {
        method: 'POST',
        body: json,
      });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast('success', `Imported ${res.importedItems} completed topics!`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Invalid JSON backup file');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    pushToast('info', 'Logged out from all devices.');
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    try {
      await apiFetch('/api/profile', { method: 'DELETE' });
      deleteDialogRef.current?.close();
      await logoutAll();
      pushToast('info', 'Your account and all data have been deleted.');
      navigate('/');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to delete account');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <Stamp variant="INK">Account &amp; Backup</Stamp>
        <h1 className="font-display text-4xl font-bold mt-1">Settings</h1>
        <p className="text-[var(--ink-muted)] text-sm">
          Signed in as {user?.email} ({user?.role})
        </p>
      </div>

      {/* Theme */}
      <PaperCard variant="paper" className="p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold">Scrapbook Theme</h2>
        <div className="flex flex-wrap gap-2">
          {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleThemeChange(opt)}
              aria-pressed={theme === opt}
              className={`px-4 py-2 rounded-md border font-stamp text-xs uppercase transition-colors ${
                theme === opt
                  ? 'bg-[#2b2a33] text-[#fbf5e6] border-[#2b2a33] dark:bg-[#f4f1ea] dark:text-[#1b2236]'
                  : 'bg-[var(--surface-card-alt)] border-[var(--border-soft)]'
              }`}
            >
              {opt === 'light' ? 'Day Paper' : opt === 'dark' ? 'Night Scrapbook' : 'Follow System'}
            </button>
          ))}
        </div>
      </PaperCard>

      {/* Change Password */}
      <PaperCard variant="paper" className="p-5 space-y-4">
        <h2 className="font-display text-2xl font-bold">Change Password</h2>
        <form onSubmit={handleSubmit(onChangePassword)} className="space-y-3 max-w-md">
          <div>
            <label htmlFor="curr-pw" className="font-stamp text-xs uppercase block mb-1">
              Current Password
            </label>
            <input
              id="curr-pw"
              type="password"
              {...register('currentPassword')}
              className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)]"
            />
            {errors.currentPassword && (
              <p className="text-xs text-[#e4572e] mt-1">{errors.currentPassword.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="next-pw" className="font-stamp text-xs uppercase block mb-1">
              New Password (min 8 chars)
            </label>
            <input
              id="next-pw"
              type="password"
              {...register('newPassword')}
              className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)]"
            />
            {errors.newPassword && (
              <p className="text-xs text-[#e4572e] mt-1">{errors.newPassword.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-md bg-[#2a9d8f] text-white border-[1.5px] border-[#2b2a33] text-sm font-medium shadow-[2px_2px_0px_#2b2a33]"
          >
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </PaperCard>

      {/* Export / Import */}
      <PaperCard variant="paper" className="p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold">Export &amp; Import Backup</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Download your full MongoDB progress as JSON or restore a previous export.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-md bg-[var(--surface-card-alt)] border border-[var(--border-ink)] font-stamp text-xs uppercase"
          >
            Export Data (JSON)
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="px-4 py-2 rounded-md bg-[var(--surface-card-alt)] border border-[var(--border-ink)] font-stamp text-xs uppercase"
          >
            Import JSON Backup
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImport}
          />
        </div>
      </PaperCard>

      {/* Security & Danger Zone */}
      <PaperCard variant="kraft" className="p-5 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#a72c0e] dark:text-[#ffb49f]">
          Sessions &amp; Account Deletion
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleLogoutAll}
            className="px-4 py-2 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--paper)] font-stamp text-xs uppercase"
          >
            Logout from all devices
          </button>
          <button
            type="button"
            onClick={() => deleteDialogRef.current?.showModal()}
            className="px-4 py-2 rounded-md bg-[#e4572e] text-white border-[1.5px] border-[#2b2a33] font-stamp text-xs uppercase shadow-[2px_2px_0px_#2b2a33]"
          >
            Delete Account
          </button>
        </div>
      </PaperCard>

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="del-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto p-0 bg-transparent max-w-sm w-[calc(100%-2rem)]"
      >
        <PaperCard variant="paper" tape="top" tapeColor="pink" className="p-6 space-y-4">
          <h1 id="del-title" className="font-display text-3xl font-bold text-[#e4572e]">
            Delete your account?
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            This permanently deletes your account, progress, notes, streaks, and sessions from
            MongoDB. This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => deleteDialogRef.current?.close()}
              className="px-4 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded bg-[#e4572e] text-white border border-[#2b2a33] text-sm font-medium"
            >
              Delete Forever
            </button>
          </div>
        </PaperCard>
      </dialog>
    </div>
  );
}
