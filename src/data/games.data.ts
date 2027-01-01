import type { GameTier } from '../lib/game-slug';
import rawCatalog from './wasmarcade-catalog.json';

export type GameGenre =
    | 'Action'
    | 'Open World'
    | 'Adventure'
    | 'Arcade'
    | 'Fighting'
    | 'Shooter'
    | 'Platformer'
    | 'Racing'
    | 'Sports'
    | 'Puzzle'
    | 'Strategy'
    | 'Simulation'
    | 'RPG'
    | 'Horror'
    | 'FPS';

export interface GameItem {
    slug: string;
    steamAppId: number;
    title: string;
    genres: GameGenre[];
    releaseYear: number;
    developer: string;
    tier: GameTier;
    summary: string;
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
    trailerUrl?: string;
    sections: Array<'hero' | 'featured' | 'popular' | 'recent'>;
    playPath?: string;
    engine?: string;
    runtimeType?: 'pc' | 'retro' | 'flash';
    runtimeId?: string;
    runtimeCore?: string;
    runtimeSys?: string;
}

export interface PricingPlan {
    id: string;
    name: string;
    periodLabel: string;
    durationText: string;
    priceIdr: number;
    formattedPrice: string;
    description: string;
    recommended: boolean;
    shardImages: string[];
    features: string[];
}

export interface DeviceShowcaseItem {
    id: string;
    device: string;
    gameTitle: string;
    steamAppId: number;
    gameplayImage: string;
    note: string;
}

export const GAMES_CATALOG: GameItem[] = rawCatalog as GameItem[];

