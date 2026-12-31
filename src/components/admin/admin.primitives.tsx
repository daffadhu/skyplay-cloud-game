'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CaretLeft, CaretRight, CheckCircle, WarningCircle, X } from '@phosphor-icons/react';

export const ADMIN_SPRING = {
    type: 'spring' as const,
    stiffness: 340,
    damping: 30,
};

function subscribeNoop(): () => void {
    return () => {};
}

export function useHydratedReducedMotion(): boolean {
    const prefersReducedMotion = useReducedMotion();
    const isHydrated = useSyncExternalStore(
        subscribeNoop,
        () => true,
        () => false,
    );
    return isHydrated && Boolean(prefersReducedMotion);
}

interface AdminPageHeaderProps {
    title: string;
    subtitle: string;
    actions?: ReactNode;
}

export function AdminPageHeader({ title, subtitle, actions }: AdminPageHeaderProps) {
    const prefersReducedMotion = useHydratedReducedMotion();

    return (
        <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-end justify-between gap-4"
        >
            <div>
                <h1 className="font-display text-xl tracking-tight sm:text-2xl">{title}</h1>
                <p className="mt-1.5 text-sm" style={{ color: 'var(--adm-muted)' }}>
                    {subtitle}
                </p>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </motion.div>
    );
}

interface AdminSurfaceProps {
    children: ReactNode;
    className?: string;
    interactive?: boolean;
    delay?: number;
}

export function AdminSurface({
    children,
    className = '',
    interactive = false,
    delay = 0,
}: AdminSurfaceProps) {
    const prefersReducedMotion = useHydratedReducedMotion();

    return (
        <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay, ease: [0.16, 1, 0.3, 1] }}
            className={`adm-card overflow-hidden rounded-xl ${interactive ? 'adm-card-interactive' : ''} ${className}`}
        >
            {children}
        </motion.div>
    );
}

interface AdminFilterTabsProps<T extends string> {
    tabs: readonly T[];
    value: T;
    onChange: (next: T) => void;
    layoutGroupId: string;
}

export function AdminFilterTabs<T extends string>({
    tabs,
    value,
    onChange,
    layoutGroupId,
}: AdminFilterTabsProps<T>) {
    const prefersReducedMotion = useHydratedReducedMotion();

    return (
        <div
            role="tablist"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border p-1"
            style={{
                backgroundColor: 'var(--adm-bg-panel)',
                borderColor: 'var(--adm-border)',
            }}
        >
            {tabs.map((tab) => {
                const active = value === tab;
                return (
                    <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(tab)}
                        className="relative rounded-md px-3 py-1.5 font-mono-tech text-xs font-semibold transition-colors"
                        style={{
                            color: active ? 'var(--adm-accent-ink)' : 'var(--adm-muted)',
                        }}
                    >
                        {active && (
                            <motion.span
                                layoutId={layoutGroupId}
                                transition={prefersReducedMotion ? { duration: 0 } : ADMIN_SPRING}
                                className="absolute inset-0 rounded-md"
                                style={{ backgroundColor: 'var(--adm-accent)' }}
                            />
                        )}
                        <span className="relative z-10">{tab}</span>
                    </button>
                );
            })}
        </div>
    );
}

interface AdminFeedbackBannerProps {
    feedback?: { type: 'ok' | 'err'; text: string };
    onDismiss?: () => void;
}

