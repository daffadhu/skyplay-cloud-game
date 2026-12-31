import { prisma } from '@/lib/prisma';
import { redisDel, redisGet, redisSet } from '@/lib/redis';
import type { ActivePlanRecord } from '@/lib/plan-format';

export type { ActivePlanRecord } from '@/lib/plan-format';

const PLANS_CACHE_KEY = 'cache:plans';
const PLANS_CACHE_TTL_SECONDS = 300;

export async function getActivePlans(): Promise<{ plans: ActivePlanRecord[]; cached: boolean }> {
    const cached = await redisGet(PLANS_CACHE_KEY);
    if (cached) {
        try {
            const plans = JSON.parse(cached) as ActivePlanRecord[];
            if (Array.isArray(plans)) {
                return { plans, cached: true };
            }
        } catch {
            // Fall through to DB query
        }
    }

    const plans = await prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { priceIdr: 'asc' },
        select: {
            id: true,
            name: true,
            priceIdr: true,
            durationDays: true,
            isActive: true,
        },
    });

    await redisSet(PLANS_CACHE_KEY, JSON.stringify(plans), PLANS_CACHE_TTL_SECONDS);
    return { plans, cached: false };
}

export async function invalidatePlanCaches(planId?: string): Promise<void> {
    await redisDel(PLANS_CACHE_KEY);

    if (!planId) {
        return;
    }

    const activeSubscribers = await prisma.subscription.findMany({
        where: {
            planId,
            status: 'ACTIVE',
            endsAt: { gt: new Date() },
        },
        select: { userId: true },
        distinct: ['userId'],
    });

    if (activeSubscribers.length > 0) {
        await Promise.all(
            activeSubscribers.map((sub) => redisDel(`cache:sub:${sub.userId}`)),
        );
    }
}
