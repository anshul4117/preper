import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  PublicUser,
  SCRAPBOOK_AVATARS,
  profileUpdateSchema,
} from '@prep-scrapbook/shared';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';
import { AvatarBadge } from '../components/scrapbook/AvatarBadge';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';
import { StickyNote } from '../components/scrapbook/StickyNote';

type ProfileForm = z.infer<typeof profileUpdateSchema>;

const TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
];

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [companyInput, setCompanyInput] = useState('');
  const [companies, setCompanies] = useState<string[]>(user?.profile.targetCompanies ?? []);
  const [avatarVal, setAvatarVal] = useState<string>(user?.profile.avatar ?? 'sticker:notebook');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name ?? '',
      college: user?.profile.college ?? '',
      graduationYear: user?.profile.graduationYear ?? 2027,
      targetRole: user?.profile.targetRole ?? 'SWE',
      companyType: user?.profile.companyType ?? 'Product',
      interviewDate: user?.profile.interviewDate ?? '',
      dailyGoalHours: user?.profile.dailyGoalHours ?? 4,
      timezone: user?.profile.timezone ?? 'Asia/Kolkata',
      bio: user?.profile.bio ?? '',
    },
  });

  const interviewDateVal = watch('interviewDate');
  const countdownDays = (() => {
    if (!interviewDateVal) return null;
    const dt = new Date(`${interviewDateVal}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((dt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  })();

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200 * 1024) {
      pushToast('error', 'Image must be 200 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarVal(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const addCompany = () => {
    const clean = companyInput.trim();
    if (!clean || companies.includes(clean) || companies.length >= 20) return;
    setCompanies([...companies, clean]);
    setCompanyInput('');
  };

  const removeCompany = (name: string) => {
    setCompanies(companies.filter((c) => c !== name));
  };

  const onSubmit = async (values: ProfileForm) => {
    try {
      const payload = {
        ...values,
        avatar: avatarVal,
        targetCompanies: companies,
        graduationYear: values.graduationYear ? Number(values.graduationYear) : null,
        interviewDate: values.interviewDate ? values.interviewDate : null,
        dailyGoalHours: values.dailyGoalHours ? Number(values.dailyGoalHours) : 4,
      };
      const res = await apiFetch<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: payload,
      });
      setUser(res.user);
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      pushToast('success', 'Profile saved!');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save profile');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AvatarBadge avatar={avatarVal} name={user?.name} size="lg" />
          <div>
            <Stamp variant="TEAL">Student Profile</Stamp>
            <h1 className="font-display text-4xl font-bold mt-1">{user?.name}</h1>
            <p className="font-stamp text-xs text-[var(--ink-muted)]">{user?.email}</p>
          </div>
        </div>

        {countdownDays !== null && (
          <StickyNote color="pink" rotate="-rotate-2" taped={false} className="py-2 px-3.5">
            <span className="font-stamp text-xs">
              {countdownDays > 0
                ? `${countdownDays} days to placement`
                : countdownDays === 0
                  ? 'Placement day is today!'
                  : `${Math.abs(countdownDays)} days past target`}
            </span>
          </StickyNote>
        )}
      </div>

      <PaperCard variant="paper" tape="top" tapeColor="mustard" className="p-5 sm:p-7">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Avatar picker + upload */}
          <div className="space-y-2">
            <span className="font-stamp text-xs uppercase tracking-wide block">
              Scrapbook Sticker Avatar (or upload up to 200 KB)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {SCRAPBOOK_AVATARS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setAvatarVal(st.id)}
                  title={st.label}
                  className={`p-1 rounded-full transition-transform ${
                    avatarVal === st.id
                      ? 'ring-2 ring-[#e4572e] scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <AvatarBadge avatar={st.id} name={st.label} size="md" />
                </button>
              ))}

              <label className="px-3 py-1.5 rounded-md border border-[var(--border-soft)] bg-[var(--surface-card-alt)] text-xs font-stamp cursor-pointer hover:border-[var(--border-ink)]">
                Upload image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="font-stamp text-xs uppercase block mb-1">
                Name
              </label>
              <input
                id="prof-name"
                type="text"
                {...register('name')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
              {errors.name && <p className="text-xs text-[#e4572e] mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="prof-college" className="font-stamp text-xs uppercase block mb-1">
                College
              </label>
              <input
                id="prof-college"
                type="text"
                placeholder="e.g. NIT / IIIT / State Univ"
                {...register('college')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-grad" className="font-stamp text-xs uppercase block mb-1">
                Graduation Year
              </label>
              <input
                id="prof-grad"
                type="number"
                {...register('graduationYear', { valueAsNumber: true })}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-role" className="font-stamp text-xs uppercase block mb-1">
                Target Role
              </label>
              <select
                id="prof-role"
                {...register('targetRole')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              >
                <option value="SWE">SWE</option>
                <option value="Backend">Backend</option>
                <option value="Full-Stack">Full-Stack</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-ctype" className="font-stamp text-xs uppercase block mb-1">
                Preferred Company Type
              </label>
              <select
                id="prof-ctype"
                {...register('companyType')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              >
                <option value="Product">Product</option>
                <option value="Startup">Startup</option>
                <option value="Service">Service</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-date" className="font-stamp text-xs uppercase block mb-1">
                Interview / Placement Date
              </label>
              <input
                id="prof-date"
                type="date"
                {...register('interviewDate')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-hours" className="font-stamp text-xs uppercase block mb-1">
                Daily Study Goal (hours)
              </label>
              <input
                id="prof-hours"
                type="number"
                step="0.5"
                min="0.5"
                max="16"
                {...register('dailyGoalHours', { valueAsNumber: true })}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-tz" className="font-stamp text-xs uppercase block mb-1">
                Timezone
              </label>
              <select
                id="prof-tz"
                {...register('timezone')}
                className="w-full px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Target Companies Chips */}
          <div className="space-y-2">
            <label htmlFor="prof-company-input" className="font-stamp text-xs uppercase block">
              Target Companies
            </label>
            <div className="flex gap-2">
              <input
                id="prof-company-input"
                type="text"
                value={companyInput}
                onChange={(e) => setCompanyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCompany();
                  }
                }}
                placeholder="Add a company (e.g. Atlassian) and press Enter"
                className="flex-1 px-3 py-2 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
              />
              <button
                type="button"
                onClick={addCompany}
                className="px-4 py-2 rounded border border-[var(--border-ink)] bg-[var(--surface-card-alt)] font-stamp text-xs"
              >
                Add
              </button>
            </div>
            {companies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {companies.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fef3c7] dark:bg-[#3a3118] border border-[#e6c970] text-xs font-medium text-[#3c2f0c] dark:text-[#fbeaa9]"
                  >
                    {c}
                    <button
                      type="button"
                      onClick={() => removeCompany(c)}
                      aria-label={`Remove ${c}`}
                      className="hover:text-[#e4572e]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Bio */}
          <div>
            <label htmlFor="prof-bio" className="font-stamp text-xs uppercase block mb-1">
              Short Bio / Prep Goal
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              {...register('bio')}
              placeholder="Final-year CS student targeting backend & full-stack roles..."
              className="w-full px-3 py-1.5 rounded border border-[var(--border-soft)] ruled-textarea focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-md bg-[#2a9d8f] text-white border-2 border-[#2b2a33] font-medium shadow-[2px_3px_0px_#2b2a33] disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </PaperCard>
    </div>
  );
}
