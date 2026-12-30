export type GameGenre = 'Action' | 'RPG' | 'Open World' | 'Adventure' | 'Racing' | 'Horror' | 'FPS' | 'Sports';

export interface GameItem {
    slug: string;
    steamAppId: number;
    title: string;
    genres: GameGenre[];
    releaseYear: number;
    developer: string;
    tier: 'Premium';
    summary: string;
    heroImage: string;
    headerImage: string;
    coverImage: string;
    gameplayImage: string;
    trailerUrl?: string;
    sections: Array<'hero' | 'featured' | 'popular' | 'recent'>;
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
    shardAppIds: number[];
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

const STEAM_CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const STEAM_SCREENSHOT_CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps';

const GAMEPLAY_SCREENSHOTS: Record<number, string> = {
    1091500: `${STEAM_SCREENSHOT_CDN}/1091500/ss_2f649b68d579bf87011487d29bc4ccbfdd97d34f.1920x1080.jpg?t=1794474878`,
    1145360: `${STEAM_SCREENSHOT_CDN}/1145360/ss_c0fed447426b69981cf1721756acf75369801b31.1920x1080.jpg?t=1758127023`,
    1174180: `${STEAM_SCREENSHOT_CDN}/1174180/ss_66b553f4c209476d3e4ce25fa4714002cc914c4f.1920x1080.jpg?t=1759502961`,
    1551360: `${STEAM_SCREENSHOT_CDN}/1551360/ss_cf56e25a0290556ba83229eb0ab370d10be0407c.1920x1080.jpg?t=1788546569`,
    2215430: `${STEAM_SCREENSHOT_CDN}/2215430/ss_51eb1a47a41271abb0aa781de576f704d95b601b.1920x1080.jpg?t=1763409398`,
    2322010: `${STEAM_SCREENSHOT_CDN}/2322010/ss_7c59382e67eadf779e0e15c3837ee91158237f11.600x338.jpg?t=1776465233`,
};

const STEAM_TRAILER_CDN = 'https://video.akamai.steamstatic.com/store_trailers';

const TRAILER_URLS: Record<number, string> = {
    1245620: `${STEAM_TRAILER_CDN}/1245620/468149/7d588828f80907ca97efdcb1e6ef72b4ce2b1d0d/1750650511/hls_264_master.m3u8?t=1654109241`,
    1091500: `${STEAM_TRAILER_CDN}/1091500/512843956/7ddc0c953816d19d719b299eb76b1ce188e17225/1792676918/hls_264_master.m3u8?t=1792682496`,
    2322010: `${STEAM_TRAILER_CDN}/2322010/754785/cd4512509a851f1f5e98b3ddffdda87de8bac9f1/1750811709/hls_264_master.m3u8?t=1726759092`,
    1174180: `${STEAM_TRAILER_CDN}/1174180/254764/7a9619def1d2b41fbb7aeab0ebd6a2b4ada81f0d/1750634248/hls_264_master.m3u8?t=1574881352`,
    2358720: `${STEAM_TRAILER_CDN}/2358720/743632/6acf4311bb6a59d300b902ab6a3f445215089d9c/1750812851/hls_264_master.m3u8?t=1729236218`,
    271590: `${STEAM_TRAILER_CDN}/271590/844302/de4ad49997171bd3f4d05299cc3e718cfe0307ee/1751269402/hls_264_master.m3u8?t=1741119978`,
    1551360: `${STEAM_TRAILER_CDN}/1551360/442268/66eddb8cdf196bf7c8d9bb8e8895bd7f60133cc1/1750700745/hls_264_master.m3u8?t=1647525311`,
    2651280: `${STEAM_TRAILER_CDN}/2651280/820778/e9b06e98d15624caa4e550f4a6e54067e1dcc995/1746999933/hls_264_master.m3u8?t=1738262051`,
    990080: `${STEAM_TRAILER_CDN}/990080/1375135040/954f940cc193696b7733f9eacfa43a2cdadb1db5/1778796137/hls_264_master.m3u8?t=1778797472`,
    1938090: `${STEAM_TRAILER_CDN}/1938090/1771221120/379a67ee41e67758e2acf9d5f42d2198c362338a/1793907961/hls_264_master.m3u8?t=1793941321`,
    292030: `${STEAM_TRAILER_CDN}/292030/1018852715/bf5e4c4a6409b1714754e691e778ae9f66ab9907/1790683068/hls_264_master.m3u8?t=1790693333`,
    2050650: `${STEAM_TRAILER_CDN}/2050650/657543/62897c75b76435f94d74022dd4d4fdd3299b23ad/1750745196/hls_264_master.m3u8?t=1707455790`,
    1593500: `${STEAM_TRAILER_CDN}/1593500/423179/503f509cd6c9964f790867e6cda8542789136b85/1750704708/hls_264_master.m3u8?t=1639001817`,
    2215430: `${STEAM_TRAILER_CDN}/2215430/698141/03040bb2f64897340d437089399b9815d399e2e2/1750809557/hls_264_master.m3u8?t=1716411558`,
    1888930: `${STEAM_TRAILER_CDN}/1888930/550396/09468ce88d62c431fbbbbbc89c3a0c1b84e50ca8/1750740074/hls_264_master.m3u8?t=1680015399`,
    814380: `${STEAM_TRAILER_CDN}/814380/322401/63cf1fdf9c16536f04b08a5b1939909f7a99a340/1750586450/hls_264_master.m3u8?t=1603837979`,
    2420110: `${STEAM_TRAILER_CDN}/2420110/673729/da330af842f0deee5a8b1b84a79c0f1cd24f68df/1750814445/hls_264_master.m3u8?t=1711032973`,
    1222140: `${STEAM_TRAILER_CDN}/1222140/282775/c86acba0a15a3378984a05920f3513b23bba9147/1750644428/hls_264_master.m3u8?t=1590429401`,
    2054970: `${STEAM_TRAILER_CDN}/2054970/677540/0401ba618982534aef25238482158a9de6549a5e/1750745434/hls_264_master.m3u8?t=1711065707`,
    1888160: `${STEAM_TRAILER_CDN}/1888160/604152/f1e1617a62c136af3b700d276b39cc4818bfdffc/1750739946/hls_264_master.m3u8?t=1693923018`,
    1627720: `${STEAM_TRAILER_CDN}/1627720/614254/a2464aab03521fe2627046afc34a74067cca84fc/1750713680/hls_264_master.m3u8?t=1696396705`,
    1145360: `${STEAM_TRAILER_CDN}/1145360/312686/b0312c49135823cc34946e98148abfb8da71f0fb/1750627549/hls_264_master.m3u8?t=1600353465`,
    1623730: `${STEAM_TRAILER_CDN}/1623730/1248102289/5810f9197a1aa0ad560333997b04947d443c7bcd/1783607226/hls_264_master.m3u8?t=1783652949`,
    1086940: `${STEAM_TRAILER_CDN}/1086940/637951/59ca25b847b0e471638d1e2474acf71b068d57f0/1750615003/hls_264_master.m3u8?t=1797422383`,
};

function createGame(
    slug: string,
    steamAppId: number,
    title: string,
    genres: GameGenre[],
    releaseYear: number,
    developer: string,
    summary: string,
    sections: Array<'hero' | 'featured' | 'popular' | 'recent'>,
): GameItem {
    return {
        slug,
        steamAppId,
        title,
        genres,
        releaseYear,
        developer,
        tier: 'Premium',
        summary,
        heroImage: `${STEAM_CDN}/${steamAppId}/library_hero.jpg`,
        headerImage: `${STEAM_CDN}/${steamAppId}/header.jpg`,
        coverImage: `${STEAM_CDN}/${steamAppId}/library_600x900.jpg`,
        gameplayImage: GAMEPLAY_SCREENSHOTS[steamAppId] ?? `${STEAM_CDN}/${steamAppId}/header.jpg`,
        trailerUrl: TRAILER_URLS[steamAppId],
        sections,
    };
}

export const GAMES_CATALOG: GameItem[] = [
    createGame(
        'elden-ring',
        1245620,
        'Elden Ring',
        ['RPG', 'Open World', 'Action'],
        2022,
        'FromSoftware',
        'Explore the vast Lands Between and face towering bosses in an acclaimed fantasy world crafted by Hidetaka Miyazaki and George R. R. Martin.',
        ['hero', 'featured'],
    ),
    createGame(
        'cyberpunk-2077',
        1091500,
        'Cyberpunk 2077',
        ['RPG', 'Open World'],
        2020,
        'CD PROJEKT RED',
        'An open-world action RPG set in the neon megalopolis of Night City, packed with corporate intrigue, cybernetic upgrades, and branching choices.',
        ['hero', 'featured'],
    ),
    createGame(
        'god-of-war-ragnarok',
        2322010,
        'God of War Ragnarok',
        ['Action', 'Adventure'],
        2022,
        'Santa Monica Studio',
        'Journey with Kratos and Atreus across the Nine Realms as Fimbulwinter closes in and Norse gods prepare for war.',
        ['hero', 'featured'],
    ),
    createGame(
        'red-dead-redemption-2',
        1174180,
        'Red Dead Redemption 2',
        ['Action', 'Adventure', 'Open World'],
        2018,
        'Rockstar Games',
        'Follow Arthur Morgan and the Van der Linde gang fighting to survive the twilight of the American frontier in a living open world.',
        ['hero', 'featured'],
    ),
    createGame(
        'black-myth-wukong',
        2358720,
        'Black Myth: Wukong',
        ['Action', 'RPG'],
        2024,
        'Game Science',
        'An action RPG rooted in classic Chinese mythology Journey to the West, blending fast staff combat with cinematic boss encounters.',
        ['hero', 'featured'],
    ),
    createGame(
        'grand-theft-auto-v',
        271590,
        'Grand Theft Auto V',
        ['Action', 'Adventure', 'Open World'],
        2013,
        'Rockstar North',
        'Three interconnected protagonists pull off high-stakes heists across Los Santos with full open-city freedom.',
        ['featured'],
    ),
    createGame(
        'forza-horizon-5',
        1551360,
        'Forza Horizon 5',
        ['Racing', 'Open World'],
        2021,
        'Playground Games',
        'An open-world racing festival across Mexico\'s deserts, jungles, and mountain passes featuring hundreds of licensed cars.',
        ['featured'],
    ),
    createGame(
        'marvels-spider-man-2',
        2651280,
        'Marvel\'s Spider-Man 2',
        ['Action', 'Open World'],
        2023,
        'Insomniac Games',
        'Peter Parker and Miles Morales team up to defend New York against Venom and Kraven the Hunter.',
        ['featured'],
    ),
    createGame(
        'hogwarts-legacy',
        990080,
        'Hogwarts Legacy',
        ['RPG', 'Open World'],
        2023,
        'Avalanche Software',
        'Step into 1800s Hogwarts as a student of magic—master spells, brew potions, and uncover ancient wizarding secrets.',
        ['featured'],
    ),
    createGame(
        'call-of-duty',
        1938090,
        'Call of Duty',
        ['FPS', 'Action'],
        2022,
        'Infinity Ward',
        'Modern tactical gunplay featuring covert special-ops campaigns and fast-paced competitive multiplayer.',
        ['featured'],
    ),
    createGame(
        'the-witcher-3-wild-hunt',
        292030,
        'The Witcher 3: Wild Hunt',
        ['RPG', 'Open World'],
        2015,
        'CD PROJEKT RED',
        'Hunt monsters as Geralt of Rivia on a sweeping quest to find Ciri across war-torn kingdoms and perilous wilds.',
        ['featured'],
    ),
    createGame(
        'resident-evil-4',
        2050650,
        'Resident Evil 4',
        ['Action', 'Horror'],
        2023,
        'CAPCOM',
        'A ground-up survival horror remake following Leon S. Kennedy\'s rescue mission in a remote village overrun by biological threats.',
        ['featured'],
    ),
    createGame(
        'god-of-war',
        1593500,
        'God of War',
        ['Action', 'Adventure'],
        2018,
        'Santa Monica Studio',
        'A bold new chapter for Kratos as a father in the Norse wilds, anchored by weighty Leviathan Axe combat.',
        ['popular'],
    ),
    createGame(
        'ghost-of-tsushima',
        2215430,
        'Ghost of Tsushima',
        ['Action', 'Adventure', 'Open World'],
        2020,
        'Sucker Punch Productions',
        'Defend Tsushima Island as Jin Sakai, balancing traditional samurai swordplay with stealth tactics.',
        ['popular'],
    ),
    createGame(
        'the-last-of-us-part-i',
        1888930,
        'The Last of Us Part I',
        ['Action', 'Horror'],
        2022,
        'Naughty Dog',
        'Joel and Ellie\'s emotional cross-country journey through a post-pandemic America, rebuilt with modern visuals.',
        ['popular'],
    ),
    createGame(
        'sekiro-shadows-die-twice',
        814380,
        'Sekiro: Shadows Die Twice',
        ['Action'],
        2019,
        'FromSoftware',
        'Precision shinobi combat set in Sengoku-era Japan, demanding razor-sharp blade parries and prosthetic mastery.',
        ['popular'],
    ),
    createGame(
        'horizon-forbidden-west',
        2420110,
        'Horizon Forbidden West',
        ['Action', 'RPG', 'Open World'],
        2022,
        'Guerrilla Games',
        'Venture with Aloy into a majestic western frontier ruled by colossal machines to restore Earth\'s failing biosphere.',
        ['popular'],
    ),
    createGame(
        'detroit-become-human',
        1222140,
        'Detroit: Become Human',
        ['Adventure'],
        2018,
        'Quantic Dream',
        'A futuristic interactive narrative following three androids in 2038 Detroit where every decision reshapes the outcome.',
        ['popular'],
    ),
    createGame(
        'dragons-dogma-2',
        2054970,
        'Dragon\'s Dogma 2',
        ['RPG', 'Open World'],
        2024,
        'CAPCOM',
        'A classic fantasy adventure alongside AI Pawn companions in dynamic battles against colossal beasts.',
        ['recent'],
    ),
    createGame(
        'armored-core-vi',
        1888160,
        'Armored Core VI',
        ['Action'],
        2023,
        'FromSoftware',
        'Assemble custom combat mechs and dominate high-speed three-dimensional battlefields on Rubicon 3.',
        ['recent'],
    ),
    createGame(
        'lies-of-p',
        1627720,
        'Lies of P',
        ['Action', 'RPG'],
        2023,
        'NEOWIZ',
        'A dark Belle Epoque retelling of Pinocchio in the city of Krat, featuring modular weapon assembly and souls-like combat.',
        ['recent'],
    ),
    createGame(
        'hades',
        1145360,
        'Hades',
        ['Action', 'RPG'],
        2020,
        'Supergiant Games',
        'A fast-paced roguelike where Zagreus fights his way out of the Greek Underworld armed with boons from Olympus.',
        ['recent'],
    ),
    createGame(
        'palworld',
        1623730,
        'Palworld',
        ['Action', 'Open World'],
        2024,
        'Pocketpair',
        'Survive, build bases, and battle alongside dozens of unique Pal creatures across an open-world island.',
        ['recent'],
    ),
    createGame(
        'baldurs-gate-3',
        1086940,
        'Baldur\'s Gate 3',
        ['RPG', 'Adventure'],
        2023,
        'Larian Studios',
        'A deep Dungeons & Dragons tactical RPG offering unmatched dialogue freedom, turn-based combat, and branching storytelling.',
        ['recent'],
    ),
];

export const ALL_GENRES: GameGenre[] = [
    'Action',
    'RPG',
    'Open World',
    'Adventure',
    'Racing',
    'Horror',
    'FPS',
    'Sports',
];

export const GENRE_SHOWCASE: Array<{ genre: GameGenre; steamAppId: number; description: string }> = [
    { genre: 'Action', steamAppId: 1245620, description: 'Intense combat and razor-sharp reflexes' },
    { genre: 'RPG', steamAppId: 292030, description: 'Deep character builds and rich worlds' },
    { genre: 'Racing', steamAppId: 1551360, description: 'High-speed thrills across open roads' },
    { genre: 'Horror', steamAppId: 2050650, description: 'Tense atmospheres and survival dread' },
    { genre: 'Open World', steamAppId: 1174180, description: 'Boundless maps built for exploration' },
    { genre: 'Adventure', steamAppId: 2322010, description: 'Cinematic journeys full of discovery' },
];

export const DEVICE_SHOWCASE: DeviceShowcaseItem[] = [
    {
        id: 'tv',
        device: 'Smart TV',
        gameTitle: 'Red Dead Redemption 2',
        steamAppId: 1174180,
        gameplayImage: GAMEPLAY_SCREENSHOTS[1174180],
        note: 'Living-room big screen with wireless controller support',
    },
    {
        id: 'laptop',
        device: 'Laptop',
        gameTitle: 'Cyberpunk 2077',
        steamAppId: 1091500,
        gameplayImage: GAMEPLAY_SCREENSHOTS[1091500],
        note: 'Play straight in the browser without a discrete GPU',
    },
    {
        id: 'desktop',
        device: 'Desktop PC',
        gameTitle: 'Forza Horizon 5',
        steamAppId: 1551360,
        gameplayImage: GAMEPLAY_SCREENSHOTS[1551360],
        note: 'Save drive space with zero massive downloads',
    },
    {
        id: 'tablet',
        device: 'Tablet',
        gameTitle: 'Ghost of Tsushima',
        steamAppId: 2215430,
        gameplayImage: GAMEPLAY_SCREENSHOTS[2215430],
        note: 'Portable sessions ready wherever you unwind',
    },
    {
        id: 'smartphone',
        device: 'Smartphone',
        gameTitle: 'Hades',
        steamAppId: 1145360,
        gameplayImage: GAMEPLAY_SCREENSHOTS[1145360],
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
        shardAppIds: [271590, 1091500, 2358720, 1245620, 1551360, 2651280],
        features: [
            'Full access to the Premium AAA game catalog',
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
        shardAppIds: [1174180, 271590, 1091500, 2358720, 1245620, 1551360],
        features: [
            'Full access to the Premium AAA game catalog',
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
        shardAppIds: [1091500, 2358720, 1245620, 1551360, 2651280, 2322010],
        features: [
            'Full access to the Premium AAA game catalog',
            'Cloud gaming with zero local installation',
            'No massive downloads or manual patches',
            'High-quality streaming scaled to server capacity',
            'Play across Desktop, Laptop, Mobile, and Smart TV',
            'Priority support and early access to new SkyPlay features',
        ],
    },
];

export function findGameBySlug(slug: string): GameItem | undefined {
    return GAMES_CATALOG.find((item) => item.slug === slug);
}
