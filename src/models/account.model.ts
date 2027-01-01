import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { redisGet, redisSet } from '@/lib/redis';

export interface CachedSubscription {
    planId: string;
    planName: string;
    status: string;
    startsAt: string;
    endsAt: string;
    remainingDays: number;
}

export const gameSlugSchema = z.object({
    slug: z.string().trim().min(1).max(120),
});

export const sessionPreferenceSchema = z.object({
    targetDevice: z.enum(['desktop', 'laptop', 'mobile', 'tv']),
    serverNode: z.enum(['jkt', 'sgp', 'tyo']),
    inputMode: z.string().trim().min(1).max(64),
    resolution: z.string().trim().min(1).max(64),
});

export const DEFAULT_SESSION_PREFERENCE = {
    targetDevice: 'desktop',
    serverNode: 'jkt',
    inputMode: 'Keyboard & Mouse',
    resolution: '1080p · 60 FPS',
};

const SUB_CACHE_TTL_SECONDS = 300;
const MAX_RECENT_GAMES = 8;

export const AccountModel = {
    async getActiveSubscription(userId: string): Promise<CachedSubscription | undefined> {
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
            where: { userId, status: 'ACTIVE', endsAt: { gt: now } },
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
    },

    async getProfileRelations(userId: string) {
        return Promise.all([
            AccountModel.getActiveSubscription(userId),
            prisma.userFavorite.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                select: { gameSlug: true },
            }),
            prisma.userRecentGame.findMany({
                where: { userId },
                orderBy: { viewedAt: 'desc' },
                take: MAX_RECENT_GAMES,
                select: { gameSlug: true },
            }),
            prisma.userSessionPreference.findUnique({
                where: { userId },
                select: { targetDevice: true, serverNode: true, inputMode: true, resolution: true },
            }),
        ]);
    },

    async countFavorites(userId: string): Promise<number> {
        return prisma.userFavorite.count({ where: { userId } });
    },

    async addFavorite(userId: string, gameSlug: string): Promise<void> {
        await prisma.userFavorite.upsert({
            where: { userId_gameSlug: { userId, gameSlug } },
            update: {},
            create: { userId, gameSlug },
        });
    },

    async removeFavorite(userId: string, gameSlug: string): Promise<void> {
        await prisma.userFavorite.deleteMany({
            where: { userId, gameSlug },
        });
    },

    async recordRecentGame(userId: string, gameSlug: string): Promise<void> {
        await prisma.userRecentGame.upsert({
            where: { userId_gameSlug: { userId, gameSlug } },
            update: { viewedAt: new Date() },
            create: { userId, gameSlug },
        });

        const staleEntries = await prisma.userRecentGame.findMany({
            where: { userId },
            orderBy: { viewedAt: 'desc' },
            skip: MAX_RECENT_GAMES,
            select: { id: true },
        });

        if (staleEntries.length > 0) {
            await prisma.userRecentGame.deleteMany({
                where: { id: { in: staleEntries.map((item) => item.id) } },
            });
        }
    },

    async getSessionPreference(userId: string) {
        const pref = await prisma.userSessionPreference.findUnique({
            where: { userId },
            select: { targetDevice: true, serverNode: true, inputMode: true, resolution: true, updatedAt: true },
        });
        return pref ?? DEFAULT_SESSION_PREFERENCE;
    },

    async upsertSessionPreference(userId: string, data: z.infer<typeof sessionPreferenceSchema>) {
        return prisma.userSessionPreference.upsert({
            where: { userId },
            update: data,
            create: { userId, ...data },
            select: { targetDevice: true, serverNode: true, inputMode: true, resolution: true, updatedAt: true },
        });
    },
};
