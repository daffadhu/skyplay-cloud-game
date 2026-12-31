'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Cloud, Devices, HardDrives } from '@phosphor-icons/react';
import { GAMES_CATALOG, GENRE_SHOWCASE, type GameItem } from '../data/games.data';
import { HeroSection } from '../components/sections/hero.section';
import { DeviceShowcaseSection } from '../components/sections/device.showcase.section';
import { GameGalaxySection } from '../components/sections/game.galaxy.section';
import { GameCarouselSection } from '../components/sections/game.carousel.section';
import { SpotlightSliderSection } from '../components/sections/spotlight.slider.section';
import { HowItWorksSection } from '../components/sections/how.it.works.section';
import { ScrollRevealSection } from '../components/motion/scroll.reveal.section';
import { SessionModal } from '../components/ui/session.modal';
import { useAccount } from '../context/account.context';
import {
    formatCompactPriceBadge,
    formatPlanPriceIdr,
    getPeriodLabel,
    type ActivePlanRecord,
} from '../lib/plan-format';

interface HomePageProps {
    activePlans?: ActivePlanRecord[];
    games?: GameItem[];
}

const STEAM_CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';

const PRIMARY_SPOTLIGHT_SLUGS = [
    'cyberpunk-2077',
    'elden-ring',
    'red-dead-redemption-2',
    'black-myth-wukong',
    'grand-theft-auto-v',
];

const SECONDARY_SPOTLIGHT_SLUGS = [
    'god-of-war-ragnarok',
    'marvels-spider-man-2',
    'the-witcher-3-wild-hunt',
    'resident-evil-4',
    'ghost-of-tsushima',
];

function pickSpotlightGames(catalog: GameItem[], preferredSlugs: string[], fallbackStart: number): GameItem[] {
    const picked = preferredSlugs
        .map((slug) => catalog.find((game) => game.slug === slug))
        .filter((game): game is GameItem => Boolean(game));
    if (picked.length > 0) {
        return picked;
    }
    const featured = catalog.filter((game) => game.sections.includes('featured'));
    const pool = featured.length > 0 ? featured : catalog;
    return pool.slice(fallbackStart, fallbackStart + 5);
}

const PROMO_STRIP_APPS = [
    { appId: 1091500, title: 'Cyberpunk 2077' },
    { appId: 2358720, title: 'Black Myth: Wukong' },
    { appId: 2322010, title: 'God of War Ragnarok' },
    { appId: 1145360, title: 'Hades' },
];

