import type { GameGenre } from '@/data/games.data';

export type GameSection = 'hero' | 'featured' | 'popular' | 'recent';

export const GAME_SECTIONS: readonly GameSection[] = ['hero', 'featured', 'popular', 'recent'];

export const GAME_TIERS = ['Premium', 'Free'] as const;
export type GameTier = (typeof GAME_TIERS)[number];

export function normalizeGameTier(tier?: string): GameTier {
    return tier?.trim().toLowerCase() === 'free' ? 'Free' : 'Premium';
}

export function isFreeGameTier(tier?: string): boolean {
    return normalizeGameTier(tier) === 'Free';
}

export const GAME_GENRES: readonly GameGenre[] = [
    'Action',
    'Open World',
    'Adventure',
    'Arcade',
    'Fighting',
    'Shooter',
    'Platformer',
    'Racing',
    'Sports',
    'Puzzle',
    'Strategy',
    'Simulation',
    'RPG',
    'Horror',
    'FPS',
];

export const RESERVED_GAME_SLUGS: readonly string[] = [
    'new',
    'edit',
    'create',
    'admin',
    'api',
    'search',
    'categories',
    'genre',
    'genres',
];

export const GAME_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const STEAM_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com/steam/apps';

export function slugifyGameTitle(input: string): string {
    return input
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
}

export function validateGameSlug(slug: string): string | undefined {
    const normalized = slug.trim().toLowerCase();
    if (normalized.length < 2 || normalized.length > 80) {
        return 'Slug harus 2–80 karakter.';
    }
    if (!GAME_SLUG_REGEX.test(normalized)) {
        return 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (tanpa spasi/awal/akhir tanda hubung).';
    }
    if (RESERVED_GAME_SLUGS.includes(normalized)) {
        return `Slug "${normalized}" dicadangkan sistem dan tidak bisa dipakai.`;
    }
    return undefined;
}

export interface SteamAssetUrls {
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
}

export function buildSteamAssetUrls(steamAppId: number): SteamAssetUrls {
    return {
        heroImage: `${STEAM_CDN_BASE}/${steamAppId}/library_hero.jpg`,
        headerImage: `${STEAM_CDN_BASE}/${steamAppId}/header.jpg`,
        coverImage: `${STEAM_CDN_BASE}/${steamAppId}/library_600x900.jpg`,
        gameplayImage: `${STEAM_CDN_BASE}/${steamAppId}/header.jpg`,
    };
}
