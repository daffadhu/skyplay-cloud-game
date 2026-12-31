import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redisGet, redisSet } from '@/lib/redis';

const PLANS_CACHE_KEY = 'cache:plans';
const PLANS_CACHE_TTL_SECONDS = 300;

export async function GET(): Promise<NextResponse> {
    const cached = await redisGet(PLANS_CACHE_KEY);
    if (cached) {
        try {
            const plans = JSON.parse(cached) as unknown[];
            return NextResponse.json({ plans, cached: true });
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
    return NextResponse.json({ plans, cached: false });
}