export function HomePage({ activePlans, games }: HomePageProps) {
    const catalog = games && games.length > 0 ? games : GAMES_CATALOG;
    const heroGames = catalog.filter((game) => game.sections.includes('hero'));
    const popularGames = catalog.filter((game) => game.sections.includes('popular'));
    const recentGames = catalog.filter((game) => game.sections.includes('recent'));
    const primarySpotlightGames = pickSpotlightGames(catalog, PRIMARY_SPOTLIGHT_SLUGS, 0);
    const secondarySpotlightGames = pickSpotlightGames(catalog, SECONDARY_SPOTLIGHT_SLUGS, 5);

    const { recordRecent } = useAccount();
    const [modalGame, setModalGame] = useState<GameItem | undefined>(undefined);

    const lowestPlan = activePlans && activePlans.length > 0 ? activePlans[0] : undefined;
    const startingPriceBadge = lowestPlan ? formatCompactPriceBadge(lowestPlan) : 'RP 30K/DAY';
    const startingPriceText = lowestPlan
        ? `${formatPlanPriceIdr(lowestPlan.priceIdr)} ${getPeriodLabel(lowestPlan.durationDays)}`
        : 'Rp 30.000 per day';

    function handlePlayPreview(game: GameItem): void {
        recordRecent(game.slug);
        setModalGame(game);
    }

    return (
        <>
            <HeroSection
                games={heroGames.length > 0 ? heroGames : catalog.slice(0, 5)}
                onPlayPreview={handlePlayPreview}
                startingPriceBadge={startingPriceBadge}
            />

            <DeviceShowcaseSection />

            <ScrollRevealSection
                className="border-y py-16 lg:py-20"
                style={{ backgroundColor: 'var(--sp-bg-elevated)', borderColor: 'var(--sp-border)' }}
            >
                <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
                    <div className="gsap-reveal relative lg:col-span-6">
                        <div
                            className="chamfer-lg sp-panel overflow-hidden border p-3 sm:p-4"
                            style={{ borderColor: 'var(--sp-border-strong)' }}
                        >
                            <div className="mb-2.5 flex items-center justify-between px-1 font-mono-tech text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-text-muted)' }}>
                                <span>SKYPLAY DESKTOP NODE</span>
                                <span style={{ color: 'var(--sp-accent)' }}>1080P // 60FPS TARGET</span>
                            </div>
                            <div className="chamfer-md overflow-hidden border" style={{ borderColor: 'var(--sp-border)' }}>
                                <img
                                    src={`${STEAM_CDN}/1245620/library_hero.jpg`}
                                    alt="Elden Ring on SkyPlay Cloud desktop view"
                                    width={1920}
                                    height={1080}
                                    loading="lazy"
                                    className="gsap-parallax-media aspect-[16/9] w-full object-cover will-change-transform"
                                />
                            </div>
                            <div className="mt-3 grid grid-cols-4 gap-2">
                                {PROMO_STRIP_APPS.map((item) => (
                                    <div
                                        key={item.appId}
                                        className="chamfer-sm overflow-hidden border"
                                        style={{ borderColor: 'var(--sp-border)' }}
                                    >
                                        <img
                                            src={`${STEAM_CDN}/${item.appId}/header.jpg`}
                                            alt={item.title}
                                            width={460}
                                            height={215}
                                            loading="lazy"
                                            className="aspect-[16/9] w-full object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div
                            className="chamfer-md sp-surface absolute -right-2 -bottom-6 hidden w-36 overflow-hidden border-2 shadow-2xl sm:block lg:-right-4"
                            style={{ borderColor: 'var(--sp-accent)' }}
                        >
                            <div className="px-2 py-1 font-mono-tech text-[9px] font-bold uppercase tracking-wider" style={{ backgroundColor: 'var(--sp-bg-panel)', color: 'var(--sp-accent)' }}>
                                MOBILE SYNC
                            </div>
                            <img
                                src={`${STEAM_CDN}/2358720/library_600x900.jpg`}
                                alt="Black Myth: Wukong on mobile device"
                                width={600}
                                height={900}
                                loading="lazy"
                                className="aspect-[2/3] w-full object-cover"
                            />
                        </div>
                    </div>

                    <div className="lg:col-span-6 lg:pl-4">
                        <p className="gsap-reveal font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            CLOUD GAMING ARCHITECTURE
                        </p>
                        <h2 className="gsap-reveal mt-2 font-display text-2xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                            Heavy games, zero hardware strain
                        </h2>

                        <ul className="mt-8 flex flex-col gap-5">
                            <li className="gsap-reveal flex items-start gap-4 border-b pb-5" style={{ borderColor: 'var(--sp-border)' }}>
                                <span
                                    className="chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                    style={{ backgroundColor: 'var(--sp-accent-surface)', color: 'var(--sp-accent)' }}
                                >
                                    <Cloud size={22} weight="bold" aria-hidden="true" />
                                </span>
                                <div>
                                    <h3 className="font-display text-base sm:text-lg" style={{ color: 'var(--sp-text)' }}>
                                        Your games, our servers
                                    </h3>
                                    <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                        Built to run games on remote hardware and stream them straight to your screen. Live streaming coming soon.
                                    </p>
                                </div>
                            </li>

                            <li className="gsap-reveal flex items-start gap-4 border-b pb-5" style={{ borderColor: 'var(--sp-border)' }}>
                                <span
                                    className="chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                    style={{ backgroundColor: 'var(--sp-accent-surface)', color: 'var(--sp-accent)' }}
                                >
                                    <HardDrives size={22} weight="bold" aria-hidden="true" />
                                </span>
                                <div>
                                    <h3 className="font-display text-base sm:text-lg" style={{ color: 'var(--sp-text)' }}>
                                        No downloads, no manual updates
                                    </h3>
                                    <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                        No hundred-gigabyte installs eating up your SSD or waiting on lengthy patches before you play.
                                    </p>
                                </div>
                            </li>

                            <li className="gsap-reveal flex items-start gap-4">
                                <span
                                    className="chamfer-sm flex h-11 w-11 shrink-0 items-center justify-center"
                                    style={{ backgroundColor: 'var(--sp-accent-surface)', color: 'var(--sp-accent)' }}
                                >
                                    <Devices size={22} weight="bold" aria-hidden="true" />
                                </span>
                                <div>
                                    <h3 className="font-display text-base sm:text-lg" style={{ color: 'var(--sp-text)' }}>
                                        One account, any screen
                                    </h3>
                                    <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                                        Your favorites list and recently viewed history stay neatly synced across all your devices.
                                    </p>
                                </div>
                            </li>
                        </ul>

                        <div className="gsap-reveal mt-8">
                            <Link
                                href="/pricing"
                                className="sp-btn-primary chamfer-sm inline-flex min-h-12 items-center px-6 text-xs"
                            >
                                View Plan Options
                            </Link>
                        </div>
                    </div>
                </div>
            </ScrollRevealSection>

            <GameGalaxySection games={catalog.slice(0, 14)} onQuickPlay={handlePlayPreview} />

            <SpotlightSliderSection
                eyebrow="MAIN SPOTLIGHT"
                games={primarySpotlightGames}
                align="right"
                onPlayPreview={handlePlayPreview}
            />

            <GameCarouselSection
                eyebrow="MOST PLAYED"
                title="Popular picks"
                games={popularGames.length > 0 ? popularGames : catalog.slice(0, 6)}
                onQuickPlay={handlePlayPreview}
            />

            <ScrollRevealSection className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
                <div className="gsap-reveal">
                    <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                        GENRE CATEGORIES
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl" style={{ color: 'var(--sp-text)' }}>
                        Browse by genre
                    </h2>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {GENRE_SHOWCASE.map((item) => (
                        <Link
                            key={item.genre}
                            href={`/games?genre=${encodeURIComponent(item.genre)}`}
                            className="gsap-reveal chamfer-md group relative overflow-hidden border transition-colors hover:border-[var(--sp-accent)]"
                            style={{ borderColor: 'var(--sp-border)', backgroundColor: '#050811' }}
                        >
                            <div className="relative aspect-[16/9] w-full">
                                <img
                                    src={`${STEAM_CDN}/${item.steamAppId}/header.jpg`}
                                    alt={`${item.genre} genre`}
                                    width={460}
                                    height={215}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                                />
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.2) 0%, rgba(5, 8, 17, 0.92) 100%)',
                                    }}
                                />
                                <div className="absolute right-0 bottom-0 left-0 p-4">
                                    <span className="font-display text-lg text-white">{item.genre}</span>
                                    <p className="mt-0.5 text-xs text-slate-300">{item.description}</p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </ScrollRevealSection>

            <SpotlightSliderSection
                eyebrow="EDITOR'S PICKS"
                games={secondarySpotlightGames}
                align="left"
                onPlayPreview={handlePlayPreview}
            />

            <HowItWorksSection />

            <GameCarouselSection
                eyebrow="CATALOG UPDATES"
                title="Recently added"
                games={recentGames.length > 0 ? recentGames : catalog.slice(0, 6)}
                onQuickPlay={handlePlayPreview}
            />

            <ScrollRevealSection className="mx-auto max-w-[1400px] px-4 pt-12 sm:px-6 lg:px-10">
                <div
                    className="gsap-reveal sp-panel chamfer-lg flex flex-col items-start justify-between gap-6 border p-8 sm:flex-row sm:items-center sm:p-12"
                    style={{ borderColor: 'var(--sp-border-strong)' }}
                >
                    <div>
                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            READY TO JOIN
                        </p>
                        <h2 className="mt-2 font-display text-2xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                            Your game universe. Anywhere.
                        </h2>
                        <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--sp-text-muted)' }}>
                            Premium access passes starting from {startingPriceText}.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/pricing"
                            className="sp-btn-primary chamfer-sm inline-flex min-h-12 items-center px-6 text-xs"
                        >
                            View Pricing Plans
                        </Link>
                        <Link
                            href="/register"
                            className="sp-btn-outline chamfer-sm inline-flex min-h-12 items-center px-6 text-xs"
                        >
                            Create Free Account
                        </Link>
                    </div>
                </div>
            </ScrollRevealSection>

            <SessionModal game={modalGame} onClose={() => setModalGame(undefined)} />
        </>
    );
}
