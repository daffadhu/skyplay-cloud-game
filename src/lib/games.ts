import { revalidatePath } from 'next/cache';
import type { Game } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { redisDel, redisGet, redisSet } from '@/lib/redis';
import { GAMES_CATALOG, type GameGenre, type GameItem } from '@/data/games.data';
import { GAME_GENRES, GAME_SECTIONS, normalizeGameTier, type GameSection } from '@/lib/game-slug';

const GAMES_CACHE_KEY = 'cache:games:active';
const GAMES_CACHE_TTL_SECONDS = 300;

function isValidGenre(value: string): value is GameGenre {
    return (GAME_GENRES as readonly string[]).includes(value);
}

function isValidSection(value: string): value is GameSection {
    return (GAME_SECTIONS as readonly string[]).includes(value);
}

export function mapDbGameToItem(record: Game): GameItem {
    const genres = record.genres.filter(isValidGenre);
    const sections = record.sections.filter(isValidSection);
    return {
        slug: record.slug,
        steamAppId: record.steamAppId ?? 0,
        title: record.title,
        genres: genres.length > 0 ? genres : ['Action'],
        releaseYear: record.releaseYear,
        developer: record.developer,
        tier: normalizeGameTier(record.tier),
        summary: record.summary,
        heroImage: record.heroImage,
        headerImage: record.headerImage,
        coverImage: record.coverImage,
        gameplayImage: record.gameplayImage,
        trailerUrl: record.trailerUrl ?? undefined,
        sections,
    };
}

export async function getPublishedGames(): Promise<{ games: GameItem[]; cached: boolean }> {
    const cached = await redisGet(GAMES_CACHE_KEY);
    if (cached) {
        try {
            const parsed = JSON.parse(cached) as GameItem[];
            if (Array.isArray(parsed)) {
                return { games: parsed, cached: true };
            }
        } catch {
            // Fall through to DB query
        }
    }

    try {
        const records = await prisma.game.findMany({
            where: { isPublished: true },
            orderBy: [
                { sortOrder: 'asc' },
                { createdAt: 'desc' },
            ],
        });

        const games = records.map(mapDbGameToItem);
        await redisSet(GAMES_CACHE_KEY, JSON.stringify(games), GAMES_CACHE_TTL_SECONDS);
        return { games, cached: false };
    } catch {
        // Fallback to static catalog only if DB is unreachable
        return { games: GAMES_CATALOG, cached: false };
    }
}

export type GameSlugLookupResult =
    | { status: 'found'; game: GameItem; relatedGames: GameItem[] }
    | { status: 'redirect'; targetSlug: string }
    | { status: 'not_found' };

export async function getGameBySlugOrRedirect(rawSlug: string): Promise<GameSlugLookupResult> {
    const slug = rawSlug.trim().toLowerCase();
    const { games } = await getPublishedGames();
    const directMatch = games.find((item) => item.slug === slug);

    if (directMatch) {
        const relatedGames = games
            .filter(
                (item) =>
                    item.slug !== directMatch.slug &&
                    item.genres.some((genre) => directMatch.genres.includes(genre)),
            )
            .slice(0, 6);
        return { status: 'found', game: directMatch, relatedGames };
    }

    try {
        const redirected = await prisma.game.findFirst({
            where: {
                isPublished: true,
                previousSlugs: { has: slug },
            },
            select: { slug: true },
        });
        if (redirected) {
            return { status: 'redirect', targetSlug: redirected.slug };
        }
    } catch {
        // Ignore DB error and return not_found
    }

    return { status: 'not_found' };
}

export async function invalidateGameCaches(slugs: readonly string[] = []): Promise<void> {
    await redisDel(GAMES_CACHE_KEY);
    revalidatePath('/');
    revalidatePath('/games');
    revalidatePath('/dashboard');
    revalidatePath('/login');
    revalidatePath('/register');
    for (const slug of slugs) {
        if (slug) {
            revalidatePath(`/games/${slug}`);
        }
    }
}
