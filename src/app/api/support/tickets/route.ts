import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp, getServerSessionUser } from '@/lib/session';

const supportTicketSchema = z.object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120),
    email: z.string().trim().email('Alamat email tidak valid.').max(180),
    message: z.string().trim().min(10, 'Pesan minimal 10 karakter.').max(4000),
});

export async function POST(request: Request): Promise<NextResponse> {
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

    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? 'Input tidak valid.';
        return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const sessionUser = await getServerSessionUser().catch(() => undefined);

    const ticket = await prisma.supportTicket.create({
        data: {
            userId: sessionUser?.id,
            name: parsed.data.name,
            email: parsed.data.email,
            message: parsed.data.message,
            status: 'OPEN',
        },
        select: {
            id: true,
            status: true,
            createdAt: true,
        },
    });

    const adminEmail = process.env.SUPPORT_ADMIN_EMAIL || 'support@skyplaycloud.id';
    await sendEmail({
        to: adminEmail,
        subject: `[SkyPlay Support #${ticket.id}] Pesan baru dari ${parsed.data.name}`,
        text: `Tiket ID: ${ticket.id}\nNama: ${parsed.data.name}\nEmail: ${parsed.data.email}\nUser ID: ${sessionUser?.id ?? 'Guest'}\n\nPesan:\n${parsed.data.message}`,
        html: `<p><strong>Tiket ID:</strong> ${ticket.id}</p><p><strong>Nama:</strong> ${parsed.data.name}</p><p><strong>Email:</strong> ${parsed.data.email}</p><p><strong>User ID:</strong> ${sessionUser?.id ?? 'Guest'}</p><hr /><p>${parsed.data.message.replaceAll('\n', '<br />')}</p>`,
    }).catch((error: unknown) => {
        console.warn('[support] Failed sending admin notification email:', error);
    });

    return NextResponse.json({ ok: true, ticket }, { status: 201 });
}
