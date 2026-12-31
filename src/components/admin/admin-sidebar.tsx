'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, CaretDoubleLeft, CaretDoubleRight } from '@phosphor-icons/react';
import { ADMIN_SPRING } from '@/components/admin/admin.primitives';
import { ADMIN_NAV_GROUPS, isAdminNavActive } from './admin-nav.config';

interface AdminSidebarProps {
    pathname: string | null;
    adminName: string;
    adminEmail: string;
    initials: string;
    collapsed: boolean;
    prefersReducedMotion: boolean;
    onToggleCollapse: (next: boolean) => void;
}

export function AdminSidebar({
    pathname,
    adminName,
    adminEmail,
    initials,
    collapsed,
    prefersReducedMotion,
    onToggleCollapse,
}: AdminSidebarProps) {
    return (
        <aside
            className={`sticky top-0 hidden h-[100dvh] shrink-0 flex-col justify-between border-r transition-[width] duration-200 ease-out lg:flex ${
                collapsed ? 'w-[76px] px-2.5 py-5' : 'w-[252px] px-4 py-5'
            }`}
            style={{
                backgroundColor: 'var(--adm-bg-elevated)',
                borderColor: 'var(--adm-border)',
            }}
        >
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className={`mb-7 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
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
                        {!collapsed && (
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
                    {!collapsed && (
                        <button
                            type="button"
                            onClick={() => onToggleCollapse(true)}
                            aria-label="Perkecil sidebar"
                            aria-expanded={!collapsed}
                            className="adm-btn-secondary inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        >
                            <CaretDoubleLeft size={14} aria-hidden="true" />
                        </button>
                    )}
                </div>

                {collapsed && (
                    <div className="mb-5 flex justify-center">
                        <button
                            type="button"
                            onClick={() => onToggleCollapse(false)}
                            aria-label="Perbesar sidebar"
                            aria-expanded={!collapsed}
                            className="adm-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-lg"
                        >
                            <CaretDoubleRight size={14} aria-hidden="true" />
                        </button>
                    </div>
                )}

                <nav aria-label="Menu Admin" className="space-y-5">
                    {ADMIN_NAV_GROUPS.map((group) => (
                        <div key={group.label}>
                            {!collapsed && (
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
                                    const active = isAdminNavActive(pathname, item.href, item.exact);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            title={collapsed ? item.label : undefined}
                                            aria-label={collapsed ? item.label : undefined}
                                            aria-current={active ? 'page' : undefined}
                                            className={`group relative flex items-center rounded-lg py-2.5 text-[13px] transition-colors ${
                                                collapsed ? 'justify-center px-2' : 'gap-3 px-3'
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
                                            {!collapsed && (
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
                {!collapsed ? (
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
    );
}
