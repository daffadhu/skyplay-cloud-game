'use client';

import { useCallback, useEffect, useState } from 'react';
import { MagnifyingGlass, Shield, SignOut } from '@phosphor-icons/react';
import { formatWibDate } from '@/lib/admin-format';
import { StatusBadge } from '@/components/admin/status.badge';
import {
    AdminFeedbackBanner,
    AdminFilterTabs,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
    AdminTableSkeleton,
} from '@/components/admin/admin.primitives';

interface AdminUserRow {
    id: string;
    name: string;
    email: string;
    phone?: string;
    role: 'USER' | 'ADMIN';
    emailVerified: boolean;
    createdAt: string;
    providers: string[];
    activePlan?: {
        planName: string;
        endsAt: string;
    };
    sessionPreference?: {
        targetDevice: string;
        serverNode: string;
        resolution: string;
    };
    counts: {
        transactions: number;
        sessions: number;
        favorites: number;
        supportTickets: number;
    };
}

const ROLE_TABS = ['ALL', 'USER', 'ADMIN'] as const;
type RoleTab = (typeof ROLE_TABS)[number];

function getUserInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
        return 'US';
    }
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminUsersPage() {
    const [users, setUsers] = useState<AdminUserRow[]>([]);
    const [roleFilter, setRoleFilter] = useState<RoleTab>('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | undefined>(undefined);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadUsers = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (roleFilter !== 'ALL') {
                params.set('role', roleFilter);
            }
            if (search.trim()) {
                params.set('q', search.trim());
            }
            const response = await fetch(`/api/admin/users?${params.toString()}`, { cache: 'no-store' });
            const json = (await response.json()) as { users?: AdminUserRow[]; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat daftar user.');
            }
            setUsers(json.users ?? []);
            setPage(1);
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat daftar user.',
            });
        } finally {
            setLoading(false);
        }
    }, [roleFilter, search]);

    useEffect(() => {
        void loadUsers();
    }, [loadUsers]);

    async function handleToggleRole(user: AdminUserRow): Promise<void> {
        const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
        if (!window.confirm(`Ubah role ${user.email} menjadi ${nextRole}?`)) {
            return;
        }
        setBusyId(user.id);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/users/${user.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: nextRole }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal mengubah role user.');
            }
            setFeedback({ type: 'ok', text: `Role ${user.email} diubah menjadi ${nextRole}.` });
            await loadUsers();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal mengubah role user.',
            });
        } finally {
            setBusyId(undefined);
        }
    }

    async function handleRevokeSessions(user: AdminUserRow): Promise<void> {
        if (!window.confirm(`Force logout semua sesi aktif milik ${user.email}?`)) {
            return;
        }
        setBusyId(user.id);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/users/${user.id}/revoke-sessions`, {
                method: 'POST',
            });
            const json = (await response.json()) as { revokedCount?: number; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal menghapus sesi user.');
            }
            setFeedback({
                type: 'ok',
                text: `${json.revokedCount ?? 0} sesi aktif milik ${user.email} telah dihapus.`,
            });
            await loadUsers();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal menghapus sesi user.',
            });
        } finally {
            setBusyId(undefined);
        }
    }

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Manajemen User"
                subtitle="Cari akun, lihat paket aktif & preferensi node, atur role admin, atau force logout sesi."
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <AdminSurface>
                <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5"
                    style={{ borderColor: 'var(--adm-border)' }}
                >
                    <AdminFilterTabs
                        tabs={ROLE_TABS}
                        value={roleFilter}
                        onChange={setRoleFilter}
                        layoutGroupId="user-role-tab"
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
                            placeholder="Cari nama, email, atau nomor HP..."
                            aria-label="Cari user"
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
                                <th className="px-4 py-3 font-semibold">Role</th>
                                <th className="px-4 py-3 font-semibold">Paket Aktif</th>
                                <th className="px-4 py-3 font-semibold">Aktivitas</th>
                                <th className="px-4 py-3 font-semibold">Terdaftar</th>
                                <th className="px-4 py-3 font-semibold">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <AdminTableSkeleton columns={6} rows={5} />
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center" style={{ color: 'var(--adm-muted)' }}>
                                        Tidak ada user yang cocok dengan pencarian.
                                    </td>
                                </tr>
                            ) : (
                                users
                                    .slice((page - 1) * pageSize, page * pageSize)
                                    .map((user) => (
                                    <tr key={user.id} className="adm-row">
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <span
                                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-tech text-[11px] font-bold"
                                                    style={{
                                                        backgroundColor: 'var(--adm-bg-panel)',
                                                        borderColor: 'var(--adm-border)',
                                                        color: user.role === 'ADMIN' ? 'var(--adm-accent)' : 'var(--adm-text)',
                                                    }}
                                                >
                                                    {getUserInitials(user.name)}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">{user.name}</p>
                                                    <p className="truncate text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                        {user.email}
                                                        {user.providers.length > 0 ? ` · ${user.providers.join(', ')}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <StatusBadge status={user.role} />
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {user.activePlan ? (
                                                <div>
                                                    <p className="font-medium">{user.activePlan.planName}</p>
                                                    <p className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                        s/d {formatWibDate(user.activePlan.endsAt)}
                                                    </p>
                                                </div>
                                            ) : (
                                                <span className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                                    Free
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {user.counts.transactions} tx · {user.counts.sessions} sesi
                                            {user.sessionPreference ? ` · ${user.sessionPreference.serverNode.toUpperCase()}` : ''}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                            {formatWibDate(user.createdAt)}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={busyId === user.id}
                                                    onClick={() => void handleToggleRole(user)}
                                                    className="adm-btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                                                >
                                                    <Shield size={12} aria-hidden="true" />
                                                    <span>{user.role === 'ADMIN' ? 'Set USER' : 'Set ADMIN'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === user.id}
                                                    onClick={() => void handleRevokeSessions(user)}
                                                    className="adm-btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
                                                    style={{ color: 'var(--adm-warning)' }}
                                                >
                                                    <SignOut size={12} aria-hidden="true" />
                                                    <span>Force Logout</span>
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
                    totalItems={users.length}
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
