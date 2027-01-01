import type { Plan, Transaction, TransactionStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { redisAcquireLock, redisDel } from '@/lib/redis';
import type { GorekkInvoiceStatus } from '@/lib/gorekk';

const WEBHOOK_LOCK_TTL_SECONDS = 60 * 60 * 24;

export type TransactionWithPlan = Transaction & { plan: Plan };

export function mapGorekkStatusToTransactionStatus(status: GorekkInvoiceStatus): TransactionStatus {
    if (status === 'paid') {
        return 'PAID';
    }
    if (status === 'expired') {
        return 'EXPIRED';
    }
    if (status === 'cancelled') {
        return 'FAILED';
    }
    return 'PENDING';
}

export async function settlePaidTransaction(params: {
    transaction: TransactionWithPlan;
    paymentMethod?: string;
    gatewayRef?: string;
    paidAt?: Date;
}): Promise<{ idempotent: boolean }> {
    const { transaction } = params;
    const lockKey = `lock:webhook:${transaction.orderId}`;
    const acquired = await redisAcquireLock(lockKey, WEBHOOK_LOCK_TTL_SECONDS);

    if (!acquired || transaction.status === 'PAID') {
        return { idempotent: true };
    }

    const now = params.paidAt ?? new Date();

    try {
        await prisma.$transaction(async (tx) => {
            const updated = await tx.transaction.updateMany({
                where: {
                    id: transaction.id,
                    status: { not: 'PAID' },
                },
                data: {
                    status: 'PAID',
                    paymentMethod: params.paymentMethod ?? transaction.paymentMethod ?? 'qris_shopeepay',
                    gatewayRef: params.gatewayRef ?? transaction.gatewayRef,
                    paidAt: now,
                },
            });

            if (updated.count === 0) {
                return;
            }

            const activeSubscription = await tx.subscription.findFirst({
                where: {
                    userId: transaction.userId,
                    status: 'ACTIVE',
                    endsAt: { gt: now },
                },
                include: {
                    plan: { select: { priceIdr: true } },
                },
                orderBy: { endsAt: 'desc' },
            });

            const durationMs = transaction.plan.durationDays * 24 * 60 * 60 * 1000;

            if (activeSubscription) {
                const extendedEndsAt = new Date(activeSubscription.endsAt.getTime() + durationMs);
                const nextPlanId =
                    transaction.plan.priceIdr >= activeSubscription.plan.priceIdr
                        ? transaction.planId
                        : activeSubscription.planId;
                await tx.subscription.update({
                    where: { id: activeSubscription.id },
                    data: {
                        planId: nextPlanId,
                        endsAt: extendedEndsAt,
                    },
                });
                return;
            }

            await tx.subscription.create({
                data: {
                    userId: transaction.userId,
                    planId: transaction.planId,
                    status: 'ACTIVE',
                    startsAt: now,
                    endsAt: new Date(now.getTime() + durationMs),
                },
            });
        });
    } catch (error: unknown) {
        await redisDel(lockKey);
        throw error;
    }

    await redisDel(`cache:sub:${transaction.userId}`);
    return { idempotent: false };
}
