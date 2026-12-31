import type { Prisma, Subscription, SubscriptionStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const VALID_STATUSES: ReadonlySet<string> = new Set(['ACTIVE', 'EXPIRED', 'CANCELED']);

export const cancelSubscriptionSchema = z.object({
    action: z.enum(['CANCEL']),
    reason: z.string().trim().min(3, 'Alasan pembatalan wajib diisi minimal 3 karakter.').max(300),
});

export const grantSubscriptionSchema = z.object({
    userEmail: z.string().trim().email('Email user tidak valid.'),
    planId: z.string().trim().min(1, 'Plan wajib dipilih.'),
    customDays: z.number().int().min(1).max(365).optional(),
    reason: z.string().trim().min(3, 'Alasan pemberian paket wajib diisi minimal 3 karakter.').max(300),
});

export const SubscriptionModel = {
    async listForAdmin(params: { status: string; query: string }) {
        const where: Prisma.SubscriptionWhereInput = {};
        if (VALID_STATUSES.has(params.status)) {
            where.status = params.status as SubscriptionStatus;
        }
        if (params.query.length > 0) {
            where.OR = [
                { user: { email: { contains: params.query, mode: 'insensitive' } } },
                { user: { name: { contains: params.query, mode: 'insensitive' } } },
                { plan: { name: { contains: params.query, mode: 'insensitive' } } },
            ];
        }

        const subscriptions = await prisma.subscription.findMany({
            where,
            take: 150,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, email: true } },
                plan: { select: { id: true, name: true, durationDays: true, priceIdr: true } },
            },
        });

        return subscriptions.map((sub) => ({
            id: sub.id,
            status: sub.status,
            startsAt: sub.startsAt.toISOString(),
            endsAt: sub.endsAt.toISOString(),
            createdAt: sub.createdAt.toISOString(),
            user: sub.user,
            plan: sub.plan,
        }));
    },

    async findById(id: string): Promise<Subscription | undefined> {
        const subscription = await prisma.subscription.findUnique({ where: { id } });
        return subscription ?? undefined;
    },

    async cancel(subscription: Subscription): Promise<Subscription> {
        const now = new Date();
        return prisma.subscription.update({
            where: { id: subscription.id },
            data: {
                status: 'CANCELED',
                endsAt: subscription.endsAt > now ? now : subscription.endsAt,
            },
        });
    },

    async grantOrExtend(params: {
        userId: string;
        planId: string;
        days: number;
    }): Promise<{ id: string; mode: 'extended' | 'created'; endsAt: Date }> {
        const durationMs = params.days * 24 * 60 * 60 * 1000;
        const now = new Date();

        const activeSub = await prisma.subscription.findFirst({
            where: {
                userId: params.userId,
                status: 'ACTIVE',
                endsAt: { gt: now },
            },
            orderBy: { endsAt: 'desc' },
        });

        if (activeSub) {
            const endsAt = new Date(activeSub.endsAt.getTime() + durationMs);
            await prisma.subscription.update({
                where: { id: activeSub.id },
                data: { planId: params.planId, endsAt },
            });
            return { id: activeSub.id, mode: 'extended', endsAt };
        }

        const endsAt = new Date(now.getTime() + durationMs);
        const created = await prisma.subscription.create({
            data: {
                userId: params.userId,
                planId: params.planId,
                status: 'ACTIVE',
                startsAt: now,
                endsAt,
            },
        });
        return { id: created.id, mode: 'created', endsAt };
    },
};
