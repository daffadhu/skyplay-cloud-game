import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recordAdminAuditLog, requireAdminApi } from '@/lib/admin-auth';
import { invalidateGameCaches } from '@/lib/games';
import {
    buildSteamAssetUrls,
    GAME_GENRES,
    GAME_SECTIONS,
    slugifyGameTitle,
    validateGameSlug,
} from '@/lib/game-slug';

const urlSchema = z.string().trim().url('URL gambar harus valid (https://...).');

const createGameSchema = z.object({
    title: z.string().trim().min(2, 'Judul minimal 2 karakter.').max(120),
    slug: z.string().trim().toLowerCase().optional(),
    steamAppId: z.number().int().positive().max(99999999).optional(),
    genres: z.array(z.enum(GAME_GENRES as [string, ...string[]])).min(1, 'Pilih minimal 1 genre.'),
    releaseYear: z.number().int().min(1980).max(2035),
    developer: z.string().trim().min(2, 'Developer minimal 2 karakter.').max(120),
    tier: z.string().trim().min(2).max(40).default('Premium'),
    summary: z.string().trim().min(10, 'Deskripsi minimal 10 karakter.').max(1000),
    heroImage: urlSchema.optional(),
    headerImage: urlSchema.optional(),
    coverImage: urlSchema.optional(),
    gameplayImage: urlSchema.optional(),
    trailerUrl: z.string().trim().url('URL trailer tidak valid.').optional().or(z.literal('')),
    sections: z.array(z.enum(GAME_SECTIONS as [string, ...string[]])).default([]),
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(99999).default(0),
});

export async function GET(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() ?? '';
    const status = searchParams.get('status')?.trim().toLowerCase() ?? 'all';
    const section = searchParams.get('section')?.trim().toLowerCase() ?? 'all';
    const genre = searchParams.get('genre')?.trim() ?? 'all';

    const where: Prisma.GameWhereInput = {};
    if (status === 'published') {
        where.isPublished = true;
    } else if (status === 'draft') {
        where.isPublished = false;
    }
    if (section !== 'all' && (GAME_SECTIONS as readonly string[]).includes(section)) {
        where.sections = { has: section };
    }
    if (genre !== 'all' && (GAME_GENRES as readonly string[]).includes(genre)) {
        where.genres = { has: genre };
    }
    if (q.length > 0) {
        where.OR = [
            { title: { contains: q, mode: 'insensitive' } },
            { slug: { contains: q, mode: 'insensitive' } },
            { developer: { contains: q, mode: 'insensitive' } },
        ];
    }

    const [games, totalCount, publishedCount, heroFeaturedCount, favoriteGroups, recentGroups] = await Promise.all([
        prisma.game.findMany({
            where,
            orderBy: [
                { sortOrder: 'asc' },
                { createdAt: 'desc' },
            ],
        }),
        prisma.game.count(),
        prisma.game.count({ where: { isPublished: true } }),
        prisma.game.count({
            where: {
                isPublished: true,
                sections: { hasSome: ['hero', 'featured'] },
            },
        }),
        prisma.userFavorite.groupBy({
            by: ['gameSlug'],
            _count: { _all: true },
        }),
        prisma.userRecentGame.groupBy({
            by: ['gameSlug'],
            _count: { _all: true },
        }),
    ]);

    const favoriteCountBySlug = new Map<string, number>();
    for (const row of favoriteGroups) {
        favoriteCountBySlug.set(row.gameSlug, row._count._all);
    }

    const recentCountBySlug = new Map<string, number>();
    for (const row of recentGroups) {
        recentCountBySlug.set(row.gameSlug, row._count._all);
    }

    return NextResponse.json({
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
    });
}

export async function POST(request: Request): Promise<NextResponse> {
    const authResult = await requireAdminApi();
    if (authResult.errorResponse) {
        return authResult.errorResponse;
    }

    const body: unknown = await request.json().catch(() => ({}));
    const parsed = createGameSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json(
            { error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' },
            { status: 400 },
        );
    }

    const data = parsed.data;
    const resolvedSlug = (data.slug && data.slug.length > 0 ? data.slug : slugifyGameTitle(data.title)).toLowerCase();
    const slugError = validateGameSlug(resolvedSlug);
    if (slugError) {
        return NextResponse.json({ error: slugError }, { status: 400 });
    }

    const existingSlug = await prisma.game.findUnique({ where: { slug: resolvedSlug } });
    if (existingSlug) {
        return NextResponse.json(
            { error: `Slug "${resolvedSlug}" sudah dipakai game "${existingSlug.title}".` },
            { status: 409 },
        );
    }

    const steamDefaults = data.steamAppId ? buildSteamAssetUrls(data.steamAppId) : undefined;
    const heroImage = data.heroImage ?? steamDefaults?.heroImage;
    const headerImage = data.headerImage ?? steamDefaults?.headerImage;
    const coverImage = data.coverImage ?? steamDefaults?.coverImage;
    const gameplayImage = data.gameplayImage ?? steamDefaults?.gameplayImage;

    if (!heroImage || !headerImage || !coverImage || !gameplayImage) {
        return NextResponse.json(
            { error: 'URL gambar (hero, header, cover, gameplay) wajib diisi atau gunakan Steam App ID untuk auto-fill.' },
            { status: 400 },
        );
    }

    const created = await prisma.$transaction(async (tx) => {
        // Remove resolvedSlug from previousSlugs of any other game so redirects never conflict
        const conflictingRedirects = await tx.game.findMany({
            where: { previousSlugs: { has: resolvedSlug } },
            select: { id: true, previousSlugs: true },
        });
        for (const item of conflictingRedirects) {
            await tx.game.update({
                where: { id: item.id },
                data: {
                    previousSlugs: item.previousSlugs.filter((prev) => prev !== resolvedSlug),
                },
            });
        }

        return tx.game.create({
            data: {
                slug: resolvedSlug,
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

    await invalidateGameCaches([created.slug]);

    await recordAdminAuditLog({
        admin: authResult.admin,
        action: 'GAME_CREATE',
        targetType: 'game',
        targetId: created.id,
        metadata: {
            slug: created.slug,
            title: created.title,
            isPublished: created.isPublished,
            sections: created.sections,
        },
        request,
    });

    return NextResponse.json({ ok: true, game: created }, { status: 201 });
}
