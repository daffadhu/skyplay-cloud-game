'use client';

import type { MouseEvent, RefObject } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, List, Moon, Sun, X } from '@phosphor-icons/react';
import { ADMIN_SPRING } from '@/components/admin/admin.primitives';
import { ADMIN_NAV_GROUPS, isAdminNavActive } from './admin-nav.config';

interface AdminMobileDrawerProps {
    pathname: string | null;
    currentSection: string;
    adminName: string;
    adminEmail: string;
    initials: string;
    theme: 'dark' | 'light';
    open: boolean;
    prefersReducedMotion: boolean;
    triggerRef: RefObject<HTMLButtonElement | null>;
    onToggleOpen: () => void;
    onClose: () => void;
    onToggleTheme: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function AdminMobileDrawer({
    pathname,
    currentSection,
    adminName,
    adminEmail,
    initials,
    theme,
    open,
    prefersReducedMotion,
    triggerRef,
    onToggleOpen,
    onClose,
    onToggleTheme,
}: AdminMobileDrawerProps) {
    return (
        <>
            <header
                className="sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 backdrop-blur-md lg:hidden"
                style={{
                    backgroundColor: 'var(--adm-bg-glass)',
                    borderColor: 'var(--adm-border)',
                }}
            >
                <div className="flex items-center gap-3">
                    <button
                        ref={triggerRef}
                        type="button"
                        onClick={onToggleOpen}
                        aria-label="Toggle menu navigasi admin"
                        aria-expanded={open}
                        className="adm-btn-secondary inline-flex h-11 w-11 items-center justify-center rounded-lg"
                    >
                        {open ? <X size={18} aria-hidden="true" /> : <List size={18} aria-hidden="true" />}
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
                    onClick={onToggleTheme}
                    aria-label="Ganti tema gelap atau terang"
                    className="adm-btn-secondary inline-flex h-11 w-11 items-center justify-center rounded-lg"
                >
                    {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                </button>
            </header>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-0 z-40 backdrop-blur-sm lg:hidden"
                        style={{ backgroundColor: 'rgba(3, 7, 18, 0.72)' }}
                        onClick={onClose}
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
                                        onClick={onClose}
                                        aria-label="Tutup menu navigasi"
                                        className="adm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
                                    >
                                        <X size={16} aria-hidden="true" />
                                    </button>
                                </div>

                                <nav aria-label="Menu Admin Mobile" className="space-y-5">
                                    {ADMIN_NAV_GROUPS.map((group) => (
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
                                                    const active = isAdminNavActive(pathname, item.href, item.exact);
                                                    return (
                                                        <Link
                                                            key={item.href}
                                                            href={item.href}
                                                            onClick={onClose}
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
        </>
    );
}
