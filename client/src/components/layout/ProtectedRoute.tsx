import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { UserRole } from '@prep-scrapbook/shared';
import { useAuth } from '../../context/AuthContext';
import { PaperCard } from '../scrapbook/PaperCard';
import { PaperSkeleton } from '../scrapbook/PaperSkeleton';
import { Stamp } from '../scrapbook/Stamp';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, isLoading, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
        <PaperSkeleton lines={4} />
        <PaperSkeleton lines={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <PaperCard variant="kraft" tape="top" tapeColor="pink" className="p-6 text-center space-y-4">
          <Stamp variant="MUST">403 · Admin Only</Stamp>
          <h1 className="font-display text-4xl font-bold">Admin Access Required</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            You are signed in as <strong>{user.email}</strong> ({user.role}). Only an admin account
            can open this page.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-md bg-[#2a9d8f] text-white border border-[#2b2a33] text-sm font-medium"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
              }}
              className="px-4 py-2 rounded-md bg-[var(--paper)] border border-[var(--border-ink)] text-sm font-medium"
            >
              Switch Account
            </button>
          </div>
        </PaperCard>
      </div>
    );
  }

  return <>{children}</>;
}
