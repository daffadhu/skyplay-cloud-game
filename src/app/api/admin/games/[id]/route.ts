import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { invalidateGameCaches } from '@/lib/games';
import { GAME_GENRES, GAME_SECTIONS, validateGameSlug } from '@/lib/game-slug';

const urlSchema = z.string().trim().url('URL gambar harus valid (https://...).');

const updateGameSchema = z.object({
    title: z.string().trim().min(2).max(120).optional(),
    slug: z.string().trim().toLowerCase().optional(),
    steamAppId: z.number().int().positive().max(99999999).nullable().optional(),
    genres: z.array(z.enum(GAME_GENRES as [string, ...string[]])).min(1, 'Pilih minimal 1 genre.').optional(),
    releaseYear: z.number().int().min(1980).max(2035).optional(),
    developer: z.string().trim().min(2).max(120).optional(),
    tier: z.string().trim().min(2).max(40).optional(),
    summary: z.string().trim().min(10).max(1000).optional(),
    heroImage: urlSchema.optional(),
    headerImage: urlSchema.optional(),
    coverImage: urlSchema.optional(),
    gameplayImage: urlSchema.optional(),
    trailerUrl: z.string().trim().url('URL trailer tidak valid.').optional().or(z.literal('')).nullable(),
    sections: z.array(z.enum(GAME_SECTIONS as [string, ...string[]])).optional(),
    isPublished: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(99999).optional(),
});

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const { id } = await context.params;
    const game = await prisma.game.findUnique({ where: { id } });
    if (!game) {
        return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ game });
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = updateGameSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const { id } = await context.params;
    const existing = await prisma.game.findUnique({ where: { id } });
    if (!existing) {
        return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
    }

    const data = parsed.data;
    const nextSlug = data.slug !== undefined ? data.slug.trim().toLowerCase() : existing.slug;
    const slugChanged = nextSlug !== existing.slug;

    if (slugChanged) {
        const slugError = validateGameSlug(nextSlug);
        if (slugError) {
            return NextResponse.json({ error: slugError }, { status: 400 });
        }

        const conflict = await prisma.game.findUnique({
            where: { slug: nextSlug },
            select: { id: true, title: true },
        });
        if (conflict && conflict.id !== existing.id) {
            return NextResponse.json(
                { error: `Slug "${nextSlug}" sudah dipakai game "${conflict.title}".` },
                { status: 409 },
            );
        }
    }

    const result = await prisma.$transaction(async (tx) => {
        let nextPreviousSlugs = existing.previousSlugs;
        let syncedFavorites = 0;
        let syncedRecents = 0;

        if (slugChanged) {
            const set = new Set(existing.previousSlugs.filter((item) => item !== nextSlug));
            set.add(existing.slug);
            nextPreviousSlugs = Array.from(set);

            // Remove nextSlug from any other game's previousSlugs to avoid redirect clash
            const otherRedirectHolders = await tx.game.findMany({
                where: {
                    id: { not: existing.id },
                    previousSlugs: { has: nextSlug },
                },
                select: { id: true, previousSlugs: true },
            });
            for (const holder of otherRedirectHolders) {
                await tx.game.update({
                    where: { id: holder.id },
                    data: {
                        previousSlugs: holder.previousSlugs.filter((item) => item !== nextSlug),
                    },
                });
            }

            // Cascade update UserFavorite & UserRecentGame safely (avoid unique collision if user somehow has both)
            const existingTargetFavUsers = await tx.userFavorite.findMany({
                where: { gameSlug: nextSlug },
                select: { userId: true },
            });
            const targetFavUserIds = existingTargetFavUsers.map((row) => row.userId);
            if (targetFavUserIds.length > 0) {
                await tx.userFavorite.deleteMany({
                    where: {
                        gameSlug: existing.slug,
                        userId: { in: targetFavUserIds },
                    },
                });
            }
            const favUpdate = await tx.userFavorite.updateMany({
                where: { gameSlug: existing.slug },
                data: { gameSlug: nextSlug },
            });
            syncedFavorites = favUpdate.count;

            const existingTargetRecentUsers = await tx.userRecentGame.findMany({
                where: { gameSlug: nextSlug },
                select: { userId: true },
            });
            const targetRecentUserIds = existingTargetRecentUsers.map((row) => row.userId);
            if (targetRecentUserIds.length > 0) {
                await tx.userRecentGame.deleteMany({
                    where: {
                        gameSlug: existing.slug,
                        userId: { in: targetRecentUserIds },
                    },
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

    await invalidateGameCaches(slugChanged ? [existing.slug, result.updated.slug] : [result.updated.slug]);

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: slugChanged ? 'GAME_SLUG_CHANGE' : 'GAME_UPDATE',
        targetType: 'game',
        targetId: result.updated.id,
        metadata: {
            before: {
                slug: existing.slug,
                title: existing.title,
                isPublished: existing.isPublished,
                sections: existing.sections,
                sortOrder: existing.sortOrder,
            },
            after: {
                slug: result.updated.slug,
                title: result.updated.title,
                isPublished: result.updated.isPublished,
                sections: result.updated.sections,
                sortOrder: result.updated.sortOrder,
            },
            slugSync: slugChanged
                ? {
                      syncedFavorites: result.syncedFavorites,
                      syncedRecents: result.syncedRecents,
                  }
                : undefined,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        game: result.updated,
        slugChanged,
        syncedFavorites: result.syncedFavorites,
        syncedRecents: result.syncedRecents,
    });
}

export async function DELETE(request: Request, context: RouteContext): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const { id } = await context.params;
    const existing = await prisma.game.findUnique({ where: { id } });
    if (!existing) {
        return NextResponse.json({ error: 'Game tidak ditemukan.' }, { status: 404 });
    }

    const removed = await prisma.$transaction(async (tx) => {
        const deletedFavs = await tx.userFavorite.deleteMany({
            where: { gameSlug: existing.slug },
        });
        const deletedRecents = await tx.userRecentGame.deleteMany({
            where: { gameSlug: existing.slug },
        });
        await tx.game.delete({ where: { id: existing.id } });
        return {
            deletedFavorites: deletedFavs.count,
            deletedRecents: deletedRecents.count,
        };
    });

    await invalidateGameCaches([existing.slug, ...existing.previousSlugs]);

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'GAME_DELETE',
        targetType: 'game',
        targetId: existing.id,
        metadata: {
            slug: existing.slug,
            title: existing.title,
            deletedFavorites: removed.deletedFavorites,
            deletedRecents: removed.deletedRecents,
        },
        request,
    });

    return NextResponse.json({
        ok: true,
        deletedSlug: existing.slug,
        deletedFavorites: removed.deletedFavorites,
        deletedRecents: removed.deletedRecents,
    });
}
