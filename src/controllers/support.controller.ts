import { NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';
import { escapeHtml } from '@/lib/html';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp, getServerSessionUser } from '@/lib/session';
import { createSupportTicketSchema, TicketModel } from '@/models/ticket.model';

export const SupportController = {
    async createTicket(request: Request): Promise<NextResponse> {
        const ip = getClientIp(request);
        const rate = await checkRateLimit('support_tickets', ip, 5, 60 * 10);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak tiket dikirim. Coba lagi beberapa menit lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const parsed = createSupportTicketSchema.safeParse(body);
        if (!parsed.success) {
            const firstIssue = parsed.error.issues[0]?.message ?? 'Input tidak valid.';
            return NextResponse.json({ error: firstIssue }, { status: 400 });
        }

        const sessionUser = await getServerSessionUser().catch(() => undefined);
        const ticket = await TicketModel.create({
            userId: sessionUser?.id,
            name: parsed.data.name,
            email: parsed.data.email,
            message: parsed.data.message,
        });

        const adminEmail = process.env.SUPPORT_ADMIN_EMAIL || 'support@skyplaycloud.id';
        const safeTicketId = escapeHtml(ticket.id);
        const safeName = escapeHtml(parsed.data.name);
        const safeEmail = escapeHtml(parsed.data.email);
        const safeUserId = escapeHtml(sessionUser?.id ?? 'Guest');
        const safeMessageHtml = escapeHtml(parsed.data.message).replaceAll('\n', '<br />');

        await sendEmail({
            to: adminEmail,
            subject: `[SkyPlay Support #${ticket.id}] Pesan baru dari ${parsed.data.name}`,
            text: `Tiket ID: ${ticket.id}\nNama: ${parsed.data.name}\nEmail: ${parsed.data.email}\nUser ID: ${sessionUser?.id ?? 'Guest'}\n\nPesan:\n${parsed.data.message}`,
            html: `<p><strong>Tiket ID:</strong> ${safeTicketId}</p><p><strong>Nama:</strong> ${safeName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>User ID:</strong> ${safeUserId}</p><hr /><p>${safeMessageHtml}</p>`,
        }).catch((error: unknown) => {
            console.warn('[support] Failed sending admin notification email:', error);
        });

        return NextResponse.json({ ok: true, ticket }, { status: 201 });
    },
};
