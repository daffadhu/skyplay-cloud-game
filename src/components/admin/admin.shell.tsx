'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    ArrowLeft,
    CaretDoubleLeft,
    CaretDoubleRight,
    ChatText,
    CreditCard,
    Crown,
    GameController,
    List,
    Moon,
    Package,
    ShieldCheck,
    SquaresFour,
    Sun,
    Users,
    X,
    type Icon,
} from '@phosphor-icons/react';
import { useTheme } from '@/context/theme.context';
import { ADMIN_SPRING } from '@/components/admin/admin.primitives';

interface AdminShellProps {
    adminName: string;
    adminEmail: string;
    children: ReactNode;
}

interface AdminNavItem {
    href: string;
    label: string;
    icon: Icon;
    exact: boolean;
}

interface AdminNavGroup {
    label: string;
    items: readonly AdminNavItem[];
}

const NAV_GROUPS: readonly AdminNavGroup[] = [
    {
        label: 'Operasional',
        items: [
            { href: '/admin', label: 'Overview', icon: SquaresFour, exact: true },
            { href: '/admin/transactions', label: 'Transaksi', icon: CreditCard, exact: false },
            { href: '/admin/tickets', label: 'Support Tickets', icon: ChatText, exact: false },
        ],
    },
    {
        label: 'Pengguna & Paket',
        items: [
            { href: '/admin/subscriptions', label: 'Subscription', icon: Crown, exact: false },
            { href: '/admin/users', label: 'Users', icon: Users, exact: false },
            { href: '/admin/plans', label: 'Plans', icon: Package, exact: false },
            { href: '/admin/games', label: 'Katalog Game', icon: GameController, exact: false },
        ],
    },
    {
        label: 'Sistem',
        items: [
            { href: '/admin/audit-logs', label: 'Audit Log', icon: ShieldCheck, exact: false },
        ],
    },
];

