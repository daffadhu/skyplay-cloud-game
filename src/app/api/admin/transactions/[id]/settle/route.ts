import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { settlePaidTransaction } from '@/lib/payment-settlement';

const manualSettleSchema = z.object({
    reason: z.string().trim().min(3, 'Alasan manual settle wajib diisi minimal 3 karakter.').max(300),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = manualSettleSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    const transaction = await prisma.transaction.findUnique({
        where: { id },
        include: { plan: true },
    });

    if (!transaction) {
        return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }

    if (transaction.status === 'PAID') {
        return NextResponse.json({ error: 'Transaksi sudah berstatus PAID.' }, { status: 409 });
    }

    const settlement = await settlePaidTransaction({
        transaction,
        paymentMethod: transaction.paymentMethod ?? 'manual_admin',
        paidAt: new Date(),
    });

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'TRANSACTION_MANUAL_SETTLE',
        targetType: 'transaction',
        targetId: transaction.id,
        metadata: {
            orderId: transaction.orderId,
            userId: transaction.userId,
            planId: transaction.planId,
            amountIdr: transaction.amountIdr,
            previousStatus: transaction.status,
            reason: parsed.data.reason,
            idempotent: settlement.idempotent,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        status: 'PAID',
        idempotent: settlement.idempotent,
    });
}
