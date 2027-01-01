import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
    createGorekkShopeePayInvoice,
    getGorekkShopeePayInvoiceStatus,
    isGorekkConfigured,
    isGorekkInvoiceMatchingTransaction,
    resolveGorekkImageUrl,
} from '@/lib/gorekk';
import { mapGorekkStatusToTransactionStatus, settlePaidTransaction } from '@/lib/payment-settlement';
import { checkRateLimit } from '@/lib/rate-limit';
import { redisAcquireLock } from '@/lib/redis';
import { getServerSessionUser } from '@/lib/session';
import { PlanModel } from '@/models/plan.model';
import { checkoutSchema, TransactionModel } from '@/models/transaction.model';

const GOREKK_POLL_COOLDOWN_SECONDS = 7;
const ALLOWED_QR_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const CheckoutController = {
    async createInvoice(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Silakan login terlebih dahulu sebelum checkout.' }, { status: 401 });
        }

        const rate = await checkRateLimit('checkout', user.id, 10, 60 * 5);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Terlalu banyak permintaan checkout. Coba lagi sebentar lagi.' },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
            );
        }

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        const parsed = checkoutSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: 'Paket tidak valid.' }, { status: 400 });
        }

        const plan = await PlanModel.findActiveById(parsed.data.planId);
        if (!plan) {
            return NextResponse.json({ error: 'Paket tidak ditemukan atau sedang nonaktif.' }, { status: 404 });
        }

        if (!isGorekkConfigured()) {
            return NextResponse.json(
                {
                    error: 'Layanan pembayaran sedang tidak tersedia. Silakan coba beberapa saat lagi.',
                    code: 'PAYMENT_NOT_CONFIGURED',
                },
                { status: 503 },
            );
        }

        const randomSuffix = randomBytes(4).toString('hex').toUpperCase();
        const orderId = `SKY-${Date.now()}-${randomSuffix}`;
        const transaction = await TransactionModel.createPending({
            orderId,
            userId: user.id,
            planId: plan.id,
            amountIdr: plan.priceIdr,
        });

        try {
            const invoice = await createGorekkShopeePayInvoice({
                orderId: transaction.orderId,
                amount: plan.priceIdr,
            });

            await TransactionModel.attachGatewayRef(transaction.id, invoice.invoiceId);

            return NextResponse.json(
                {
                    orderId: transaction.orderId,
                    invoiceId: invoice.invoiceId,
                    paymentUrl: invoice.paymentUrl,
                    redirectUrl: invoice.paymentUrl,
                    imageUrl: invoice.imageUrl,
                    amountIdr: invoice.amount,
                    expectedAmountIdr: invoice.expectedAmount,
                    expiresAt: invoice.expiresAt,
                    providerOrderSn: invoice.providerOrderSn,
                    planName: plan.name,
                },
                { status: 201 },
            );
        } catch (error: unknown) {
            await TransactionModel.updateStatus(transaction.id, 'FAILED');
            console.error('[checkout] Failed creating GOREKK ShopeePay invoice:', error);
            return NextResponse.json(
                { error: 'Gagal membuat invoice QRIS ShopeePay (GOREKK). Coba lagi.' },
                { status: 502 },
            );
        }
    },

    async getStatus(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const orderId = searchParams.get('orderId')?.trim();
        if (!orderId) {
            return NextResponse.json({ error: 'Parameter orderId wajib diisi.' }, { status: 400 });
        }

        const transaction = await TransactionModel.findByOrderIdWithPlan(orderId);
        if (!transaction || transaction.userId !== user.id) {
            return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
        }

        if (transaction.status === 'PENDING' && transaction.gatewayRef && isGorekkConfigured()) {
            const canPollUpstream = await redisAcquireLock(
                `lock:gorekk:status-poll:${transaction.orderId}`,
                GOREKK_POLL_COOLDOWN_SECONDS,
            );
            if (!canPollUpstream) {
                return NextResponse.json({
                    orderId: transaction.orderId,
                    invoiceId: transaction.gatewayRef,
                    status: transaction.status,
                    amountIdr: transaction.amountIdr,
                    throttled: true,
                });
            }

            try {
                const invoice = await getGorekkShopeePayInvoiceStatus(transaction.gatewayRef);
                const nextStatus = mapGorekkStatusToTransactionStatus(invoice.status);

                if (nextStatus === 'PAID') {
                    const matchCheck = isGorekkInvoiceMatchingTransaction(invoice, transaction);
                    if (!matchCheck.valid) {
                        console.warn('[checkout/status] Invoice mismatch rejected:', {
                            orderId: transaction.orderId,
                            gatewayRef: transaction.gatewayRef,
                            reason: matchCheck.reason,
                        });
                        return NextResponse.json(
                            { error: 'Verifikasi nominal atau order pembayaran tidak sesuai.' },
                            { status: 422 },
                        );
                    }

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
                    await TransactionModel.updateStatus(transaction.id, nextStatus);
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
    },

    async proxyQrImage(request: Request): Promise<NextResponse> {
        const user = await getServerSessionUser();
        if (!user) {
            return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const orderId = searchParams.get('orderId')?.trim();
        if (!orderId) {
            return NextResponse.json({ error: 'Parameter orderId wajib diisi.' }, { status: 400 });
        }

        const transaction = await TransactionModel.findQrOwnerByOrderId(orderId);
        if (!transaction || transaction.userId !== user.id || !transaction.gatewayRef) {
            return NextResponse.json({ error: 'QR invoice tidak ditemukan.' }, { status: 404 });
        }

        const qrUrl = resolveGorekkImageUrl(transaction.gatewayRef);
        try {
            const upstream = await fetch(qrUrl, {
                method: 'GET',
                headers: { Accept: 'image/png,image/*;q=0.9,*/*;q=0.8' },
                cache: 'no-store',
            });

            if (!upstream.ok) {
                return NextResponse.json(
                    { error: `Gagal memuat gambar QRIS (${upstream.status}).` },
                    { status: 502 },
                );
            }

            const contentType = upstream.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
            if (!ALLOWED_QR_IMAGE_TYPES.has(contentType)) {
                return NextResponse.json(
                    { error: 'Format gambar QRIS dari gateway tidak valid.' },
                    { status: 502 },
                );
            }

            const imageBuffer = await upstream.arrayBuffer();
            return new NextResponse(imageBuffer, {
                status: 200,
                headers: {
                    'Content-Type': contentType,
                    'Cache-Control': 'no-store, max-age=0',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': "default-src 'none'",
                },
            });
        } catch (error: unknown) {
            console.error('[checkout/qr] Failed proxying GOREKK QR image:', error);
            return NextResponse.json({ error: 'Tidak dapat mengambil gambar QRIS.' }, { status: 502 });
        }
    },
};
