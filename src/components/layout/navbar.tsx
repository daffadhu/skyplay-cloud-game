'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Crown, List, MagnifyingGlass, Moon, ShieldCheck, Sun, UserCircle, X } from '@phosphor-icons/react';
import { useTheme } from '../../context/theme.context';
import { useAccount } from '../../context/account.context';
import { QuickSearchModal } from '../ui/quick.search.modal';

interface NavItem {
    to: string;
    label: string;
}

const NAV_ITEMS: NavItem[] = [
    { to: '/', label: 'Home' },
    { to: '/games', label: 'Games' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/about', label: 'About' },
    { to: '/support', label: 'Support' },
];

export function Navbar() {
    const { theme, toggleTheme } = useTheme();
    const { user, subscription } = useAccount();
    const pathname = usePathname() ?? '/';
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [hoveredPath, setHoveredPath] = useState<string | undefined>(undefined);
    const [scrolled, setScrolled] = useState(false);

    const handleCloseSearch = useCallback(() => {
        setSearchOpen(false);
    }, []);

    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 260,
        damping: 32,
        restDelta: 0.001,
    });

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    useEffect(() => {
        function handleScroll(): void {
            setScrolled(window.scrollY > 12);
        }
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        function handleShortcut(event: KeyboardEvent): void {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        }
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, []);

    useEffect(() => {
        if (!mobileOpen) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                setMobileOpen(false);
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileOpen]);

    const headerBg = theme === 'dark'
        ? (scrolled ? 'rgba(5, 8, 17, 0.94)' : 'rgba(5, 8, 17, 0.82)')
        : (scrolled ? 'rgba(241, 246, 251, 0.96)' : 'rgba(241, 246, 251, 0.88)');

    return (
        <header
            className="sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200"
            style={{
                backgroundColor: headerBg,
                borderColor: scrolled ? 'var(--sp-border-strong)' : 'var(--sp-border)',
                boxShadow: scrolled
                    ? (theme === 'dark' ? '0 8px 24px rgba(0, 0, 0, 0.36)' : '0 8px 24px rgba(11, 19, 36, 0.08)')
                    : 'none',
            }}
        >
            <div className="mx-auto flex h-18 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
                <Link
                    href="/"
                    className="group flex min-h-11 items-center gap-3 transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2"
                    aria-label="SkyPlay Cloud Home"
                >
                    <span
                        className="chamfer-sm flex h-9 w-9 items-center justify-center font-display text-sm font-bold transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-105"
                        style={{ backgroundColor: 'var(--sp-accent)', color: 'var(--sp-accent-ink)' }}
                        aria-hidden="true"
                    >
                        SP
                    </span>
                    <span className="font-display text-sm tracking-wider transition-colors duration-150 sm:text-lg" style={{ color: 'var(--sp-text)' }}>
                        SKYPLAY
                        <span
                            className="hidden transition-opacity duration-150 group-hover:opacity-80 sm:inline"
                            style={{ color: 'var(--sp-accent)' }}
                        >
                            //CLOUD
                        </span>
                    </span>
                </Link>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-1 lg:flex"
                    onMouseLeave={() => setHoveredPath(undefined)}
                >
                    {NAV_ITEMS.map((item) => {
                        const isActive =
                            item.to === '/'
                                ? pathname === '/'
                                : pathname.startsWith(item.to);
                        const isHovered = hoveredPath === item.to;

                        return (
                            <Link
                                key={item.to}
                                href={item.to}
                                onMouseEnter={() => setHoveredPath(item.to)}
                                onFocus={() => setHoveredPath(item.to)}
                                onBlur={() => setHoveredPath(undefined)}
                                className="relative flex min-h-11 items-center px-4 font-mono-tech text-xs font-semibold uppercase tracking-widest transition-colors duration-150 active:scale-[0.98]"
                                style={{
                                    color: isActive
                                        ? 'var(--sp-accent)'
                                        : (isHovered ? 'var(--sp-text)' : 'var(--sp-text-muted)'),
                                }}
                            >
                                {isHovered && (
                                    <motion.span
                                        layoutId="navbar-hover-pill"
                                        className="chamfer-sm pointer-events-none absolute inset-x-1 inset-y-1.5 border"
                                        style={{
                                            backgroundColor: 'var(--sp-accent-surface)',
                                            borderColor: 'var(--sp-border)',
                                        }}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                        aria-hidden="true"
                                    />
                                )}
                                <span className="relative z-10">{item.label}</span>
                                {isActive && (
                                    <motion.span
                                        layoutId="navbar-active-bar"
                                        className="absolute right-3 bottom-1 left-3 z-10 h-0.5"
                                        style={{ backgroundColor: 'var(--sp-accent)' }}
                                        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                                        aria-hidden="true"
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="hidden items-center gap-3 lg:flex">
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="sp-surface sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        aria-label="Quick search games (Ctrl+K)"
                        title="Search games (Ctrl+K)"
                    >
                        <MagnifyingGlass size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="sp-surface sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                        title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                                key={theme}
                                initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                                className="flex items-center justify-center"
                            >
                                {theme === 'dark' ? (
                                    <Sun size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                ) : (
                                    <Moon size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                )}
                            </motion.span>
                        </AnimatePresence>
                    </button>

                    {user?.role === 'ADMIN' && (
                        <Link
                            href="/admin"
                            className="sp-btn-outline chamfer-sm flex min-h-11 items-center gap-2 px-4 text-xs"
                            style={{ borderColor: 'var(--sp-accent)', color: 'var(--sp-accent)' }}
                        >
                            <ShieldCheck size={17} weight="bold" aria-hidden="true" />
                            <span>Admin</span>
                        </Link>
                    )}

                    {user ? (
                        <Link
                            href="/dashboard"
                            className="sp-btn-outline chamfer-sm flex min-h-11 items-center gap-2 px-4 text-xs"
                        >
                            <UserCircle size={18} weight="bold" aria-hidden="true" />
                            <span>{user.name}</span>
                        </Link>
                    ) : (
                        <Link
                            href="/login"
                            className="sp-btn-outline chamfer-sm flex min-h-11 items-center px-4 text-xs"
                        >
                            Sign In
                        </Link>
                    )}

                    {subscription ? (
                        <Link
                            href="/pricing"
                            className="sp-btn-primary chamfer-sm flex min-h-11 items-center gap-2 px-4 text-xs"
                            title={`${subscription.planName} · ${subscription.remainingDays} hari tersisa`}
                        >
                            <Crown size={15} weight="bold" aria-hidden="true" />
                            <span>Premium · {subscription.remainingDays}d</span>
                        </Link>
                    ) : (
                        <Link
                            href="/pricing"
                            className="sp-btn-primary chamfer-sm flex min-h-11 items-center px-5 text-xs"
                        >
                            Choose Plan
                        </Link>
                    )}
                </div>

                <div className="flex items-center gap-2 lg:hidden">
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="sp-surface sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        aria-label="Quick search games"
                    >
                        <MagnifyingGlass size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="sp-surface sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                                key={theme}
                                initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                                className="flex items-center justify-center"
                            >
                                {theme === 'dark' ? (
                                    <Sun size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                ) : (
                                    <Moon size={18} weight="bold" style={{ color: 'var(--sp-accent)' }} aria-hidden="true" />
                                )}
                            </motion.span>
                        </AnimatePresence>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        className="sp-surface sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={mobileOpen}
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                                key={mobileOpen ? 'close' : 'open'}
                                initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                                transition={{ duration: 0.14, ease: 'easeOut' }}
                                className="flex items-center justify-center"
                            >
                                {mobileOpen ? (
                                    <X size={20} weight="bold" style={{ color: 'var(--sp-text)' }} aria-hidden="true" />
                                ) : (
                                    <List size={20} weight="bold" style={{ color: 'var(--sp-text)' }} aria-hidden="true" />
                                )}
                            </motion.span>
                        </AnimatePresence>
                    </button>
                </div>
            </div>

            <motion.div
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left"
                style={{
                    scaleX,
                    backgroundColor: 'var(--sp-accent)',
                    opacity: scrolled ? 0.9 : 0,
                }}
                aria-hidden="true"
            />

            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="border-t px-4 py-5 lg:hidden"
                        style={{
                            backgroundColor: 'var(--sp-bg-elevated)',
                            borderColor: 'var(--sp-border)',
                        }}
                    >
                        <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                            {NAV_ITEMS.map((item, index) => {
                                const isActive =
                                    item.to === '/'
                                        ? pathname === '/'
                                        : pathname.startsWith(item.to);
                                return (
                                    <motion.div
                                        key={item.to}
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.16, delay: index * 0.03, ease: 'easeOut' }}
                                    >
                                        <Link
                                            href={item.to}
                                            className="sp-mobile-nav-link chamfer-sm flex min-h-11 items-center justify-between px-3 font-mono-tech text-sm font-semibold uppercase tracking-wider transition-colors duration-150"
                                            style={{
                                                color: isActive ? 'var(--sp-accent)' : 'var(--sp-text)',
                                                backgroundColor: isActive ? 'var(--sp-accent-surface)' : undefined,
                                            }}
                                        >
                                            <span>{item.label}</span>
                                            {isActive && (
                                                <span
                                                    className="h-1.5 w-1.5"
                                                    style={{ backgroundColor: 'var(--sp-accent)' }}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </Link>
                                    </motion.div>
                                );
                            })}
                        </nav>
                        <div className="mt-4 flex flex-col gap-3 border-t pt-4" style={{ borderColor: 'var(--sp-border)' }}>
                            {user?.role === 'ADMIN' && (
                                <Link
                                    href="/admin"
                                    className="sp-btn-outline chamfer-sm flex min-h-11 items-center justify-center gap-2 px-4 text-xs"
                                    style={{ borderColor: 'var(--sp-accent)', color: 'var(--sp-accent)' }}
                                >
                                    <ShieldCheck size={16} weight="bold" aria-hidden="true" />
                                    <span>Admin Panel</span>
                                </Link>
                            )}
                            <Link
                                href={user ? '/dashboard' : '/login'}
                                className="sp-btn-outline chamfer-sm flex min-h-11 items-center justify-center px-4 text-xs"
                            >
                                {user ? `Account: ${user.name}` : 'Sign In / Sign Up'}
                            </Link>
                            <Link
                                href="/pricing"
                                className="sp-btn-primary chamfer-sm flex min-h-11 items-center justify-center gap-2 px-4 text-xs"
                            >
                                {subscription && <Crown size={15} weight="bold" aria-hidden="true" />}
                                <span>
                                    {subscription
                                        ? `Premium Aktif · ${subscription.remainingDays} Hari (Perpanjang)`
                                        : 'View Pricing Plans'}
                                </span>
                            </Link>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <QuickSearchModal open={searchOpen} onClose={handleCloseSearch} />
        </header>
    );
}