export function AdminFeedbackBanner({ feedback, onDismiss }: AdminFeedbackBannerProps) {
    const prefersReducedMotion = useHydratedReducedMotion();

    return (
        <AnimatePresence mode="wait">
            {feedback && (
                <motion.div
                    key={`${feedback.type}-${feedback.text}`}
                    role={feedback.type === 'err' ? 'alert' : 'status'}
                    aria-live="polite"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -8, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium"
                    style={{
                        backgroundColor: feedback.type === 'ok' ? 'var(--adm-success-bg)' : 'var(--adm-danger-bg)',
                        borderColor: feedback.type === 'ok' ? 'var(--adm-success-border)' : 'var(--adm-danger-border)',
                        color: feedback.type === 'ok' ? 'var(--adm-success)' : 'var(--adm-danger)',
                    }}
                >
                    <div className="flex items-center gap-2.5">
                        {feedback.type === 'ok' ? (
                            <CheckCircle size={16} weight="fill" aria-hidden="true" className="shrink-0" />
                        ) : (
                            <WarningCircle size={16} weight="fill" aria-hidden="true" className="shrink-0" />
                        )}
                        <span>{feedback.text}</span>
                    </div>
                    {onDismiss && (
                        <button
                            type="button"
                            onClick={onDismiss}
                            aria-label="Tutup notifikasi"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-opacity hover:opacity-80"
                        >
                            <X size={14} aria-hidden="true" />
                        </button>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

interface AdminExpandPanelProps {
    open: boolean;
    onClose?: () => void;
    tone?: 'accent' | 'warning' | 'danger';
    children: ReactNode;
}

export function AdminExpandPanel({
    open,
    onClose,
    tone = 'accent',
    children,
}: AdminExpandPanelProps) {
    const prefersReducedMotion = useHydratedReducedMotion();

    useEffect(() => {
        if (!open || !onClose) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                onClose?.();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, onClose]);

    const borderColor =
        tone === 'danger'
            ? 'var(--adm-danger-border)'
            : tone === 'warning'
              ? 'var(--adm-warning-border)'
              : 'var(--adm-border-strong)';

    return (
        <AnimatePresence initial={false}>
            {open && (
                <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -10, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-xl border p-5"
                    style={{
                        backgroundColor: 'var(--adm-bg-elevated)',
                        borderColor,
                        boxShadow: 'var(--adm-shadow)',
                    }}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

interface AdminTableSkeletonProps {
    columns: number;
    rows?: number;
}

export function AdminTableSkeleton({ columns, rows = 5 }: AdminTableSkeletonProps) {
    return (
        <>
            {Array.from({ length: rows }).map((_, rowIndex) => (
                <tr key={rowIndex} className="adm-row">
                    {Array.from({ length: columns }).map((__, colIndex) => (
                        <td key={colIndex} className="px-4 py-3.5">
                            <div
                                className="adm-skeleton h-3.5 rounded"
                                style={{
                                    width: colIndex === 0 ? '72%' : colIndex === columns - 1 ? '56%' : '82%',
                                }}
                            />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
}

interface AdminPaginationProps {
    page: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (nextPage: number) => void;
    onPageSizeChange?: (nextPageSize: number) => void;
    pageSizeOptions?: readonly number[];
}

function buildPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: Array<number | 'ellipsis'> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
        pages.push('ellipsis');
    }

    for (let p = start; p <= end; p += 1) {
        pages.push(p);
    }

    if (end < totalPages - 1) {
        pages.push('ellipsis');
    }

    pages.push(totalPages);
    return pages;
}

export function AdminPagination({
    page,
    pageSize,
    totalItems,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 25, 50],
}: AdminPaginationProps) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const endItem = Math.min(totalItems, safePage * pageSize);
    const pageNumbers = buildPageNumbers(safePage, totalPages);

    return (
        <div
            className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs"
            style={{
                backgroundColor: 'var(--adm-bg-panel)',
                borderColor: 'var(--adm-border)',
            }}
        >
            <div className="flex flex-wrap items-center gap-3">
                <p className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                    {totalItems === 0
                        ? '0 data'
                        : `Menampilkan ${startItem}-${endItem} dari ${totalItems} data`}
                </p>
                {onPageSizeChange && (
                    <label className="inline-flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                        <span>Baris:</span>
                        <select
                            aria-label="Jumlah baris per halaman"
                            value={pageSize}
                            onChange={(event) => onPageSizeChange(Number(event.target.value))}
                            className="adm-input rounded-md px-2 py-1 font-mono-tech text-[11px]"
                        >
                            {pageSizeOptions.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>

            <nav aria-label="Navigasi halaman tabel" className="flex items-center gap-1">
                <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => onPageChange(safePage - 1)}
                    aria-label="Halaman sebelumnya"
                    className="adm-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-md"
                >
                    <CaretLeft size={14} aria-hidden="true" />
                </button>

                {pageNumbers.map((entry, idx) =>
                    entry === 'ellipsis' ? (
                        <span
                            key={`ellipsis-${idx}`}
                            className="inline-flex h-8 min-w-7 items-center justify-center font-mono-tech text-xs"
                            style={{ color: 'var(--adm-muted)' }}
                        >
                            ...
                        </span>
                    ) : (
                        <button
                            key={entry}
                            type="button"
                            onClick={() => onPageChange(entry)}
                            aria-label={`Halaman ${entry}`}
                            aria-current={entry === safePage ? 'page' : undefined}
                            className={
                                entry === safePage
                                    ? 'adm-btn-primary inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 font-mono-tech text-xs'
                                    : 'adm-btn-secondary inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 font-mono-tech text-xs'
                            }
                        >
                            {entry}
                        </button>
                    ),
                )}

                <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => onPageChange(safePage + 1)}
                    aria-label="Halaman berikutnya"
                    className="adm-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-md"
                >
                    <CaretRight size={14} aria-hidden="true" />
                </button>
            </nav>
        </div>
    );
}
