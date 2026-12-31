import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';

const updateTicketSchema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = updateTicketSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Status tiket tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
        return NextResponse.json({ error: 'Tiket tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.supportTicket.update({
        where: { id },
        data: { status: parsed.data.status },
    });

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
}
