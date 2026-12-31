'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { formatIdr } from '@/lib/admin-format';
import { StatusBadge } from '@/components/admin/status.badge';
import {
    AdminExpandPanel,
    AdminFeedbackBanner,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';

interface AdminPlan {
    id: string;
    name: string;
    priceIdr: number;
    durationDays: number;
    isActive: boolean;
    counts: {
        subscriptions: number;
        transactions: number;
    };
}

export default function AdminPlansPage() {
    const [plans, setPlans] = useState<AdminPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [newId, setNewId] = useState('');
    const [newName, setNewName] = useState('');
    const [newPrice, setNewPrice] = useState('30000');
    const [newDays, setNewDays] = useState('1');
    const [editingPlan, setEditingPlan] = useState<AdminPlan | undefined>(undefined);
    const [editName, setEditName] = useState('');
    const [editPrice, setEditPrice] = useState('');
    const [editDays, setEditDays] = useState('');
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadPlans = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await fetch('/api/admin/plans', { cache: 'no-store' });
            const json = (await response.json()) as { plans?: AdminPlan[]; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat daftar paket.');
            }
            setPlans(json.plans ?? []);
            setPage(1);
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat daftar paket.',
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPlans();
    }, [loadPlans]);

    async function handleCreatePlan(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch('/api/admin/plans', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: newId,
                    name: newName,
                    priceIdr: Number(newPrice),
                    durationDays: Number(newDays),
                    isActive: true,
                }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal membuat paket.');
            }
            setFeedback({ type: 'ok', text: `Paket "${newName}" berhasil dibuat & cache Redis dibersihkan.` });
            setShowCreate(false);
            setNewId('');
            setNewName('');
            setNewPrice('30000');
            setNewDays('1');
            await loadPlans();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal membuat paket.',
            });
        } finally {
            setBusy(false);
        }
    }

    async function handleUpdatePlan(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!editingPlan) {
            return;
        }
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/plans/${editingPlan.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: editName,
                    priceIdr: Number(editPrice),
                    durationDays: Number(editDays),
                }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memperbarui paket.');
            }
            setFeedback({ type: 'ok', text: `Paket "${editName}" diperbarui & cache Redis dibersihkan.` });
            setEditingPlan(undefined);
            await loadPlans();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memperbarui paket.',
            });
        } finally {
            setBusy(false);
        }
    }

    async function handleToggleActive(plan: AdminPlan): Promise<void> {
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/plans/${plan.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: !plan.isActive }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal mengubah status paket.');
            }
            setFeedback({
                type: 'ok',
                text: `Paket ${plan.name} kini ${!plan.isActive ? 'AKTIF' : 'NONAKTIF'}.`,
            });
            await loadPlans();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal mengubah status paket.',
            });
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Manajemen Paket (Plans)"
                subtitle="Atur harga, durasi, dan status paket. Perubahan langsung membersihkan cache Redis."
                actions={
                    <button
                        type="button"
                        onClick={() => setShowCreate((prev) => !prev)}
                        className="adm-btn-primary chamfer-sm inline-flex min-h-10 items-center gap-2 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                    >
                        <Plus size={15} aria-hidden="true" />
                        <span>Tambah Paket</span>
                    </button>
                }
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <AdminExpandPanel open={showCreate} onClose={() => setShowCreate(false)}>
                <form
                    onSubmit={(event) => void handleCreatePlan(event)}
                    className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
                >
                    <div className="sm:col-span-2 lg:col-span-4">
                        <p className="text-sm font-semibold">Buat Paket Baru</p>
                    </div>
                    <input
                        type="text"
                        required
                        value={newId}
                        onChange={(event) => setNewId(event.target.value)}
                        placeholder="ID slug (misal: weekend-pass)"
                        aria-label="ID slug paket"
                        className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                    />
                    <input
                        type="text"
                        required
                        value={newName}
                        onChange={(event) => setNewName(event.target.value)}
                        placeholder="Nama paket (misal: Weekend Pass)"
                        aria-label="Nama paket"
                        className="adm-input rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                        type="number"
                        required
                        min={1000}
                        value={newPrice}
                        onChange={(event) => setNewPrice(event.target.value)}
                        placeholder="Harga IDR"
                        aria-label="Harga paket dalam IDR"
                        className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                    />
                    <input
                        type="number"
                        required
                        min={1}
                        max={365}
                        value={newDays}
                        onChange={(event) => setNewDays(event.target.value)}
                        placeholder="Durasi (hari)"
                        aria-label="Durasi paket dalam hari"
                        className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                    />
                    <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
                        <button
                            type="submit"
                            disabled={busy}
                            className="adm-btn-primary chamfer-sm min-h-9 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                        >
                            Simpan Paket
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowCreate(false)}
                            className="adm-btn-secondary min-h-9 rounded-lg px-3.5 py-2 text-xs font-medium"
                        >
                            Batal
                        </button>
                    </div>
                </form>
            </AdminExpandPanel>

            <AdminExpandPanel
                open={Boolean(editingPlan)}
                tone="warning"
                onClose={() => setEditingPlan(undefined)}
            >
                {editingPlan && (
                    <form onSubmit={(event) => void handleUpdatePlan(event)} className="grid gap-3.5 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                            <p className="text-sm font-semibold">
                                Edit Paket:{' '}
                                <span className="font-mono-tech" style={{ color: 'var(--adm-warning)' }}>
                                    {editingPlan.id}
                                </span>
                            </p>
                        </div>
                        <input
                            type="text"
                            required
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            placeholder="Nama paket"
                            aria-label="Edit nama paket"
                            className="adm-input rounded-lg px-3 py-2 text-xs"
                        />
                        <input
                            type="number"
                            required
                            min={1000}
                            value={editPrice}
                            onChange={(event) => setEditPrice(event.target.value)}
                            placeholder="Harga IDR"
                            aria-label="Edit harga IDR"
                            className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                        />
                        <input
                            type="number"
                            required
                            min={1}
                            max={365}
                            value={editDays}
                            onChange={(event) => setEditDays(event.target.value)}
                            placeholder="Durasi (hari)"
                            aria-label="Edit durasi hari"
                            className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                        />
                        <div className="flex items-center gap-2 sm:col-span-3">
                            <button
                                type="submit"
                                disabled={busy}
                                className="adm-btn-primary chamfer-sm min-h-9 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                            >
                                Simpan Perubahan
                            </button>
                            <button
                                type="button"
                                onClick={() => setEditingPlan(undefined)}
                                className="adm-btn-secondary min-h-9 rounded-lg px-3.5 py-2 text-xs font-medium"
                            >
                                Batal
                            </button>
                        </div>
                    </form>
                )}
            </AdminExpandPanel>

            <AdminSurface>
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
                                <th className="px-4 py-3 font-semibold">ID</th>
                                <th className="px-4 py-3 font-semibold">Nama Paket</th>
                                <th className="px-4 py-3 font-semibold">Harga</th>
                                <th className="px-4 py-3 font-semibold">Durasi</th>
                                <th className="px-4 py-3 font-semibold">Status</th>
                                <th className="px-4 py-3 font-semibold">Statistik</th>
                                <th className="px-4 py-3 font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <AdminTableSkeleton columns={7} rows={4} />
                            ) : plans.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Belum ada paket. Jalankan seed atau klik Tambah Paket.
                                    </td>
                                </tr>
                            ) : (
                                plans
                                    .slice((page - 1) * pageSize, page * pageSize)
                                    .map((plan) => (
                                    <tr key={plan.id} className="adm-row">
                                        <td className="px-4 py-3.5 font-mono-tech font-medium" style={{ color: 'var(--adm-accent)' }}>
                                            {plan.id}
                                        </td>
                                        <td className="px-4 py-3.5 font-semibold">{plan.name}</td>
                                        <td className="px-4 py-3.5 font-mono-tech font-semibold tabular-nums">
                                            {formatIdr(plan.priceIdr)}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech">{plan.durationDays} hari</td>
                                        <td className="px-4 py-3.5">
                                            <StatusBadge status={plan.isActive ? 'ACTIVE' : 'INACTIVE'} />
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {plan.counts.transactions} tx · {plan.counts.subscriptions} sub
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingPlan(plan);
                                                        setEditName(plan.name);
                                                        setEditPrice(String(plan.priceIdr));
                                                        setEditDays(String(plan.durationDays));
                                                    }}
                                                    className="adm-btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                                                >
                                                    <PencilSimple size={12} aria-hidden="true" />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => void handleToggleActive(plan)}
                                                    className={
                                                        plan.isActive
                                                            ? 'adm-btn-danger rounded-md px-2.5 py-1.5 text-[11px] font-medium'
                                                            : 'adm-btn-primary rounded-md px-2.5 py-1.5 text-[11px]'
                                                    }
                                                >
                                                    {plan.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                                </button>
                                            </div>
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
                    totalItems={plans.length}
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
