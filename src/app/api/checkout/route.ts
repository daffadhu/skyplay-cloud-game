import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createGorekkShopeePayInvoice, isGorekkConfigured } from '@/lib/gorekk';
import { checkRateLimit } from '@/lib/rate-limit';
import { getServerSessionUser } from '@/lib/session';

const checkoutSchema = z.object({
    planId: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, 'Paket tidak valid.')
        .min(2)
        .max(32),
});

export async function POST(request: Request): Promise<NextResponse> {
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

    const plan = await prisma.plan.findFirst({
        where: { id: parsed.data.planId, isActive: true },
    });

    if (!plan) {
        return NextResponse.json({ error: 'Paket tidak ditemukan atau sedang nonaktif.' }, { status: 404 });
    }

    if (!isGorekkConfigured()) {
        return NextResponse.json(
            {
                error: 'Payment gateway GOREKK ShopeePay belum dikonfigurasi (GOREKK_API_KEY masih kosong di .env.local).',
                code: 'PAYMENT_NOT_CONFIGURED',
            },
            { status: 503 },
        );
    }

    const randomSuffix = randomBytes(4).toString('hex').toUpperCase();
    const orderId = `SKY-${Date.now()}-${randomSuffix}`;

    const transaction = await prisma.transaction.create({
        data: {
            orderId,
            userId: user.id,
            planId: plan.id,
            amountIdr: plan.priceIdr,
            paymentMethod: 'qris_shopeepay',
            status: 'PENDING',
        },
    });

    try {
        const invoice = await createGorekkShopeePayInvoice({
            orderId: transaction.orderId,
            amount: plan.priceIdr,
        });

        await prisma.transaction.update({
            where: { id: transaction.id },
            data: { gatewayRef: invoice.invoiceId },
        });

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
        await prisma.transaction.update({
            where: { id: transaction.id },
            data: { status: 'FAILED' },
        });
        console.error('[checkout] Failed creating GOREKK ShopeePay invoice:', error);
        return NextResponse.json(
            { error: 'Gagal membuat invoice QRIS ShopeePay (GOREKK). Coba lagi.' },
            { status: 502 },
        );
    }
}
