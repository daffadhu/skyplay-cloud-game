'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowsClockwise, CheckCircle, DownloadSimple, MagnifyingGlass } from '@phosphor-icons/react';
import { formatIdr, formatWibDateTime } from '@/lib/admin-format';
import { StatusBadge } from '@/components/admin/status.badge';
import {
    AdminExpandPanel,
    AdminFeedbackBanner,
    AdminFilterTabs,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';

interface AdminTransaction {
    id: string;
    orderId: string;
    amountIdr: number;
    paymentMethod?: string;
    status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
    gatewayRef?: string;
    paidAt?: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
    plan: { id: string; name: string; durationDays: number };
}

const STATUS_TABS = ['ALL', 'PENDING', 'PAID', 'EXPIRED', 'FAILED'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

export default function AdminTransactionsPage() {
    const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
    const [statusFilter, setStatusFilter] = useState<StatusTab>('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | undefined>(undefined);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);
    const [settleTarget, setSettleTarget] = useState<AdminTransaction | undefined>(undefined);
    const [settleReason, setSettleReason] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadTransactions = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (statusFilter !== 'ALL') {
                params.set('status', statusFilter);
            }
            if (search.trim()) {
                params.set('q', search.trim());
            }
            const response = await fetch(`/api/admin/transactions?${params.toString()}`, {
                cache: 'no-store',
            });
            const json = (await response.json()) as { transactions?: AdminTransaction[]; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat transaksi.');
            }
            setTransactions(json.transactions ?? []);
            setPage(1);
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat transaksi.',
            });
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        void loadTransactions();
    }, [loadTransactions]);

    async function handleSyncGorekk(tx: AdminTransaction): Promise<void> {
        setBusyId(tx.id);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/transactions/${tx.id}/sync`, {
                method: 'POST',
            });
            const json = (await response.json()) as { message?: string; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal sinkronisasi ke GOREKK.');
            }
            setFeedback({ type: 'ok', text: json.message ?? 'Sinkronisasi berhasil.' });
            await loadTransactions();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal sinkronisasi ke GOREKK.',
            });
        } finally {
            setBusyId(undefined);
        }
    }

    async function handleManualSettle(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!settleTarget) {
            return;
        }
        setBusyId(settleTarget.id);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/transactions/${settleTarget.id}/settle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: settleReason }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Manual settle gagal.');
            }
            setFeedback({
                type: 'ok',
                text: `Order ${settleTarget.orderId} berhasil di-settle manual dan paket user telah aktif.`,
            });
            setSettleTarget(undefined);
            setSettleReason('');
            await loadTransactions();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Manual settle gagal.',
            });
        } finally {
            setBusyId(undefined);
        }
    }

    const csvParams = new URLSearchParams({ format: 'csv' });
    if (statusFilter !== 'ALL') {
        csvParams.set('status', statusFilter);
    }
    if (search.trim()) {
        csvParams.set('q', search.trim());
    }

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Transaksi & Billing"
                subtitle="Pantau pembayaran QRIS GOREKK, sinkronisasi ulang status, atau settle manual."
                actions={
                    <a
                        href={`/api/admin/transactions?${csvParams.toString()}`}
                        className="adm-btn-secondary inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold"
                    >
                        <DownloadSimple size={15} aria-hidden="true" />
                        <span>Export CSV</span>
                    </a>
                }
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <AdminExpandPanel
                open={Boolean(settleTarget)}
                tone="warning"
                onClose={() => {
                    setSettleTarget(undefined);
                    setSettleReason('');
                }}
            >
                {settleTarget && (
                    <form onSubmit={(event) => void handleManualSettle(event)} className="space-y-3">
                        <div>
                            <p className="text-sm font-semibold">
                                Konfirmasi Manual Settle:{' '}
                                <span className="font-mono-tech" style={{ color: 'var(--adm-warning)' }}>
                                    {settleTarget.orderId}
                                </span>
                            </p>
                            <p className="mt-1 text-xs" style={{ color: 'var(--adm-muted)' }}>
                                User {settleTarget.user.email} akan langsung menerima paket {settleTarget.plan.name} (
                                {formatIdr(settleTarget.amountIdr)}). Aksi ini dicatat permanen di Audit Log.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <input
                                type="text"
                                required
                                minLength={3}
                                value={settleReason}
                                onChange={(event) => setSettleReason(event.target.value)}
                                placeholder="Alasan wajib (misal: bukti transfer valid, webhook telat)"
                                aria-label="Alasan manual settle"
                                className="adm-input min-w-[260px] flex-1 rounded-lg px-3 py-2 text-xs"
                            />
                            <button
                                type="submit"
                                disabled={busyId === settleTarget.id}
                                className="adm-btn-primary chamfer-sm min-h-9 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                            >
                                Konfirmasi PAID
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSettleTarget(undefined);
                                    setSettleReason('');
                                }}
                                className="adm-btn-secondary min-h-9 rounded-lg px-3.5 py-2 text-xs font-medium"
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </AdminExpandPanel>

            <AdminSurface>
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <AdminFilterTabs
                        tabs={STATUS_TABS}
                        value={statusFilter}
                        onChange={setStatusFilter}
                        layoutGroupId="tx-status-tab"
                    />

                    <div className="relative w-full sm:w-72">
                        <MagnifyingGlass
                            size={14}
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                            style={{ color: 'var(--adm-muted)' }}
                        />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari order ID, email, gateway ref..."
                            aria-label="Cari transaksi"
                            className="adm-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
                        />
                    </div>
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
                                <th className="px-4 py-3 font-semibold">Dibuat</th>
                                <th className="px-4 py-3 font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <AdminTableSkeleton columns={7} rows={5} />
                            ) : transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Tidak ada transaksi yang cocok dengan filter saat ini.
                                    </td>
                                </tr>
                            ) : (
                                transactions
                                    .slice((page - 1) * pageSize, page * pageSize)
                                    .map((tx) => (
                                    <tr key={tx.id} className="adm-row">
                                        <td className="px-4 py-3.5">
                                            <p className="font-mono-tech font-medium">{tx.orderId}</p>
                                            {tx.gatewayRef && (
                                                <p className="mt-0.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                    ref: {tx.gatewayRef}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium">{tx.user.name}</p>
                                            <p className="text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                {tx.user.email}
                                            </p>
                                        </td>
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
                                        <td className="px-4 py-3.5">
                                            {tx.status !== 'PAID' ? (
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {tx.gatewayRef && (
                                                        <button
                                                            type="button"
                                                            disabled={busyId === tx.id}
                                                            onClick={() => void handleSyncGorekk(tx)}
                                                            className="adm-btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                                                        >
                                                            <ArrowsClockwise
                                                                size={12}
                                                                aria-hidden="true"
                                                                className={busyId === tx.id ? 'animate-spin' : ''}
                                                            />
                                                            <span>Sync</span>
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={busyId === tx.id}
                                                        onClick={() => {
                                                            setSettleTarget(tx);
                                                            setSettleReason('');
                                                        }}
                                                        className="adm-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px]"
                                                    >
                                                        <CheckCircle size={12} aria-hidden="true" />
                                                        <span>Manual Settle</span>
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                    {formatWibDateTime(tx.paidAt)}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <AdminPagination
                    page={page}
                    pageSize={pageSize}
                    totalItems={transactions.length}
                    onPageChange={setPage}
                    onPageSizeChange={(nextSize) => {
                        setPageSize(nextSize);
                        setPage(1);
                    }}
                />
            </AdminSurface>
        </div>
    );
}
