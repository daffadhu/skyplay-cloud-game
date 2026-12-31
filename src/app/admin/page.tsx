'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
    ArrowRight,
    ArrowsClockwise,
    Crown,
    CurrencyCircleDollar,
    DownloadSimple,
    UsersThree,
    WarningDiamond,
} from '@phosphor-icons/react';
import { formatIdr, formatWibDateTime } from '@/lib/admin-format';
import { StatusBadge } from '@/components/admin/status.badge';
import { RevenueChart } from '@/components/admin/revenue.chart';
import {
    AdminFeedbackBanner,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';

interface OverviewResponse {
    kpis: {
        revenueTodayIdr: number;
        revenue7dIdr: number;
        revenueMonthIdr: number;
        revenueTotalIdr: number;
        paidTransactions: number;
        pendingTransactions: number;
        totalUsers: number;
        newUsers7d: number;
        activeSubscriptions: number;
        openTickets: number;
    };
    revenueSeries: Array<{
        dateKey: string;
        label: string;
        amountIdr: number;
        count: number;
    }>;
    recentTransactions: Array<{
        id: string;
        orderId: string;
        amountIdr: number;
        status: string;
        createdAt: string;
        user: { name: string; email: string };
        plan: { name: string };
    }>;
    recentTickets: Array<{
        id: string;
        name: string;
        email: string;
        message: string;
        status: string;
        createdAt: string;
    }>;
}

export default function AdminOverviewPage() {
    const [data, setData] = useState<OverviewResponse | undefined>(undefined);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | undefined>(undefined);
    const [txPage, setTxPage] = useState(1);
    const [txPageSize, setTxPageSize] = useState(5);

    const loadOverview = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError(undefined);
        try {
            const response = await fetch('/api/admin/overview', { cache: 'no-store' });
            const json = (await response.json()) as OverviewResponse & { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat data overview.');
            }
            setData(json);
            setTxPage(1);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Gagal memuat data overview.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadOverview();
    }, [loadOverview]);

    const needsAttention = (data?.kpis.openTickets ?? 0) > 0 || (data?.kpis.pendingTransactions ?? 0) > 0;
    const recentTransactions = data?.recentTransactions ?? [];
    const paginatedTransactions = recentTransactions.slice(
        (txPage - 1) * txPageSize,
        txPage * txPageSize,
    );

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Overview Operasional"
                subtitle="Ringkasan omzet, langganan aktif, dan antrean tiket support SkyPlay Cloud (WIB)."
                actions={
                    <>
                        <a
                            href="/api/admin/transactions?format=csv"
                            className="adm-btn-secondary inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold"
                        >
                            <DownloadSimple size={15} aria-hidden="true" />
                            <span>Export CSV</span>
                        </a>
                        <button
                            type="button"
                            onClick={() => void loadOverview()}
                            disabled={loading}
                            className="adm-btn-primary chamfer-sm inline-flex min-h-10 items-center gap-2 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                        >
                            <ArrowsClockwise
                                size={15}
                                aria-hidden="true"
                                className={loading ? 'animate-spin' : ''}
                            />
                            <span>Muat Ulang</span>
                        </button>
                    </>
                }
            />

            <AdminFeedbackBanner
                feedback={error ? { type: 'err', text: error } : undefined}
                onDismiss={() => setError(undefined)}
            />

            <section aria-label="Metrik utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <AdminSurface interactive delay={0.02} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                            Omzet Bulan Ini
                        </p>
                        <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                            style={{
                                backgroundColor: 'var(--adm-accent-soft)',
                                borderColor: 'var(--adm-border-strong)',
                                color: 'var(--adm-accent)',
                            }}
                        >
                            <CurrencyCircleDollar size={18} weight="duotone" aria-hidden="true" />
                        </span>
                    </div>
                    {loading && !data ? (
                        <div className="adm-skeleton mt-3 h-7 w-36 rounded" />
                    ) : (
                        <p className="mt-3 font-mono-tech text-2xl font-bold tracking-tight tabular-nums">
                            {data ? formatIdr(data.kpis.revenueMonthIdr) : '-'}
                        </p>
                    )}
                    <p className="mt-2 font-mono-tech text-xs" style={{ color: 'var(--adm-muted)' }}>
                        Hari ini:{' '}
                        <span style={{ color: 'var(--adm-accent)' }}>
                            {data ? formatIdr(data.kpis.revenueTodayIdr) : '-'}
                        </span>
                    </p>
                </AdminSurface>

                <AdminSurface interactive delay={0.06} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                            Subscription Aktif
                        </p>
                        <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                            style={{
                                backgroundColor: 'var(--adm-success-bg)',
                                borderColor: 'var(--adm-success-border)',
                                color: 'var(--adm-success)',
                            }}
                        >
                            <Crown size={18} weight="duotone" aria-hidden="true" />
                        </span>
                    </div>
                    {loading && !data ? (
                        <div className="adm-skeleton mt-3 h-7 w-20 rounded" />
                    ) : (
                        <p className="mt-3 font-mono-tech text-2xl font-bold tracking-tight tabular-nums">
                            {data ? data.kpis.activeSubscriptions : '-'}
                        </p>
                    )}
                    <p className="mt-2 font-mono-tech text-xs" style={{ color: 'var(--adm-muted)' }}>
                        Total PAID: {data ? data.kpis.paidTransactions : '-'} transaksi
                    </p>
                </AdminSurface>

                <AdminSurface interactive delay={0.1} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                            Total User
                        </p>
                        <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                            style={{
                                backgroundColor: 'var(--adm-bg-panel)',
                                borderColor: 'var(--adm-border)',
                                color: 'var(--adm-text)',
                            }}
                        >
                            <UsersThree size={18} weight="duotone" aria-hidden="true" />
                        </span>
                    </div>
                    {loading && !data ? (
                        <div className="adm-skeleton mt-3 h-7 w-20 rounded" />
                    ) : (
                        <p className="mt-3 font-mono-tech text-2xl font-bold tracking-tight tabular-nums">
                            {data ? data.kpis.totalUsers : '-'}
                        </p>
                    )}
                    <p className="mt-2 font-mono-tech text-xs" style={{ color: 'var(--adm-success)' }}>
                        +{data ? data.kpis.newUsers7d : 0} user baru (7 hari)
                    </p>
                </AdminSurface>

                <AdminSurface interactive delay={0.14} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--adm-muted)' }}>
                            Perlu Tindakan
                        </p>
                        <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                            style={{
                                backgroundColor: needsAttention ? 'var(--adm-warning-bg)' : 'var(--adm-bg-panel)',
                                borderColor: needsAttention ? 'var(--adm-warning-border)' : 'var(--adm-border)',
                                color: needsAttention ? 'var(--adm-warning)' : 'var(--adm-muted)',
                            }}
                        >
                            <WarningDiamond size={18} weight="duotone" aria-hidden="true" />
                        </span>
                    </div>
                    {loading && !data ? (
                        <div className="adm-skeleton mt-3 h-7 w-20 rounded" />
                    ) : (
                        <p className="mt-3 font-mono-tech text-2xl font-bold tracking-tight tabular-nums">
                            {data ? data.kpis.openTickets : '-'}
                        </p>
                    )}
                    <p className="mt-2 font-mono-tech text-xs" style={{ color: 'var(--adm-warning)' }}>
                        Tiket OPEN · {data ? data.kpis.pendingTransactions : 0} PENDING
                    </p>
                </AdminSurface>
            </section>

            <section className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
                <AdminSurface delay={0.16} className="p-5 sm:p-6">
                    <RevenueChart
                        series={data?.revenueSeries ?? []}
                        total7dIdr={data?.kpis.revenue7dIdr ?? 0}
                        totalAllTimeIdr={data?.kpis.revenueTotalIdr ?? 0}
                        loading={loading}
                    />
                </AdminSurface>

                <AdminSurface delay={0.2} className="p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-semibold tracking-tight">Tiket Support Terbaru</h2>
                            <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                Laporan masuk terbaru dari /support
                            </p>
                        </div>
                        <Link
                            href="/admin/tickets"
                            className="inline-flex items-center gap-1 font-mono-tech text-xs font-semibold transition-colors hover:underline"
                            style={{ color: 'var(--adm-accent)' }}
                        >
                            <span>Semua</span>
                            <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                    </div>

                    {loading && !data ? (
                        <div className="space-y-3">
                            {Array.from({ length: 3 }).map((_, idx) => (
                                <div key={idx} className="rounded-lg border p-3" style={{ borderColor: 'var(--adm-border)' }}>
                                    <div className="adm-skeleton h-3.5 w-32 rounded" />
                                    <div className="adm-skeleton mt-2 h-3 w-full rounded" />
                                </div>
                            ))}
                        </div>
                    ) : data && data.recentTickets.length === 0 ? (
                        <div
                            className="rounded-lg border border-dashed px-4 py-8 text-center text-xs"
                            style={{ borderColor: 'var(--adm-border)', color: 'var(--adm-muted)' }}
                        >
                            Belum ada tiket support masuk. Laporan dari halaman /support akan muncul di sini.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {(data?.recentTickets ?? []).map((ticket) => (
                                <Link
                                    key={ticket.id}
                                    href="/admin/tickets"
                                    className="block rounded-lg border p-3 transition-colors hover:border-[var(--adm-border-strong)] hover:bg-[var(--adm-hover)]"
                                    style={{
                                        backgroundColor: 'var(--adm-bg-panel)',
                                        borderColor: 'var(--adm-border)',
                                    }}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <p className="truncate text-xs font-semibold">{ticket.name}</p>
                                        <StatusBadge status={ticket.status} />
                                    </div>
                                    <p
                                        className="mt-1.5 line-clamp-2 text-xs leading-relaxed"
                                        style={{ color: 'var(--adm-muted)' }}
                                    >
                                        {ticket.message}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </AdminSurface>
            </section>

            <AdminSurface delay={0.24}>
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <div>
                        <h2 className="text-sm font-semibold tracking-tight">Transaksi Terbaru</h2>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                            6 transaksi terakhir dari checkout user
                        </p>
                    </div>
                    <Link
                        href="/admin/transactions"
                        className="adm-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                    >
                        <span>Kelola Transaksi</span>
                        <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead>
                            <tr
                                className="border-b font-mono-tech text-[11px] uppercase tracking-wider"
                                style={{
                                    backgroundColor: 'var(--adm-bg-panel)',
                                    borderColor: 'var(--adm-border)',
                                    color: 'var(--adm-muted)',
                                }}
                            >
                                <th className="px-4 py-3 font-semibold">Order ID</th>
                                <th className="px-4 py-3 font-semibold">User</th>
                                <th className="px-4 py-3 font-semibold">Paket</th>
                                <th className="px-4 py-3 font-semibold">Nominal</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3 font-semibold">Waktu</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && !data ? (
                                <AdminTableSkeleton columns={6} rows={4} />
                            ) : data && data.recentTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Belum ada transaksi checkout masuk.
                                    </td>
                                </tr>
                            ) : (
                                paginatedTransactions.map((tx) => (
                                    <tr key={tx.id} className="adm-row">
                                        <td className="px-4 py-3.5 font-mono-tech font-medium">{tx.orderId}</td>
                                        <td className="px-4 py-3.5">{tx.user.email}</td>
                                        <td className="px-4 py-3.5 font-medium">{tx.plan.name}</td>
                                        <td className="px-4 py-3.5 font-mono-tech font-semibold tabular-nums">
                                            {formatIdr(tx.amountIdr)}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <StatusBadge status={tx.status} />
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {formatWibDateTime(tx.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <AdminPagination
                    page={txPage}
                    pageSize={txPageSize}
                    totalItems={recentTransactions.length}
                    onPageChange={setTxPage}
                    onPageSizeChange={(nextSize) => {
                        setTxPageSize(nextSize);
                        setTxPage(1);
                    }}
                    pageSizeOptions={[5, 10, 20]}
                />
            </AdminSurface>
        </div>
    );
}
