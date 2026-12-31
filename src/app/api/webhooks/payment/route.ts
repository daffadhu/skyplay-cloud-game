import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
    getGorekkShopeePayInvoiceStatus,
    isGorekkConfigured,
    verifyGorekkWebhookSignature,
} from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';

const gorekkWebhookSchema = z.object({
    id: z.string().min(1).optional(),
    invoice_id: z.string().min(1).optional(),
    order_id: z.string().min(1).optional(),
    status: z.string().min(1),
    amount: z.number().optional(),
    expected_amount: z.number().optional(),
    tx_id: z.string().optional(),
    paid_at: z.string().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('x-signature') ?? undefined;

    if (!verifyGorekkWebhookSignature(rawBody, signatureHeader)) {
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 403 });
    }

    let body: unknown;
    try {
        body = JSON.parse(rawBody);
    } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = gorekkWebhookSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
    }

    const payload = parsed.data;
    const invoiceId = payload.id ?? payload.invoice_id;
    const orderId = payload.order_id;

    if (!invoiceId && !orderId) {
        return NextResponse.json({ error: 'Missing invoice id or order_id' }, { status: 400 });
    }

    const transaction = orderId
        ? await prisma.transaction.findUnique({
              where: { orderId },
              include: { plan: true },
          })
        : await prisma.transaction.findFirst({
              where: { gatewayRef: invoiceId },
              include: { plan: true },
          });

    if (!transaction) {
        return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    const targetInvoiceId = transaction.gatewayRef ?? invoiceId;
    if (!targetInvoiceId || !isGorekkConfigured()) {
        return NextResponse.json({ error: 'Payment gateway not configured' }, { status: 503 });
    }

    let verifiedStatus: 'pending' | 'paid' | 'expired' | 'cancelled';
    let verifiedPaidAt: Date | undefined;

    try {
        const verifiedInvoice = await getGorekkShopeePayInvoiceStatus(targetInvoiceId);
        verifiedStatus = verifiedInvoice.status;
        if (verifiedInvoice.paidAt) {
            const parsedDate = new Date(verifiedInvoice.paidAt);
            if (!Number.isNaN(parsedDate.getTime())) {
                verifiedPaidAt = parsedDate;
            }
        }
    } catch (error: unknown) {
        console.error('[webhooks/payment] Failed verifying ShopeePay invoice with GOREKK:', error);
        return NextResponse.json({ error: 'Failed to verify invoice status' }, { status: 502 });
    }

    const nextStatus = mapGorekkStatusToTransactionStatus(verifiedStatus);

    if (nextStatus === 'PAID') {
        const result = await settlePaidTransaction({
            transaction,
            paymentMethod: 'qris_shopeepay',
            gatewayRef: targetInvoiceId,
            paidAt: verifiedPaidAt,
        });
        return NextResponse.json({ ok: true, status: 'PAID', idempotent: result.idempotent });
    }

    if (transaction.status !== 'PAID' && nextStatus !== transaction.status) {
        await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
                status: nextStatus,
                paymentMethod: 'qris_shopeepay',
                gatewayRef: targetInvoiceId,
            },
        });
    }

    return NextResponse.json({ ok: true, status: nextStatus });
}
