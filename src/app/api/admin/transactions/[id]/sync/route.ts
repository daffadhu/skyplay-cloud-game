import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { getGorekkShopeePayInvoiceStatus, isGorekkConfigured } from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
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
        return NextResponse.json({
            status: 'PAID',
            message: 'Transaksi sudah berstatus PAID.',
            synced: false,
        });
    }

    if (!transaction.gatewayRef) {
        return NextResponse.json(
            { error: 'Transaksi ini tidak memiliki gatewayRef GOREKK.' },
            { status: 400 },
        );
    }

    if (!isGorekkConfigured()) {
        return NextResponse.json(
            { error: 'GOREKK_API_KEY belum dikonfigurasi di server.' },
            { status: 400 },
        );
    }

    try {
        const invoice = await getGorekkShopeePayInvoiceStatus(transaction.gatewayRef);
        const mappedStatus = mapGorekkStatusToTransactionStatus(invoice.status);

        if (mappedStatus === 'PAID') {
            const settlement = await settlePaidTransaction({
                transaction,
                gatewayRef: invoice.id,
                paidAt: invoice.paidAt ? new Date(invoice.paidAt) : new Date(),
            });

            await recordAdminAuditLog({
                admin: authResult.admin,
                action: 'TRANSACTION_SYNC_GOREKK',
                targetType: 'transaction',
                targetId: transaction.id,
                metadata: {
                    orderId: transaction.orderId,
                    previousStatus: transaction.status,
                    newStatus: 'PAID',
                    idempotent: settlement.idempotent,
                    gatewayRef: invoice.id,
                },
                request,
            });

            return NextResponse.json({
                status: 'PAID',
                message: 'Sinkronisasi berhasil: pembayaran terkonfirmasi PAID dan paket diaktifkan.',
                synced: true,
            });
        }

        if (mappedStatus !== transaction.status) {
            await prisma.transaction.update({
                where: { id: transaction.id },
                data: { status: mappedStatus },
            });

            await recordAdminAuditLog({
                admin: authResult.admin,
                action: 'TRANSACTION_SYNC_GOREKK',
                targetType: 'transaction',
                targetId: transaction.id,
                metadata: {
                    orderId: transaction.orderId,
                    previousStatus: transaction.status,
                    newStatus: mappedStatus,
                    gatewayRef: invoice.id,
                },
                request,
            });
        }

        return NextResponse.json({
            status: mappedStatus,
            message: `Status GOREKK saat ini: ${mappedStatus}.`,
            synced: true,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Gagal menghubungi API GOREKK.';
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
