'use client';

import { useCallback, useEffect, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { formatWibDateTime } from '@/lib/admin-format';
import {
    AdminFeedbackBanner,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';

interface AuditLogItem {
    id: string;
    adminEmail: string;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    createdAt: string;
}

const ACTION_FILTERS = [
    'ALL',
    'TRANSACTION_MANUAL_SETTLE',
    'TRANSACTION_SYNC_GOREKK',
    'SUBSCRIPTION_GRANT',
    'SUBSCRIPTION_CANCEL',
    'USER_ROLE_CHANGE',
    'USER_REVOKE_SESSIONS',
    'PLAN_CREATE',
    'PLAN_UPDATE',
    'GAME_CREATE',
    'GAME_UPDATE',
    'GAME_SLUG_CHANGE',
    'GAME_DELETE',
    'TICKET_UPDATE_STATUS',
    'TICKET_REPLY_EMAIL',
] as const;

export default function AdminAuditLogsPage() {
    const [logs, setLogs] = useState<AuditLogItem[]>([]);
    const [actionFilter, setActionFilter] = useState<string>('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadLogs = useCallback(async (): Promise<void> => {
        setLoading(true);
        setError(undefined);
        try {
            const params = new URLSearchParams();
            if (actionFilter !== 'ALL') {
                params.set('action', actionFilter);
            }
            if (search.trim()) {
                params.set('q', search.trim());
            }
            const response = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
                cache: 'no-store',
            });
            const json = (await response.json()) as { logs?: AuditLogItem[]; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat audit log.');
            }
            setLogs(json.logs ?? []);
            setPage(1);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Gagal memuat audit log.');
        } finally {
            setLoading(false);
        }
    }, [actionFilter, search]);

    useEffect(() => {
        void loadLogs();
    }, [loadLogs]);

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Audit Log Admin"
                subtitle="Rekam jejak seluruh aksi administratif pada transaksi, paket, user, dan tiket."
            />

            <AdminFeedbackBanner
                feedback={error ? { type: 'err', text: error } : undefined}
                onDismiss={() => setError(undefined)}
            />

            <AdminSurface>
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <select
                        aria-label="Filter aksi audit log"
                        value={actionFilter}
                        onChange={(event) => setActionFilter(event.target.value)}
                        className="adm-input rounded-lg px-3 py-2 font-mono-tech text-xs"
                    >
                        {ACTION_FILTERS.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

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
                            placeholder="Cari email admin atau target ID..."
                            aria-label="Cari audit log"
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
                                <th className="px-4 py-3 font-semibold">Waktu</th>
                                <th className="px-4 py-3 font-semibold">Admin</th>
                                <th className="px-4 py-3 font-semibold">Aksi</th>
                                <th className="px-4 py-3 font-semibold">Target</th>
                                <th className="px-4 py-3 font-semibold">Detail</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <AdminTableSkeleton columns={5} rows={6} />
                            ) : logs.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Belum ada riwayat aksi admin yang tercatat.
                                    </td>
                                </tr>
                            ) : (
                                logs
                                    .slice((page - 1) * pageSize, page * pageSize)
                                    .map((log) => (
                                    <tr key={log.id} className="adm-row align-top">
                                        <td
                                            className="px-4 py-3.5 font-mono-tech text-[11px] whitespace-nowrap"
                                            style={{ color: 'var(--adm-muted)' }}
                                        >
                                            {formatWibDateTime(log.createdAt)}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <p className="font-medium">{log.adminEmail}</p>
                                            {log.ipAddress && (
                                                <p className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                    {log.ipAddress}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className="inline-block rounded-md border px-2 py-0.5 font-mono-tech text-[11px] font-semibold"
                                                style={{
                                                    backgroundColor: 'var(--adm-accent-soft)',
                                                    borderColor: 'var(--adm-border)',
                                                    color: 'var(--adm-accent)',
                                                }}
                                            >
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {log.targetType}:{log.targetId}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px] break-all" style={{ color: 'var(--adm-muted)' }}>
                                            {log.metadata ? JSON.stringify(log.metadata) : '-'}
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
                    totalItems={logs.length}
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
