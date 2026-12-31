'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MagnifyingGlass, PaperPlaneTilt } from '@phosphor-icons/react';
import { formatWibDateTime } from '@/lib/admin-format';
import { StatusBadge } from '@/components/admin/status.badge';
import {
    AdminExpandPanel,
    AdminFeedbackBanner,
    AdminFilterTabs,
    AdminPageHeader,
    AdminPagination,
    AdminSurface,
} from '@/components/admin/admin.primitives';

interface AdminTicket {
    id: string;
    name: string;
    email: string;
    message: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
    createdAt: string;
    user?: { id: string; name: string; email: string };
}

const STATUS_TABS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

export default function AdminTicketsPage() {
    const [tickets, setTickets] = useState<AdminTicket[]>([]);
    const [statusFilter, setStatusFilter] = useState<StatusTab>('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedTicket, setSelectedTicket] = useState<AdminTicket | undefined>(undefined);
    const [replySubject, setReplySubject] = useState('Balasan Support SkyPlay Cloud');
    const [replyMessage, setReplyMessage] = useState('');
    const [nextStatus, setNextStatus] = useState<'IN_PROGRESS' | 'RESOLVED'>('RESOLVED');
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadTickets = useCallback(async (): Promise<void> => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (statusFilter !== 'ALL') {
                params.set('status', statusFilter);
            }
            if (search.trim()) {
                params.set('q', search.trim());
            }
            const response = await fetch(`/api/admin/tickets?${params.toString()}`, { cache: 'no-store' });
            const json = (await response.json()) as { tickets?: AdminTicket[]; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memuat tiket support.');
            }
            setTickets(json.tickets ?? []);
            setPage(1);
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memuat tiket support.',
            });
        } finally {
            setLoading(false);
        }
    }, [search, statusFilter]);

    useEffect(() => {
        void loadTickets();
    }, [loadTickets]);

    async function handleStatusChange(ticketId: string, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'): Promise<void> {
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/tickets/${ticketId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            const json = (await response.json()) as { error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal memperbarui status tiket.');
            }
            setFeedback({ type: 'ok', text: `Status tiket diubah ke ${status}.` });
            await loadTickets();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal memperbarui status tiket.',
            });
        } finally {
            setBusy(false);
        }
    }

    async function handleSendReply(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();
        if (!selectedTicket) {
            return;
        }
        setBusy(true);
        setFeedback(undefined);
        try {
            const response = await fetch(`/api/admin/tickets/${selectedTicket.id}/reply`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    subject: replySubject,
                    replyMessage,
                    nextStatus,
                }),
            });
            const json = (await response.json()) as { emailPreview?: boolean; error?: string };
            if (!response.ok) {
                throw new Error(json.error ?? 'Gagal mengirim balasan.');
            }
            setFeedback({
                type: 'ok',
                text: json.emailPreview
                    ? `Status tiket diperbarui ke ${nextStatus}. RESEND_API_KEY belum di-set (balasan dicatat di log dev).`
                    : `Balasan email terkirim ke ${selectedTicket.email} dan status diubah ke ${nextStatus}.`,
            });
            setSelectedTicket(undefined);
            setReplyMessage('');
            await loadTickets();
        } catch (err: unknown) {
            setFeedback({
                type: 'err',
                text: err instanceof Error ? err.message : 'Gagal mengirim balasan.',
            });
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-6">
            <AdminPageHeader
                title="Support Ticket Inbox"
                subtitle="Kelola laporan pengguna dari halaman /support dan kirim balasan langsung via email."
            />

            <AdminFeedbackBanner feedback={feedback} onDismiss={() => setFeedback(undefined)} />

            <AdminExpandPanel
                open={Boolean(selectedTicket)}
                onClose={() => setSelectedTicket(undefined)}
            >
                {selectedTicket && (
                    <form onSubmit={(event) => void handleSendReply(event)} className="space-y-3.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold">
                                Balas ke {selectedTicket.name}{' '}
                                <span className="font-mono-tech text-xs" style={{ color: 'var(--adm-accent)' }}>
                                    ({selectedTicket.email})
                                </span>
                            </p>
                            <button
                                type="button"
                                onClick={() => setSelectedTicket(undefined)}
                                className="adm-btn-secondary rounded-md px-2.5 py-1 text-xs"
                            >
                                Tutup
                            </button>
                        </div>
                        <p
                            className="rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed"
                            style={{
                                backgroundColor: 'var(--adm-bg-panel)',
                                borderColor: 'var(--adm-border)',
                                color: 'var(--adm-muted)',
                            }}
                        >
                            {selectedTicket.message}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-[1fr_196px]">
                            <input
                                type="text"
                                required
                                value={replySubject}
                                onChange={(event) => setReplySubject(event.target.value)}
                                placeholder="Subjek email"
                                aria-label="Subjek email balasan"
                                className="adm-input rounded-lg px-3 py-2 text-xs"
                            />
                            <select
                                value={nextStatus}
                                onChange={(event) => setNextStatus(event.target.value as 'IN_PROGRESS' | 'RESOLVED')}
                                aria-label="Status tiket setelah dibalas"
                                className="adm-input rounded-lg px-3 py-2 text-xs"
                            >
                                <option value="RESOLVED">Tandai RESOLVED</option>
                                <option value="IN_PROGRESS">Tandai IN_PROGRESS</option>
                            </select>
                        </div>
                        <textarea
                            required
                            minLength={5}
                            rows={4}
                            value={replyMessage}
                            onChange={(event) => setReplyMessage(event.target.value)}
                            placeholder="Tulis balasan ke pengguna..."
                            aria-label="Isi balasan email"
                            className="adm-input w-full rounded-lg p-3 text-xs"
                        />
                        <button
                            type="submit"
                            disabled={busy}
                            className="adm-btn-primary chamfer-sm inline-flex min-h-10 items-center gap-2 px-4 py-2 font-mono-tech text-xs uppercase tracking-wider"
                        >
                            <PaperPlaneTilt size={14} aria-hidden="true" />
                            <span>Kirim Balasan Email</span>
                        </button>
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
                        layoutGroupId="ticket-status-tab"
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
                            placeholder="Cari pengirim, email, atau pesan..."
                            aria-label="Cari tiket support"
                            className="adm-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
                        />
                    </div>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--adm-border)' }}>
                    {loading ? (
                        <div className="space-y-3 p-5">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="rounded-lg border p-4" style={{ borderColor: 'var(--adm-border)' }}>
                                    <div className="adm-skeleton h-4 w-48 rounded" />
                                    <div className="adm-skeleton mt-2.5 h-3.5 w-full rounded" />
                                    <div className="adm-skeleton mt-1.5 h-3.5 w-2/3 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : tickets.length === 0 ? (
                        <p className="px-4 py-12 text-center text-xs" style={{ color: 'var(--adm-muted)' }}>
                            Tidak ada tiket support yang cocok dengan filter saat ini.
                        </p>
                    ) : (
                        tickets
                            .slice((page - 1) * pageSize, page * pageSize)
                            .map((ticket) => (
                            <article
                                key={ticket.id}
                                className="adm-row flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-start"
                            >
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold">{ticket.name}</span>
                                        <span className="font-mono-tech text-xs" style={{ color: 'var(--adm-muted)' }}>
                                            {ticket.email}
                                        </span>
                                        <StatusBadge status={ticket.status} />
                                    </div>
                                    <p className="text-xs leading-relaxed" style={{ color: 'var(--adm-text)' }}>
                                        {ticket.message}
                                    </p>
                                    <p className="font-mono-tech text-[11px]" style={{ color: 'var(--adm-muted)' }}>
                                        {formatWibDateTime(ticket.createdAt)}
                                    </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <select
                                        aria-label={`Ubah status tiket ${ticket.name}`}
                                        value={ticket.status}
                                        disabled={busy}
                                        onChange={(event) =>
                                            void handleStatusChange(
                                                ticket.id,
                                                event.target.value as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED',
                                            )
                                        }
                                        className="adm-input rounded-lg px-2.5 py-1.5 font-mono-tech text-[11px]"
                                    >
                                        <option value="OPEN">OPEN</option>
                                        <option value="IN_PROGRESS">IN_PROGRESS</option>
                                        <option value="RESOLVED">RESOLVED</option>
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedTicket(ticket);
                                            setReplySubject(`Balasan Support SkyPlay Cloud: ${ticket.name}`);
                                            setReplyMessage('');
                                        }}
                                        className="adm-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px]"
                                    >
                                        <PaperPlaneTilt size={12} aria-hidden="true" />
                                        <span>Balas Email</span>
                                    </button>
                                </div>
                            </article>
                        ))
                    )}
                </div>
                <AdminPagination
                    page={page}
                    pageSize={pageSize}
                    totalItems={tickets.length}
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
