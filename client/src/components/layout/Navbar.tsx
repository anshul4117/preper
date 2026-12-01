import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  const openDrawer = useCallback(async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    if (!drawer.open) {
      drawer.showModal();
    }

    if (!CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
      await new Promise<void>((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      );
    }

    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, []);

  const closeDrawer = useCallback(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer?.open) return;

    if (!scroller) {
      drawer.close();
      setMenuOpen(false);
      return;
    }
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, []);

  // Track drawer visibility via IntersectionObserver + fallback backdrop opacity
  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(1, window.innerWidth);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setMenuOpen(false);
        } else if (entry.intersectionRatio >= 0.99) {
          setMenuOpen(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.99] }
    );
    observer.observe(sheet);

    const onScroll = () => {
      if (!CSS.supports('animation-timeline: scroll()') && sheet.offsetWidth > 0) {
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      }
    };
    if (!CSS.supports('animation-timeline: scroll()')) {
      scroller.addEventListener('scroll', onScroll, { passive: true });
    }

    const onCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        closeDrawer();
      }
    };
    drawer.addEventListener('cancel', onCancel);

    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      drawer.removeEventListener('cancel', onCancel);
    };
  }, [closeDrawer]);

  // Close drawer automatically on route navigation
  useEffect(() => {
    if (drawerRef.current?.open) {
      closeDrawer();
    }
  }, [location.pathname, closeDrawer]);

  const handleLogout = async () => {
    closeDrawer();
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 rounded-md text-sm transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
      isActive
        ? 'bg-[var(--surface-card-alt)] border border-[var(--border-soft)] font-semibold text-[var(--ink)]'
        : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-card-alt)]/50'
    }`;

  const drawerLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between px-3.5 py-2.5 rounded-md text-base border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
      isActive
        ? 'bg-[var(--surface-card-alt)] border-[var(--border-ink)] font-semibold text-[var(--ink)] shadow-[2px_2px_0px_rgba(43,42,51,0.12)]'
        : 'border-transparent text-[var(--ink)] hover:bg-[var(--surface-card-alt)]/70'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--paper)]/95 border-b-2 border-[var(--border-soft)] backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          {/* Left: Brand + Save stamp */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] rounded px-1"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-md bg-[#f2b134] border-[1.5px] border-[#2b2a33] text-[#2b2a33] font-display font-bold text-xl shadow-xs">
                P
              </span>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink)] truncate">
                Prep Scrapbook
              </span>
            </Link>

            {saveState === 'saving' && (
              <span className="font-stamp text-[11px] text-[var(--ink-muted)]">Saving...</span>
            )}
            {saveState === 'saved' && <Stamp variant="SAVED">Saved</Stamp>}
          </div>

          {/* Desktop Navigation (>= md) */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary navigation">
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
                  className="px-3 py-1.5 rounded-md bg-[#e4572e] text-white border-[1.5px] border-[#2b2a33] text-sm font-medium shadow-[2px_2px_0px_#2b2a33] hover:translate-y-[-1px] transition-transform whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
                >
                  Start free
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolved === 'dark' ? 'cream light' : 'night dark'} mode`}
              title={
                resolved === 'dark'
                  ? 'Switch to Cream Light Mode'
                  : 'Switch to Night Scrapbook Dark Mode'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] hover:opacity-90 text-xs font-stamp whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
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
                  className="px-2.5 py-1.5 rounded-md border border-[var(--border-soft)] text-xs font-stamp text-[var(--ink-muted)] hover:text-[#e4572e] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
                >
                  Logout
                </button>
              </div>
            )}
          </nav>

          {/* Mobile Controls (< md): Compact theme toggle + Avatar + 3-line Hamburger button */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolved === 'dark' ? 'cream light' : 'night dark'} mode`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] text-xs font-stamp focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
            >
              {resolved === 'dark' ? (
                <svg className="w-4 h-4 text-[#f2b134]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-[#2b2a33]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
              <span>{resolved === 'dark' ? 'Cream' : 'Night'}</span>
            </button>

            {user && (
              <Link
                to="/profile"
                aria-label={`${user.name} profile`}
                className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
              >
                <AvatarBadge avatar={user.profile.avatar} name={user.name} size="sm" />
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="p-2 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] text-[var(--ink)] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
            >
              {/* Three-line hamburger icon */}
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Native <dialog> Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Mobile navigation menu"
        className="Drawer"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <nav ref={sheetRef} className="Drawer-sheet p-4 gap-4" aria-label="Mobile navigation">
            {/* Drawer Header with Cross (X) close button */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--border-soft)]">
              <Link
                to="/"
                onClick={closeDrawer}
                className="flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] rounded"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#f2b134] border-[1.5px] border-[#2b2a33] text-[#2b2a33] font-display font-bold text-xl">
                  P
                </span>
                <span className="font-display text-2xl font-bold text-[var(--ink)]">
                  Prep Scrapbook
                </span>
              </Link>

              <button
                type="button"
                autoFocus
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="p-2 rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] text-[var(--ink)] hover:text-[#e4572e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
              >
                {/* Cross (X) close icon */}
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </svg>
              </button>
            </div>

            {/* Drawer Links */}
            <div className="flex flex-col gap-1.5 overflow-y-auto">
              {user ? (
                <>
                  <div className="flex items-center gap-3 p-3 mb-2 rounded-md bg-[var(--surface-card-alt)] border border-[var(--border-soft)]">
                    <AvatarBadge avatar={user.profile.avatar} name={user.name} size="md" />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-bold leading-none truncate">
                        {user.name}
                      </p>
                      <p className="font-stamp text-[11px] text-[var(--ink-muted)] truncate mt-1">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <NavLink to="/dashboard" className={drawerLinkClass}>
                    <span>Dashboard</span>
                  </NavLink>
                  <NavLink to="/track/trackB" className={drawerLinkClass}>
                    <span>CS, Backend &amp; AI</span>
                  </NavLink>
                  <NavLink to="/track/trackA" className={drawerLinkClass}>
                    <span>DSA</span>
                  </NavLink>
                  <NavLink to="/profile" className={drawerLinkClass}>
                    <span>Profile</span>
                  </NavLink>
                  <NavLink to="/settings" className={drawerLinkClass}>
                    <span>Settings</span>
                  </NavLink>
                  {user.role === 'admin' && (
                    <NavLink to="/admin" className={drawerLinkClass}>
                      <span>Admin</span>
                    </NavLink>
                  )}
                </>
              ) : (
                <>
                  <NavLink to="/" end className={drawerLinkClass}>
                    <span>Home</span>
                  </NavLink>
                  <NavLink to="/about-roadmap" className={drawerLinkClass}>
                    <span>Roadmap</span>
                  </NavLink>
                  <NavLink to="/login" className={drawerLinkClass}>
                    <span>Log in</span>
                  </NavLink>
                  <Link
                    to="/register"
                    onClick={closeDrawer}
                    className="mt-2 px-4 py-2.5 rounded-md bg-[#e4572e] text-white border-[1.5px] border-[#2b2a33] text-center text-base font-medium shadow-[2px_3px_0px_#2b2a33]"
                  >
                    Start free
                  </Link>
                </>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="pt-3 border-t-2 border-dashed border-[var(--border-soft)] flex flex-col gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full py-2 px-3 rounded-md border border-[var(--border-ink)] bg-[var(--surface-card-alt)] font-stamp text-xs uppercase text-center"
              >
                Switch to {resolved === 'dark' ? 'Cream Light Mode' : 'Night Scrapbook Dark Mode'}
              </button>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2 px-3 rounded-md border border-[#e4572e] text-[#e4572e] font-stamp text-xs uppercase text-center"
                >
                  Logout
                </button>
              )}
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}