export const ALL_GENRES: GameGenre[] = [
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

export const GENRE_SHOWCASE: Array<{ genre: GameGenre; image: string; description: string }> = [
    {
        genre: 'Open World',
        image: '/games-media/pc/og-gta4-art.jpg',
        description: 'Boundless cities and sandbox maps built for exploration',
    },
    {
        genre: 'Action',
        image: '/games-media/pc/og-san-andreas-art.jpg',
        description: 'High-stakes heists, fast combat, and explosive missions',
    },
    {
        genre: 'Adventure',
        image: '/games-media/pc/og-minecraft.jpg',
        description: 'Craft, survive, and explore across endless worlds',
    },
    {
        genre: 'Sports',
        image: '/games-media/pc/og-pes-2011-art.jpg',
        description: 'Full-pitch football matches and classic arcade sports',
    },
    {
        genre: 'Racing',
        image: '/games-media/pc/og-hit-and-run.jpg',
        description: 'Street chases, stunts, and high-speed arcade circuits',
    },
    {
        genre: 'Arcade',
        image: '/games-media/retro/mslug3-450.webp',
        description: 'Neo Geo, Capcom CPS, and timeless coin-op classics',
    },
];

export const DEVICE_SHOWCASE: DeviceShowcaseItem[] = [
    {
        id: 'tv',
        device: 'Smart TV',
        gameTitle: 'Grand Theft Auto: Vice City',
        steamAppId: 0,
        gameplayImage: '/games-media/pc/og-vice-city.jpg',
        note: 'Living-room big screen with wireless controller support',
    },
    {
        id: 'laptop',
        device: 'Laptop',
        gameTitle: 'Grand Theft Auto: San Andreas',
        steamAppId: 0,
        gameplayImage: '/games-media/pc/og-san-andreas-art.jpg',
        note: 'Play straight in the browser without a discrete GPU',
    },
    {
        id: 'desktop',
        device: 'Desktop PC',
        gameTitle: 'Grand Theft Auto IV',
        steamAppId: 0,
        gameplayImage: '/games-media/pc/og-gta4-art.jpg',
        note: 'Save drive space with zero massive downloads',
    },
    {
        id: 'tablet',
        device: 'Tablet',
        gameTitle: 'Minecraft',
        steamAppId: 0,
        gameplayImage: '/games-media/pc/og-minecraft.jpg',
        note: 'Portable sessions ready wherever you unwind',
    },
    {
        id: 'smartphone',
        device: 'Smartphone',
        gameTitle: 'Grand Theft Auto: Vice City',
        steamAppId: 0,
        gameplayImage: '/games-media/pc/vice-city.jpg',
        note: 'Pick up your synced progress right in your hands',
    },
];

export const PRICING_PLANS: PricingPlan[] = [
    {
        id: 'daily',
        name: 'Daily Pass',
        periodLabel: 'per day',
        durationText: '1 day',
        priceIdr: 30000,
        formattedPrice: 'Rp 30.000',
        description: 'Full 24-hour Premium access. Ideal for trying the catalog or a weekend session.',
        recommended: false,
        shardImages: [
            '/games-media/pc/og-gta3.jpg',
            '/games-media/pc/og-san-andreas-art.jpg',
            '/games-media/pc/og-vice-city.jpg',
            '/games-media/pc/og-gta4-art.jpg',
            '/games-media/pc/og-minecraft.jpg',
            '/games-media/pc/og-pes-2011-art.jpg',
        ],
        features: [
            'Full access to the 500+ PC, Retro Arcade & Flash catalog',
            'Cloud gaming with zero local installation',
            'No massive downloads or manual patches',
            'High-quality streaming scaled to server capacity',
            'Play across Desktop, Laptop, Mobile, and Smart TV',
            'Synced favorites and play history on your account',
        ],
    },
    {
        id: 'weekly',
        name: 'Weekly Pass',
        periodLabel: 'per week',
        durationText: '7 days',
        priceIdr: 150000,
        formattedPrice: 'Rp 150.000',
        description: '7 full days of Premium access. Plenty of time to finish a major campaign.',
        recommended: false,
        shardImages: [
            '/games-media/pc/og-san-andreas-art.jpg',
            '/games-media/pc/og-vice-city.jpg',
            '/games-media/pc/og-gta3.jpg',
            '/games-media/pc/og-hit-and-run.jpg',
            '/games-media/pc/og-minecraft.jpg',
            '/games-media/pc/og-pes-2011-art.jpg',
        ],
        features: [
            'Full access to the 500+ PC, Retro Arcade & Flash catalog',
            'Cloud gaming with zero local installation',
            'No massive downloads or manual patches',
            'High-quality streaming scaled to server capacity',
            'Play across Desktop, Laptop, Mobile, and Smart TV',
            'Priority session queue when the streaming backend launches',
        ],
    },
    {
        id: 'monthly',
        name: 'Monthly Pass',
        periodLabel: 'per month',
        durationText: '30 days',
        priceIdr: 250000,
        formattedPrice: 'Rp 250.000',
        description: '30 full days of Premium access. The lowest daily cost across every plan.',
        recommended: true,
        shardImages: [
            '/games-media/pc/og-gta4-art.jpg',
            '/games-media/pc/og-san-andreas-art.jpg',
            '/games-media/pc/og-vice-city.jpg',
            '/games-media/pc/og-minecraft.jpg',
            '/games-media/pc/og-hit-and-run.jpg',
            '/games-media/pc/og-gta3.jpg',
        ],
        features: [
            'Full access to the 500+ PC, Retro Arcade & Flash catalog',
            'Cloud gaming with zero local installation',
            'No massive downloads or manual patches',
            'High-quality streaming scaled to server capacity',
            'Play across Desktop, Laptop, Mobile, and Smart TV',
            'Priority support and early access to new SkyPlay features',
        ],
    },
];

const DIRECT_ENGINE_URLS: Record<string, string> = {
    'san-andreas': '/games/gtasan/engine.html',
    gta4: '/games/gta4/engine.html',
    'pes-2011': '/games/pes/engine.html',
    minecraft: '/eaglercraft/1.8.8/app.html',
};

const PLAY_INFO_BY_SLUG = new Map<string, { playUrl: string; engine: string }>(
    GAMES_CATALOG
        .filter((item) => Boolean(item.runtimeType && item.runtimeId))
        .map((item) => [
            item.slug,
            {
                playUrl: DIRECT_ENGINE_URLS[item.slug] ?? `/api/play/${encodeURIComponent(item.slug)}`,
                engine: item.engine ?? 'WASM Engine',
            },
        ]),
);

export function findGameBySlug(slug: string): GameItem | undefined {
    return GAMES_CATALOG.find((item) => item.slug === slug);
}

export function getGamePlayInfo(slug: string): { playUrl: string; engine: string } | undefined {
    return PLAY_INFO_BY_SLUG.get(slug);
}
