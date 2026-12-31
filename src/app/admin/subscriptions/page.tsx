'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MagnifyingGlass, Plus, XCircle } from '@phosphor-icons/react';
import { formatWibDateTime } from '@/lib/admin-format';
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

interface AdminSubscription {
    id: string;
    status: 'ACTIVE' | 'EXPIRED' | 'CANCELED';
    startsAt: string;
    endsAt: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
    plan: { id: string; name: string; durationDays: number; priceIdr: number };
}

interface PlanOption {
    id: string;
    name: string;
    durationDays: number;
}

const STATUS_TABS = ['ALL', 'ACTIVE', 'EXPIRED', 'CANCELED'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

export default function AdminSubscriptionsPage() {
    const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
    const [plans, setPlans] = useState<PlanOption[]>([]);
    const [statusFilter, setStatusFilter] = useState<StatusTab>('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [showGrantForm, setShowGrantForm] = useState(false);
    const [grantEmail, setGrantEmail] = useState('');
    const [grantPlanId, setGrantPlanId] = useState('');
    const [grantDays, setGrantDays] = useState('');
    const [grantReason, setGrantReason] = useState('');
    const [cancelTarget, setCancelTarget] = useState<AdminSubscription | undefined>(undefined);
    const [cancelReason, setCancelReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadData = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (statusFilter !== 'ALL') {
                params.set('status', statusFilter);
            }
            if (search.trim()) {
                params.set('q', search.trim());
            }
            const [subRes, planRes] = await Promise.all([
                fetch(`/api/admin/subscriptions?${params.toString()}`, { cache: 'no-store' }),
                fetch('/api/admin/plans', { cache: 'no-store' }),
            ]);
            const subJson = (await subRes.json()) as { subscriptions?: AdminSubscription[]; error?: string };
            const planJson = (await planRes.json()) as { plans?: PlanOption[] };
            if (!subRes.ok) {
                throw new Error(subJson.error ?? 'Gagal memuat subscription.');
            }
            setSubscriptions(subJson.subscriptions ?? []);
            setPage(1);
            const loadedPlans = planJson.plans ?? [];
            setPlans(loadedPlans);
            if (!grantPlanId && loadedPlans.length > 0) {
                setGrantPlanId(loadedPlans[0].id);
            }
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat subscription.',
            });
        } finally {
            setLoading(false);
        }
    }, [grantPlanId, search, statusFilter]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    async function handleGrantSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setSubmitting(true);
        setFeedback(undefined);
        try {
            const parsedDays = grantDays.trim() ? Number(grantDays) : undefined;
            const response = await fetch('/api/admin/subscriptions/grant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userEmail: grantEmail,
                    planId: grantPlanId,
                    customDays: parsedDays,
                    reason: grantReason,
                }),
            });
            const json = (await response.json()) as { mode?: string; endsAt?: string; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memberikan paket.');
            }
            setFeedback({
                type: 'ok',
                text: `Paket berhasil ${json.mode === 'extended' ? 'diperpanjang' : 'diaktifkan'} hingga ${formatWibDateTime(json.endsAt)}.`,
            });
            setShowGrantForm(false);
            setGrantEmail('');
            setGrantDays('');
            setGrantReason('');
            await loadData();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memberikan paket.',
            });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleCancelSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!cancelTarget) {
            return;
        }
        setSubmitting(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/subscriptions/${cancelTarget.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'CANCEL', reason: cancelReason }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal membatalkan subscription.');
            }
            setFeedback({
                type: 'ok',
                text: `Langganan milik ${cancelTarget.user.email} telah dicabut.`,
            });
            setCancelTarget(undefined);
            setCancelReason('');
            await loadData();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal membatalkan subscription.',
            });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Subscription"
                subtitle="Kelola masa aktif paket user, tambah hari kompensasi, atau cabut paket aktif."
                actions={
                    <button
                        type="button"
                        onClick={() => setShowGrantForm((prev) => !prev)}
                        className="adm-btn-primary chamfer-sm inline-flex min-h-10 items-center gap-2 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                    >
                        <Plus size={15} aria-hidden="true" />
                        <span>Grant / Extend Paket</span>
                    </button>
                }
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <AdminExpandPanel open={showGrantForm} onClose={() => setShowGrantForm(false)}>
                <form
                    onSubmit={(event) => void handleGrantSubmit(event)}
                    className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
                >
                    <div className="sm:col-span-2 lg:col-span-4">
                        <p className="text-sm font-semibold">Aktifkan atau Perpanjang Paket User</p>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--adm-muted)' }}>
                            Jika user sudah memiliki langganan aktif, durasi akan ditambahkan otomatis.
                        </p>
                    </div>
                    <input
                        type="email"
                        required
                        value={grantEmail}
                        onChange={(event) => setGrantEmail(event.target.value)}
                        placeholder="Email user terdaftar"
                        aria-label="Email user terdaftar"
                        className="adm-input rounded-lg px-3 py-2 text-xs"
                    />
                    <select
                        value={grantPlanId}
                        onChange={(event) => setGrantPlanId(event.target.value)}
                        aria-label="Pilih paket"
                        className="adm-input rounded-lg px-3 py-2 text-xs"
                    >
                        {plans.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                                {plan.name} ({plan.durationDays} hari)
                            </option>
                        ))}
                    </select>
                    <input
                        type="number"
                        min={1}
                        max={365}
                        value={grantDays}
                        onChange={(event) => setGrantDays(event.target.value)}
                        placeholder="Durasi custom (hari, opsional)"
                        aria-label="Durasi custom dalam hari"
                        className="adm-input rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                        type="text"
                        required
                        minLength={3}
                        value={grantReason}
                        onChange={(event) => setGrantReason(event.target.value)}
                        placeholder="Alasan (kompensasi / giveaway)"
                        aria-label="Alasan grant paket"
                        className="adm-input rounded-lg px-3 py-2 text-xs"
                    />
                    <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="adm-btn-primary chamfer-sm min-h-9 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                        >
                            Aktifkan / Perpanjang
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowGrantForm(false)}
                            className="adm-btn-secondary min-h-9 rounded-lg px-3.5 py-2 text-xs font-medium"
                        >
                            Tutup
                        </button>
                    </div>
                </form>
            </AdminExpandPanel>

            <AdminExpandPanel
                open={Boolean(cancelTarget)}
                tone="danger"
                onClose={() => {
                    setCancelTarget(undefined);
                    setCancelReason('');
                }}
            >
                {cancelTarget && (
                    <form onSubmit={(event) => void handleCancelSubmit(event)} className="space-y-3">
                        <p className="text-sm font-semibold">
                            Cabut paket <span style={{ color: 'var(--adm-danger)' }}>{cancelTarget.plan.name}</span> milik{' '}
                            <span className="font-mono-tech">{cancelTarget.user.email}</span>?
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <input
                                type="text"
                                required
                                minLength={3}
                                value={cancelReason}
                                onChange={(event) => setCancelReason(event.target.value)}
                                placeholder="Alasan pencabutan wajib diisi"
                                aria-label="Alasan pencabutan langganan"
                                className="adm-input min-w-[240px] flex-1 rounded-lg px-3 py-2 text-xs"
                            />
                            <button
                                type="submit"
                                disabled={submitting}
                                className="adm-btn-danger min-h-9 rounded-lg px-4 py-2 text-xs font-semibold"
                            >
                                Konfirmasi Cabut
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCancelTarget(undefined);
                                    setCancelReason('');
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
                        layoutGroupId="sub-status-tab"
                    />
                    <div className="relative w-full sm:w-64">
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
                            placeholder="Cari user atau paket..."
                            aria-label="Cari subscription"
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
                                <th className="px-4 py-3 font-semibold">User</th>
                                <th className="px-4 py-3 font-semibold">Paket</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3 font-semibold">Mulai</th>
                                <th className="px-4 py-3 font-semibold">Berakhir</th>
                                <th className="px-4 py-3 font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <AdminTableSkeleton columns={6} rows={5} />
                            ) : subscriptions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Belum ada data subscription yang cocok.
                                    </td>
                                </tr>
                            ) : (
                                subscriptions
                                    .slice((page - 1) * pageSize, page * pageSize)
                                    .map((sub) => (
                                    <tr key={sub.id} className="adm-row">
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium">{sub.user.name}</p>
                                            <p className="text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                {sub.user.email}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 font-medium">{sub.plan.name}</td>
                                        <td className="px-4 py-3.5">
                                            <StatusBadge status={sub.status} />
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {formatWibDateTime(sub.startsAt)}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px] font-medium">
                                            {formatWibDateTime(sub.endsAt)}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {sub.status === 'ACTIVE' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCancelTarget(sub);
                                                        setCancelReason('');
                                                    }}
                                                    className="adm-btn-danger inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                                                >
                                                    <XCircle size={12} aria-hidden="true" />
                                                    <span>Cabut</span>
                                                </button>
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
                    totalItems={subscriptions.length}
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
