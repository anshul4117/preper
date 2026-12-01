import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { AvatarBadge } from '../scrapbook/AvatarBadge';
import { SaveIndicatorState } from '../../hooks/useProgressTracker';
import { Stamp } from '../scrapbook/Stamp';

interface NavbarProps {
  saveState?: SaveIndicatorState;
}

export function Navbar({ saveState }: NavbarProps) {
  const { user, logout } = useAuth();
  const { resolved, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 rounded-md text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
      isActive
        ? 'bg-[var(--surface-card-alt)] border border-[var(--border-soft)] font-semibold text-[var(--ink)]'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-card-alt)]/50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[var(--paper)]/95 border-b-2 border-[var(--border-soft)] backdrop-blur-xs">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] rounded px-1"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#f2b134] border-[1.5px] border-[#2b2a33] text-[#2b2a33] font-display font-bold text-xl shadow-xs">
              P
            </span>
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
              Prep Scrapbook
            </span>
          </Link>

          {saveState === 'saving' && (
            <span className="font-stamp text-[11px] text-[var(--ink-muted)]">Saving...</span>
          )}
          {saveState === 'saved' && <Stamp variant="SAVED">Saved</Stamp>}
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Primary navigation">
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/track/trackB" className={navLinkClass}>
                CS, Backend &amp; AI
              </NavLink>
              <NavLink to="/track/trackA" className={navLinkClass}>
                DSA
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>
                Settings
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </>
          ) : (
            <>
              <NavLink to="/about-roadmap" className={navLinkClass}>
                Roadmap
              </NavLink>
              <NavLink to="/login" className={navLinkClass}>
                Log in
              </NavLink>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-md bg-[#e4572e] text-white border-[1.5px] border-[#2b2a33] text-sm font-medium shadow-[2px_2px_0px_#2b2a33] hover:translate-y-[-1px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
              >
                Start free
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolved === 'dark' ? 'cream light' : 'night dark'} mode`}
            title={resolved === 'dark' ? 'Switch to Cream Light Mode' : 'Switch to Night Scrapbook Dark Mode'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] hover:opacity-90 text-xs font-stamp focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
          >
            {resolved === 'dark' ? (
              <>
                <svg className="w-3.5 h-3.5 text-[#f2b134]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
                <span>Cream</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5 text-[#2b2a33]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
                <span>Night</span>
              </>
            )}
          </button>

          {user && (
            <div className="flex items-center gap-2 pl-1">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
                title={user.name}
              >
                <AvatarBadge avatar={user.profile.avatar} name={user.name} size="sm" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-2.5 py-1.5 rounded-md border border-[var(--border-soft)] text-xs font-stamp text-[var(--ink-muted)] hover:text-[#e4572e] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
              >
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
