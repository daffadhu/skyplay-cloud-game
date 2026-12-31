import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redisGet, redisSet } from '@/lib/redis';
import { getServerSessionUser } from '@/lib/session';

interface CachedSubscription {
    planId: string;
    planName: string;
    status: string;
    startsAt: string;
    endsAt: string;
    remainingDays: number;
}

const SUB_CACHE_TTL_SECONDS = 300;

async function getActiveSubscription(userId: string): Promise<CachedSubscription | undefined> {
    const cacheKey = `cache:sub:${userId}`;
    const cached = await redisGet(cacheKey);
    if (cached) {
        try {
            const parsed = JSON.parse(cached) as CachedSubscription | { none: true };
            if ('none' in parsed) {
                return undefined;
            }
            if (new Date(parsed.endsAt).getTime() > Date.now()) {
                return parsed;
            }
        } catch {
            // Fall through to DB query
        }
    }

    const now = new Date();
    const activeSub = await prisma.subscription.findFirst({
        where: {
            userId,
            status: 'ACTIVE',
            endsAt: { gt: now },
        },
        include: { plan: true },
        orderBy: { endsAt: 'desc' },
    });

    if (!activeSub) {
        await redisSet(cacheKey, JSON.stringify({ none: true }), SUB_CACHE_TTL_SECONDS);
        return undefined;
    }

    const remainingMs = Math.max(0, activeSub.endsAt.getTime() - now.getTime());
    const result: CachedSubscription = {
        planId: activeSub.planId,
        planName: activeSub.plan.name,
        status: activeSub.status,
        startsAt: activeSub.startsAt.toISOString(),
        endsAt: activeSub.endsAt.toISOString(),
        remainingDays: Math.ceil(remainingMs / (1000 * 60 * 60 * 24)),
    };

    await redisSet(cacheKey, JSON.stringify(result), SUB_CACHE_TTL_SECONDS);
    return result;
}

export async function GET(): Promise<NextResponse> {
    const user = await getServerSessionUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [subscription, favorites, recentGames, sessionPreference] = await Promise.all([
        getActiveSubscription(user.id),
        prisma.userFavorite.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: 'desc' },
            select: { gameSlug: true },
        }),
        prisma.userRecentGame.findMany({
            where: { userId: user.id },
            orderBy: { viewedAt: 'desc' },
            take: 8,
            select: { gameSlug: true },
        }),
        prisma.userSessionPreference.findUnique({
            where: { userId: user.id },
            select: {
                targetDevice: true,
                serverNode: true,
                inputMode: true,
                resolution: true,
            },
        }),
    ]);

    return NextResponse.json({
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
            planLabel: subscription ? subscription.planName : 'No active plan',
        },
        subscription: subscription ?? undefined,
        favoriteSlugs: favorites.map((item) => item.gameSlug),
        recentSlugs: recentGames.map((item) => item.gameSlug),
        sessionPreference: sessionPreference ?? undefined,
    });
}
