import { NextResponse } from 'next/server';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { sendEmail } from '@/lib/email';
import { replyTicketSchema, TicketModel, updateTicketStatusSchema } from '@/models/ticket.model';

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export const AdminTicketController = {
    async list(request: Request): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const url = new URL(request.url);
        const tickets = await TicketModel.listForAdmin({
            status: url.searchParams.get('status')?.toUpperCase() ?? 'ALL',
            query: url.searchParams.get('q')?.trim() ?? '',
        });

        return NextResponse.json({ tickets });
    },

    async updateStatus(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = updateTicketStatusSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Status tiket tidak valid.' },
                { status: 400 },
            );
        }

        const existing = await TicketModel.findById(id);
        if (!existing) {
            return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
        }

        const updated = await TicketModel.updateStatus(id, parsed.data.status);
        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'TICKET_UPDATE_STATUS',
            targetType: 'ticket',
            targetId: updated.id,
            metadata: {
                email: existing.email,
                previousStatus: existing.status,
                newStatus: updated.status,
            },
            request,
        });

        return NextResponse.json({ ok: true, status: updated.status });
    },

    async reply(request: Request, id: string): Promise<NextResponse> {
        const authResult = await requireAdminApi();
        if (authResult.errorResponse) {
            return authResult.errorResponse;
        }

        const body: unknown = await request.json().catch(() => ({}));
        const parsed = replyTicketSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
                { status: 400 },
            );
        }

        const ticket = await TicketModel.findById(id);
        if (!ticket) {
            return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
        }

        const subject = parsed.data.subject ?? 'Balasan Support SkyPlay Cloud';
        const safeReplyHtml = escapeHtml(parsed.data.replyMessage).replace(/\n/g, '<br>');

        const emailResult = await sendEmail({
            to: ticket.email,
            subject,
            text: `Halo ${ticket.name},\n\n${parsed.data.replyMessage}\n\n— Tim Support SkyPlay Cloud`,
            html: `<p>Halo <strong>${escapeHtml(ticket.name)}</strong>,</p><p>${safeReplyHtml}</p><hr><p style="font-size:12px;color:#666;">Tim Support SkyPlay Cloud</p>`,
        });

        await TicketModel.updateStatus(ticket.id, parsed.data.nextStatus);
        await recordAdminAuditLog({
            admin: authResult.admin,
            action: 'TICKET_REPLY_EMAIL',
            targetType: 'ticket',
            targetId: ticket.id,
            metadata: {
                to: ticket.email,
                subject,
                nextStatus: parsed.data.nextStatus,
                emailSent: emailResult.sent,
                emailPreview: emailResult.preview,
            },
            request,
        });

        return NextResponse.json({
            ok: true,
            status: parsed.data.nextStatus,
            emailSent: emailResult.sent,
            emailPreview: emailResult.preview,
        });
    },
};
