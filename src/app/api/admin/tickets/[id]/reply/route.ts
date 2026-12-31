import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const replyTicketSchema = z.object({
    subject: z.string().trim().min(3).max(160).optional(),
    replyMessage: z.string().trim().min(5, 'Balasan minimal 5 karakter.').max(4000),
    nextStatus: z.enum(['IN_PROGRESS', 'RESOLVED']).default('RESOLVED'),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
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

    const { id } = await context.params;
    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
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

    await prisma.supportTicket.update({
        where: { id: ticket.id },
        data: { status: parsed.data.nextStatus },
    });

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
}
