import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getGorekkShopeePayInvoiceStatus, isGorekkConfigured } from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';
import { getServerSessionUser } from '@/lib/session';

export async function GET(request: Request): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId')?.trim();
    if (!orderId) {
        return NextResponse.json({ error: 'Parameter orderId wajib diisi.' }, { status: 400 });
    }

    const transaction = await prisma.transaction.findUnique({
        where: { orderId },
        include: { plan: true },
    });

    if (!transaction || transaction.userId !== user.id) {
        return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }

    if (transaction.status === 'PENDING' && transaction.gatewayRef && isGorekkConfigured()) {
        try {
            const invoice = await getGorekkShopeePayInvoiceStatus(transaction.gatewayRef);
            const nextStatus = mapGorekkStatusToTransactionStatus(invoice.status);

            if (nextStatus === 'PAID') {
                const paidAt = invoice.paidAt ? new Date(invoice.paidAt) : new Date();
                await settlePaidTransaction({
                    transaction,
                    paymentMethod: 'qris_shopeepay',
                    gatewayRef: invoice.id,
                    paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt,
                });
                return NextResponse.json({
                    orderId: transaction.orderId,
                    invoiceId: invoice.id,
                    status: 'PAID',
                    amountIdr: transaction.amountIdr,
                    expectedAmountIdr: invoice.expectedAmount || transaction.amountIdr,
                    paidAt: invoice.paidAt ?? new Date().toISOString(),
                    paymentUrl: invoice.paymentUrl,
                    imageUrl: invoice.imageUrl,
                });
            }

            if (nextStatus !== transaction.status) {
                await prisma.transaction.update({
                    where: { id: transaction.id },
                    data: { status: nextStatus },
                });
                return NextResponse.json({
                    orderId: transaction.orderId,
                    invoiceId: invoice.id,
                    status: nextStatus,
                    amountIdr: transaction.amountIdr,
                    expectedAmountIdr: invoice.expectedAmount || transaction.amountIdr,
                    paymentUrl: invoice.paymentUrl,
                    imageUrl: invoice.imageUrl,
                });
            }

            return NextResponse.json({
                orderId: transaction.orderId,
                invoiceId: invoice.id,
                status: transaction.status,
                amountIdr: transaction.amountIdr,
                expectedAmountIdr: invoice.expectedAmount || transaction.amountIdr,
                expiresAt: invoice.expiresAt,
                paymentUrl: invoice.paymentUrl,
                imageUrl: invoice.imageUrl,
            });
        } catch (error: unknown) {
            console.error('[checkout/status] Failed checking GOREKK invoice:', error);
        }
    }

    return NextResponse.json({
        orderId: transaction.orderId,
        invoiceId: transaction.gatewayRef ?? undefined,
        status: transaction.status,
        amountIdr: transaction.amountIdr,
        paidAt: transaction.paidAt ? transaction.paidAt.toISOString() : undefined,
    });
}
