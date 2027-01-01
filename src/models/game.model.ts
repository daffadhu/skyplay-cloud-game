import type { Game, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { GAME_GENRES, GAME_SECTIONS, GAME_TIERS } from '@/lib/game-slug';

function isSafeHttpUrl(value: string): boolean {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
}

const urlSchema = z
    .string()
    .trim()
    .refine(
        (value) => /^\/(?!\/)/.test(value) || isSafeHttpUrl(value),
        'URL gambar harus berupa path lokal (/...) atau URL valid (https://...).',
    );

const trailerUrlSchema = z
    .string()
    .trim()
    .refine(
        (value) => value === '' || isSafeHttpUrl(value),
        'URL trailer harus menggunakan protokol http:// atau https://.',
    );

export const createGameSchema = z.object({
    title: z.string().trim().min(2, 'Judul minimal 2 karakter.').max(120),
    slug: z.string().trim().toLowerCase().optional(),
    steamAppId: z.number().int().positive().max(99999999).optional(),
    genres: z.array(z.enum(GAME_GENRES as [string, ...string[]])).min(1, 'Pilih minimal 1 genre.'),
    releaseYear: z.number().int().min(1975).max(2035),
    developer: z.string().trim().min(2, 'Developer minimal 2 karakter.').max(120),
    tier: z.enum(GAME_TIERS).default('Premium'),
    summary: z.string().trim().min(10, 'Deskripsi minimal 10 karakter.').max(1000),
    heroImage: urlSchema.optional(),
    headerImage: urlSchema.optional(),
    coverImage: urlSchema.optional(),
    gameplayImage: urlSchema.optional(),
    trailerUrl: trailerUrlSchema.optional(),
    sections: z.array(z.enum(GAME_SECTIONS as [string, ...string[]])).default([]),
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(99999).default(0),
});

export const updateGameSchema = z.object({
    title: z.string().trim().min(2).max(120).optional(),
    slug: z.string().trim().toLowerCase().optional(),
    steamAppId: z.number().int().positive().max(99999999).nullable().optional(),
    genres: z.array(z.enum(GAME_GENRES as [string, ...string[]])).min(1, 'Pilih minimal 1 genre.').optional(),
    releaseYear: z.number().int().min(1975).max(2035).optional(),
    developer: z.string().trim().min(2).max(120).optional(),
    tier: z.enum(GAME_TIERS).optional(),
    summary: z.string().trim().min(10).max(1000).optional(),
    heroImage: urlSchema.optional(),
    headerImage: urlSchema.optional(),
    coverImage: urlSchema.optional(),
    gameplayImage: urlSchema.optional(),
    trailerUrl: trailerUrlSchema.optional().nullable(),
    sections: z.array(z.enum(GAME_SECTIONS as [string, ...string[]])).optional(),
    isPublished: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(99999).optional(),
});

export type CreateGameInput = z.infer<typeof createGameSchema>;
export type UpdateGameInput = z.infer<typeof updateGameSchema>;

export interface GameListFilters {
    query: string;
    status: string;
    section: string;
    genre: string;
}

export interface AdminGameListResult {
    summary: {
        total: number;
        published: number;
        draft: number;
        heroFeatured: number;
    };
    games: Array<{
        id: string;
        slug: string;
        previousSlugs: string[];
        steamAppId?: number;
        title: string;
        genres: string[];
        releaseYear: number;
        developer: string;
        tier: string;
        summary: string;
        heroImage: string;
        headerImage: string;
        coverImage: string;
        gameplayImage: string;
        trailerUrl?: string;
        sections: string[];
        isPublished: boolean;
        sortOrder: number;
        createdAt: string;
        updatedAt: string;
        counts: {
            favorites: number;
            recentViews: number;
        };
    }>;
}

export const GameModel = {
    async listForAdmin(filters: GameListFilters): Promise<AdminGameListResult> {
        const where: Prisma.GameWhereInput = {};
        if (filters.status === 'published') {
            where.isPublished = true;
        }
        if (filters.status === 'draft') {
            where.isPublished = false;
        }
        if (filters.section !== 'all' && (GAME_SECTIONS as readonly string[]).includes(filters.section)) {
            where.sections = { has: filters.section };
        }
        if (filters.genre !== 'all' && (GAME_GENRES as readonly string[]).includes(filters.genre)) {
            where.genres = { has: filters.genre };
        }
        if (filters.query.length > 0) {
            where.OR = [
                { title: { contains: filters.query, mode: 'insensitive' } },
                { slug: { contains: filters.query, mode: 'insensitive' } },
                { developer: { contains: filters.query, mode: 'insensitive' } },
            ];
        }

        const [games, totalCount, publishedCount, heroFeaturedCount, favoriteGroups, recentGroups] = await Promise.all([
            prisma.game.findMany({
                where,
                orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
            }),
            prisma.game.count(),
            prisma.game.count({ where: { isPublished: true } }),
            prisma.game.count({
                where: {
                    isPublished: true,
                    sections: { hasSome: ['hero', 'featured'] },
                },
            }),
            prisma.userFavorite.groupBy({ by: ['gameSlug'], _count: { _all: true } }),
            prisma.userRecentGame.groupBy({ by: ['gameSlug'], _count: { _all: true } }),
        ]);

        const favoriteCountBySlug = new Map(favoriteGroups.map((row) => [row.gameSlug, row._count._all]));
        const recentCountBySlug = new Map(recentGroups.map((row) => [row.gameSlug, row._count._all]));

        return {
            summary: {
                total: totalCount,
                published: publishedCount,
                draft: totalCount - publishedCount,
                heroFeatured: heroFeaturedCount,
            },
            games: games.map((game) => ({
                id: game.id,
                slug: game.slug,
                previousSlugs: game.previousSlugs,
                steamAppId: game.steamAppId ?? undefined,
                title: game.title,
                genres: game.genres,
                releaseYear: game.releaseYear,
                developer: game.developer,
                tier: game.tier,
                summary: game.summary,
                heroImage: game.heroImage,
                headerImage: game.headerImage,
                coverImage: game.coverImage,
                gameplayImage: game.gameplayImage,
                trailerUrl: game.trailerUrl ?? undefined,
                sections: game.sections,
                isPublished: game.isPublished,
                sortOrder: game.sortOrder,
                createdAt: game.createdAt.toISOString(),
                updatedAt: game.updatedAt.toISOString(),
                counts: {
                    favorites: favoriteCountBySlug.get(game.slug) ?? 0,
                    recentViews: recentCountBySlug.get(game.slug) ?? 0,
                },
            })),
        };
    },

    async findById(id: string): Promise<Game | undefined> {
        const game = await prisma.game.findUnique({ where: { id } });
        return game ?? undefined;
    },

    async findBySlug(slug: string): Promise<{ id: string; title: string } | undefined> {
        const game = await prisma.game.findUnique({
            where: { slug },
            select: { id: true, title: true },
        });
        return game ?? undefined;
    },

    async createWithRedirectCleanup(params: {
        slug: string;
        data: CreateGameInput;
        heroImage: string;
        headerImage: string;
        coverImage: string;
        gameplayImage: string;
    }): Promise<Game> {
        const { slug, data, heroImage, headerImage, coverImage, gameplayImage } = params;
        return prisma.$transaction(async (tx) => {
            const conflictingRedirects = await tx.game.findMany({
                where: { previousSlugs: { has: slug } },
                select: { id: true, previousSlugs: true },
            });
            for (const item of conflictingRedirects) {
                await tx.game.update({
                    where: { id: item.id },
                    data: { previousSlugs: item.previousSlugs.filter((prev) => prev !== slug) },
                });
            }

            return tx.game.create({
                data: {
                    slug,
                    steamAppId: data.steamAppId,
                    title: data.title,
                    genres: data.genres,
                    releaseYear: data.releaseYear,
                    developer: data.developer,
                    tier: data.tier,
                    summary: data.summary,
                    heroImage,
                    headerImage,
                    coverImage,
                    gameplayImage,
                    trailerUrl: data.trailerUrl ? data.trailerUrl : undefined,
                    sections: data.sections,
                    isPublished: data.isPublished,
                    sortOrder: data.sortOrder,
                },
            });
        });
    },

    async updateWithSlugSync(params: {
        existing: Game;
        data: UpdateGameInput;
        nextSlug: string;
        slugChanged: boolean;
    }): Promise<{ updated: Game; syncedFavorites: number; syncedRecents: number }> {
        const { existing, data, nextSlug, slugChanged } = params;
        return prisma.$transaction(async (tx) => {
            let nextPreviousSlugs = existing.previousSlugs;
            let syncedFavorites = 0;
            let syncedRecents = 0;

            if (slugChanged) {
                const slugSet = new Set(existing.previousSlugs.filter((item) => item !== nextSlug));
                slugSet.add(existing.slug);
                nextPreviousSlugs = Array.from(slugSet);

                const otherHolders = await tx.game.findMany({
                    where: { id: { not: existing.id }, previousSlugs: { has: nextSlug } },
                    select: { id: true, previousSlugs: true },
                });
                for (const holder of otherHolders) {
                    await tx.game.update({
                        where: { id: holder.id },
                        data: { previousSlugs: holder.previousSlugs.filter((item) => item !== nextSlug) },
                    });
                }

                const favUsers = await tx.userFavorite.findMany({
                    where: { gameSlug: nextSlug },
                    select: { userId: true },
                });
                if (favUsers.length > 0) {
                    await tx.userFavorite.deleteMany({
                        where: { gameSlug: existing.slug, userId: { in: favUsers.map((row) => row.userId) } },
                    });
                }
                const favUpdate = await tx.userFavorite.updateMany({
                    where: { gameSlug: existing.slug },
                    data: { gameSlug: nextSlug },
                });
                syncedFavorites = favUpdate.count;

                const recentUsers = await tx.userRecentGame.findMany({
                    where: { gameSlug: nextSlug },
                    select: { userId: true },
                });
                if (recentUsers.length > 0) {
                    await tx.userRecentGame.deleteMany({
                        where: { gameSlug: existing.slug, userId: { in: recentUsers.map((row) => row.userId) } },
                    });
                }
                const recentUpdate = await tx.userRecentGame.updateMany({
                    where: { gameSlug: existing.slug },
                    data: { gameSlug: nextSlug },
                });
                syncedRecents = recentUpdate.count;
            }

            const updated = await tx.game.update({
                where: { id: existing.id },
                data: {
                    title: data.title,
                    slug: slugChanged ? nextSlug : undefined,
                    previousSlugs: slugChanged ? nextPreviousSlugs : undefined,
                    steamAppId: data.steamAppId === undefined ? undefined : data.steamAppId,
                    genres: data.genres,
                    releaseYear: data.releaseYear,
                    developer: data.developer,
                    tier: data.tier,
                    summary: data.summary,
                    heroImage: data.heroImage,
                    headerImage: data.headerImage,
                    coverImage: data.coverImage,
                    gameplayImage: data.gameplayImage,
                    trailerUrl:
                        data.trailerUrl === undefined
                            ? undefined
                            : (data.trailerUrl && data.trailerUrl.length > 0 ? data.trailerUrl : null),
                    sections: data.sections,
                    isPublished: data.isPublished,
                    sortOrder: data.sortOrder,
                },
            });

            return { updated, syncedFavorites, syncedRecents };
        });
    },

    async deleteCascade(existing: Game): Promise<{ deletedFavorites: number; deletedRecents: number }> {
        return prisma.$transaction(async (tx) => {
            const deletedFavs = await tx.userFavorite.deleteMany({ where: { gameSlug: existing.slug } });
            const deletedRecents = await tx.userRecentGame.deleteMany({ where: { gameSlug: existing.slug } });
            await tx.game.delete({ where: { id: existing.id } });
            return {
                deletedFavorites: deletedFavs.count,
                deletedRecents: deletedRecents.count,
            };
        });
    },
};
