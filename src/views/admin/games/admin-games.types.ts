import {
    GAME_GENRES,
    GAME_SECTIONS,
    normalizeGameTier,
    type GameSection,
    type GameTier,
} from '@/lib/game-slug';
import type { GameGenre } from '@/data/games.data';

export interface AdminGameRecord {
    id: string;
    slug: string;
    previousSlugs: string[];
    steamAppId?: number;
    title: string;
    genres: string[];
    releaseYear: number;
    developer: string;
    tier: GameTier;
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
}

export interface GamesSummary {
    total: number;
    published: number;
    draft: number;
    heroFeatured: number;
}

export interface GameFormState {
    title: string;
    slug: string;
    autoSlug: boolean;
    steamAppId: string;
    developer: string;
    releaseYear: string;
    tier: GameTier;
    summary: string;
    genres: GameGenre[];
    sections: GameSection[];
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
    trailerUrl: string;
    isPublished: boolean;
    sortOrder: string;
}

export interface SlugCheckState {
    checking: boolean;
    available?: boolean;
    reason?: string;
}

export const STATUS_TABS = ['Semua', 'Published', 'Draft'] as const;
export type StatusTab = (typeof STATUS_TABS)[number];

export const SECTION_LABELS: Record<GameSection, string> = {
    hero: 'Hero',
    featured: 'Featured',
    popular: 'Popular',
    recent: 'Recent',
};

export const GAME_FIELD_LABEL_CLASS = 'block font-mono-tech text-[11px] font-semibold uppercase tracking-wider';
export const GAME_INPUT_CLASS = 'adm-input mt-1.5 h-10 w-full rounded-lg px-3.5 text-sm';
export const GAME_MONO_INPUT_CLASS = 'adm-input mt-1.5 h-10 w-full rounded-lg px-3.5 font-mono-tech text-xs';
export const GAME_TEXTAREA_CLASS = 'adm-input mt-1.5 w-full rounded-lg px-3.5 py-2.5 text-sm leading-relaxed';
export const GAME_BTN_PRIMARY_CLASS =
    'adm-btn-primary chamfer-sm inline-flex min-h-10 items-center justify-center gap-2 px-4 py-2 font-mono-tech text-xs font-semibold uppercase tracking-wider';
export const GAME_BTN_SECONDARY_CLASS =
    'adm-btn-secondary inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium';
export const GAME_BTN_DANGER_CLASS =
    'adm-btn-danger inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold';

export function createEmptyGameForm(defaultSortOrder: number): GameFormState {
    return {
        title: '',
        slug: '',
        autoSlug: true,
        steamAppId: '',
        developer: '',
        releaseYear: String(new Date().getFullYear()),
        tier: 'Premium',
        summary: '',
        genres: ['Action'],
        sections: ['recent'],
        heroImage: '',
        headerImage: '',
        coverImage: '',
        gameplayImage: '',
        trailerUrl: '',
        isPublished: true,
        sortOrder: String(defaultSortOrder),
    };
}

export function gameToFormState(game: AdminGameRecord): GameFormState {
    return {
        title: game.title,
        slug: game.slug,
        autoSlug: false,
        steamAppId: game.steamAppId ? String(game.steamAppId) : '',
        developer: game.developer,
        releaseYear: String(game.releaseYear),
        tier: normalizeGameTier(game.tier),
        summary: game.summary,
        genres: game.genres.filter((item): item is GameGenre =>
            (GAME_GENRES as readonly string[]).includes(item),
        ),
        sections: game.sections.filter((item): item is GameSection =>
            (GAME_SECTIONS as readonly string[]).includes(item),
        ),
        heroImage: game.heroImage,
        headerImage: game.headerImage,
        coverImage: game.coverImage,
        gameplayImage: game.gameplayImage,
        trailerUrl: game.trailerUrl ?? '',
        isPublished: game.isPublished,
        sortOrder: String(game.sortOrder),
    };
}