const ALL_NAV_ITEMS: readonly AdminNavItem[] = NAV_GROUPS.flatMap((group) => [...group.items]);

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
        return 'AD';
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShell({ adminName, adminEmail, children }: AdminShellProps) {
    const pathname = usePathname();
    const { theme, toggleTheme } = useTheme();
    const prefersReducedMotion = useReducedMotion();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

    function isActive(href: string, exact: boolean): boolean {
        if (!pathname) {
            return false;
        }
        return exact ? pathname === href : pathname.startsWith(href);
    }

    const currentSection =
        ALL_NAV_ITEMS.find((item) => isActive(item.href, item.exact))?.label ?? 'Overview';

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
                mobileTriggerRef.current?.focus();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileMenuOpen]);

    function closeMobileMenu(): void {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
    }

    const initials = getInitials(adminName);

    return (
        <div className="admin-futuristic-scope relative min-h-[100dvh] font-sans antialiased">
            <div aria-hidden="true" className="adm-ambient pointer-events-none fixed inset-0 z-0" />

            <header
                className="sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 backdrop-blur-md lg:hidden"
                style={{
                    backgroundColor: 'var(--adm-bg-glass)',
                    borderColor: 'var(--adm-border)',
                }}
            >
                <div className="flex items-center gap-3">
                    <button
                        ref={mobileTriggerRef}
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label="Toggle menu navigasi admin"
                        aria-expanded={mobileMenuOpen}
                        className="adm-btn-secondary inline-flex h-11 w-11 items-center justify-center rounded-lg"
                    >
                        {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <List size={18} aria-hidden="true" />}
                    </button>
                    <div>
                        <p className="font-display text-xs tracking-wide">SKYPLAY ADMIN</p>
                        <p className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                            {currentSection}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={(event) => toggleTheme(event)}
                    aria-label="Ganti tema gelap atau terang"
                    className="adm-btn-secondary inline-flex h-11 w-11 items-center justify-center rounded-lg"
                >
                    {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                </button>
            </header>

            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-0 z-40 backdrop-blur-sm lg:hidden"
                        style={{ backgroundColor: 'rgba(3, 7, 18, 0.72)' }}
                        onClick={closeMobileMenu}
                    >
                        <motion.aside
                            initial={prefersReducedMotion ? false : { x: -280 }}
                            animate={{ x: 0 }}
                            exit={prefersReducedMotion ? { opacity: 0 } : { x: -280 }}
                            transition={ADMIN_SPRING}
                            className="flex h-full w-72 flex-col justify-between border-r p-5"
                            style={{
                                backgroundColor: 'var(--adm-bg-elevated)',
                                borderColor: 'var(--adm-border)',
                            }}
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="overflow-y-auto">
                                <div className="mb-6 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className="chamfer-sm inline-flex h-8 w-8 items-center justify-center font-display text-xs"
                                            style={{
                                                backgroundColor: 'var(--adm-accent)',
                                                color: 'var(--adm-accent-ink)',
                                            }}
                                        >
                                            SP
                                        </span>
                                        <div>
                                            <p className="font-display text-xs tracking-wide">SKYPLAY</p>
                                            <p className="font-mono-tech text-[10px] uppercase" style={{ color: 'var(--adm-accent)' }}>
                                                Control Center
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={closeMobileMenu}
                                        aria-label="Tutup menu navigasi"
                                        className="adm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
                                    >
                                        <X size={16} aria-hidden="true" />
                                    </button>
                                </div>

                                <nav aria-label="Menu Admin Mobile" className="space-y-5">
                                    {NAV_GROUPS.map((group) => (
                                        <div key={group.label}>
                                            <p
                                                className="mb-1.5 px-2.5 font-mono-tech text-[10px] font-semibold uppercase tracking-widest"
                                                style={{ color: 'var(--adm-muted)' }}
                                            >
                                                {group.label}
                                            </p>
                                            <div className="flex flex-col gap-1">
                                                {group.items.map((item) => {
                                                    const Icon = item.icon;
                                                    const active = isActive(item.href, item.exact);
                                                    return (
                                                        <Link
                                                            key={item.href}
                                                            href={item.href}
                                                            onClick={() => setMobileMenuOpen(false)}
                                                            aria-current={active ? 'page' : undefined}
                                                            className="flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors"
                                                            style={{
                                                                backgroundColor: active ? 'var(--adm-accent-soft)' : 'transparent',
                                                                borderColor: active ? 'var(--adm-border-strong)' : 'transparent',
                                                                color: active ? 'var(--adm-text)' : 'var(--adm-muted)',
                                                                fontWeight: active ? 600 : 500,
                                                            }}
                                                        >
                                                            <Icon
                                                                size={18}
                                                                weight={active ? 'duotone' : 'regular'}
                                                                aria-hidden="true"
                                                                style={{ color: active ? 'var(--adm-accent)' : 'currentColor' }}
                                                            />
                                                            <span>{item.label}</span>
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </nav>
                            </div>

                            <div className="border-t pt-4" style={{ borderColor: 'var(--adm-border)' }}>
                                <div className="flex items-center gap-2.5">
                                    <span
                                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-tech text-xs font-bold"
                                        style={{
                                            backgroundColor: 'var(--adm-bg-panel)',
                                            borderColor: 'var(--adm-border)',
                                            color: 'var(--adm-accent)',
                                        }}
                                    >
                                        {initials}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold">{adminName}</p>
                                        <p className="truncate text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {adminEmail}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/dashboard"
                                    className="adm-btn-secondary mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium"
                                >
                                    <ArrowLeft size={14} aria-hidden="true" />
                                    <span>Kembali ke Situs</span>
                                </Link>
                            </div>
                        </motion.aside>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="relative z-10 flex min-h-[100dvh]">
                <aside
                    className={`sticky top-0 hidden h-[100dvh] shrink-0 flex-col justify-between border-r transition-[width] duration-200 ease-out lg:flex ${
                        sidebarCollapsed ? 'w-[76px] px-2.5 py-5' : 'w-[252px] px-4 py-5'
                    }`}
                    style={{
                        backgroundColor: 'var(--adm-bg-elevated)',
                        borderColor: 'var(--adm-border)',
                    }}
                >
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        <div
                            className={`mb-7 flex items-center ${
                                sidebarCollapsed ? 'justify-center' : 'justify-between px-1.5'
                            }`}
                        >
                            <Link
                                href="/admin"
                                className="flex items-center gap-2.5 overflow-hidden"
                                aria-label="SkyPlay Admin Overview"
                            >
                                <span
                                    className="chamfer-sm inline-flex h-8 w-8 shrink-0 items-center justify-center font-display text-xs"
                                    style={{
                                        backgroundColor: 'var(--adm-accent)',
                                        color: 'var(--adm-accent-ink)',
                                    }}
                                >
                                    SP
                                </span>
                                {!sidebarCollapsed && (
                                    <div className="min-w-0">
                                        <p className="truncate font-display text-xs tracking-wide">SKYPLAY</p>
                                        <p
                                            className="truncate font-mono-tech text-[10px] uppercase tracking-wider"
                                            style={{ color: 'var(--adm-accent)' }}
                                        >
                                            Control Center
                                        </p>
                                    </div>
                                )}
                            </Link>
                            {!sidebarCollapsed && (
                                <button
                                    type="button"
                                    onClick={() => setSidebarCollapsed(true)}
                                    aria-label="Perkecil sidebar"
                                    aria-expanded={!sidebarCollapsed}
                                    className="adm-btn-secondary inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                >
                                    <CaretDoubleLeft size={14} aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        {sidebarCollapsed && (
                            <div className="mb-5 flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => setSidebarCollapsed(false)}
                                    aria-label="Perbesar sidebar"
                                    aria-expanded={!sidebarCollapsed}
                                    className="adm-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-lg"
                                >
                                    <CaretDoubleRight size={14} aria-hidden="true" />
                                </button>
                            </div>
                        )}

                        <nav aria-label="Menu Admin" className="space-y-5">
                            {NAV_GROUPS.map((group) => (
                                <div key={group.label}>
                                    {!sidebarCollapsed && (
                                        <p
                                            className="mb-1.5 px-2.5 font-mono-tech text-[10px] font-semibold uppercase tracking-widest"
                                            style={{ color: 'var(--adm-muted)' }}
                                        >
                                            {group.label}
                                        </p>
                                    )}
                                    <div className="flex flex-col gap-1">
                                        {group.items.map((item) => {
                                            const Icon = item.icon;
                                            const active = isActive(item.href, item.exact);
                                            return (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    title={sidebarCollapsed ? item.label : undefined}
                                                    aria-label={sidebarCollapsed ? item.label : undefined}
                                                    aria-current={active ? 'page' : undefined}
                                                    className={`group relative flex items-center rounded-lg py-2.5 text-[13px] transition-colors ${
                                                        sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                                                    }`}
                                                    style={{
                                                        color: active ? 'var(--adm-text)' : 'var(--adm-muted)',
                                                        fontWeight: active ? 600 : 500,
                                                    }}
                                                >
                                                    {active && (
                                                        <motion.span
                                                            layoutId="admin-nav-active"
                                                            transition={prefersReducedMotion ? { duration: 0 } : ADMIN_SPRING}
                                                            className="absolute inset-0 rounded-lg border"
                                                            style={{
                                                                backgroundColor: 'var(--adm-accent-soft)',
                                                                borderColor: 'var(--adm-border-strong)',
                                                            }}
                                                        />
                                                    )}
                                                    {active && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="absolute top-2 bottom-2 left-0 w-0.5 rounded-r"
                                                            style={{ backgroundColor: 'var(--adm-accent)' }}
                                                        />
                                                    )}
                                                    <Icon
                                                        size={18}
                                                        weight={active ? 'duotone' : 'regular'}
                                                        aria-hidden="true"
                                                        className="relative z-10 shrink-0 transition-transform duration-150 group-hover:scale-105"
                                                        style={{ color: active ? 'var(--adm-accent)' : 'currentColor' }}
                                                    />
                                                    {!sidebarCollapsed && (
                                                        <span className="relative z-10 truncate transition-colors group-hover:text-[var(--adm-text)]">
                                                            {item.label}
                                                        </span>
                                                    )}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </nav>
                    </div>

                    <div className="border-t pt-4" style={{ borderColor: 'var(--adm-border)' }}>
                        {!sidebarCollapsed ? (
                            <>
                                <div className="mb-3 flex items-center gap-2.5 px-1">
                                    <span
                                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-tech text-xs font-bold"
                                        style={{
                                            backgroundColor: 'var(--adm-bg-panel)',
                                            borderColor: 'var(--adm-border)',
                                            color: 'var(--adm-accent)',
                                        }}
                                    >
                                        {initials}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold">{adminName}</p>
                                        <p className="truncate text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {adminEmail}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/dashboard"
                                    className="adm-btn-secondary inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium"
                                >
                                    <ArrowLeft size={14} aria-hidden="true" />
                                    <span>Kembali ke Situs</span>
                                </Link>
                            </>
                        ) : (
                            <div className="flex flex-col items-center gap-2">
                                <Link
                                    href="/dashboard"
                                    title="Kembali ke Situs"
                                    aria-label="Kembali ke Situs"
                                    className="adm-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-lg"
                                >
                                    <ArrowLeft size={15} aria-hidden="true" />
                                </Link>
                            </div>
                        )}
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <div
                        className="sticky top-0 z-20 hidden items-center justify-between border-b px-8 py-3 backdrop-blur-md lg:flex"
                        style={{
                            backgroundColor: 'var(--adm-bg-glass)',
                            borderColor: 'var(--adm-border)',
                        }}
                    >
                        <div className="flex items-center gap-2 font-mono-tech text-xs">
                            <span style={{ color: 'var(--adm-muted)' }}>SKYPLAY</span>
                            <span style={{ color: 'var(--adm-border-strong)' }}>/</span>
                            <span className="font-semibold" style={{ color: 'var(--adm-accent)' }}>
                                {currentSection}
                            </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <span
                                className="rounded-md border px-2.5 py-1 font-mono-tech text-[11px]"
                                style={{
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    borderColor: 'var(--adm-border)',
                                    color: 'var(--adm-muted)',
                                }}
                            >
                                WIB · {adminEmail}
                            </span>
                            <button
                                type="button"
                                onClick={(event) => toggleTheme(event)}
                                aria-label="Ganti tema gelap atau terang"
                                className="adm-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-lg"
                            >
                                {theme === 'dark' ? (
                                    <Sun size={16} aria-hidden="true" />
                                ) : (
                                    <Moon size={16} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
