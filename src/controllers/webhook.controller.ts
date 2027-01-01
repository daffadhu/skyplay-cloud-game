import { NextResponse } from 'next/server';
import {
    getGorekkShopeePayInvoiceStatus,
    isGorekkConfigured,
    isGorekkInvoiceMatchingTransaction,
    verifyGorekkWebhookSignature,
} from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/session';
import { gorekkWebhookSchema, TransactionModel } from '@/models/transaction.model';

export const WebhookController = {
    async handlePaymentWebhook(request: Request): Promise<NextResponse> {
        const clientIp = getClientIp(request);
        const rate = await checkRateLimit('webhook:payment', clientIp, 60, 60);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many webhook requests' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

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
            ? await TransactionModel.findByOrderIdWithPlan(orderId)
            : await TransactionModel.findByGatewayRefWithPlan(invoiceId!);

        if (!transaction) {
            return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
        }

        const targetInvoiceId = transaction.gatewayRef;
        if (!targetInvoiceId) {
            return NextResponse.json({ error: 'Transaction gateway reference is not attached yet' }, { status: 409 });
        }
        if (!isGorekkConfigured()) {
            return NextResponse.json({ error: 'Payment gateway not configured' }, { status: 503 });
        }

        let verifiedStatus: 'pending' | 'paid' | 'expired' | 'cancelled';
        let verifiedPaidAt: Date | undefined;

        try {
            const verifiedInvoice = await getGorekkShopeePayInvoiceStatus(targetInvoiceId);
            const matchCheck = isGorekkInvoiceMatchingTransaction(verifiedInvoice, transaction);
            if (!matchCheck.valid) {
                console.warn('[webhooks/payment] Invoice mismatch rejected:', {
                    orderId: transaction.orderId,
                    gatewayRef: targetInvoiceId,
                    reason: matchCheck.reason,
                });
                return NextResponse.json({ error: 'Invoice verification mismatch' }, { status: 422 });
            }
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
            await TransactionModel.updateStatus(transaction.id, nextStatus, {
                paymentMethod: 'qris_shopeepay',
                gatewayRef: targetInvoiceId,
            });
        }

        return NextResponse.json({ ok: true, status: nextStatus });
    },
};
