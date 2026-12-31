'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, Stack } from '@phosphor-icons/react';
import { GAMES_CATALOG, type GameItem } from '../../data/games.data';

interface HeroSectionProps {
    games?: GameItem[];
    onPlayPreview: (game: GameItem) => void;
    startingPriceBadge?: string;
}

const DEFAULT_HERO_GAMES = GAMES_CATALOG.filter((game) => game.sections.includes('hero'));

export function HeroSection({ games, onPlayPreview, startingPriceBadge = 'RP 30K/DAY' }: HeroSectionProps) {
    const heroGames = games && games.length > 0 ? games : DEFAULT_HERO_GAMES;
    const [activeIndex, setActiveIndex] = useState(0);
    const [autoPlay, setAutoPlay] = useState(true);
    const activeGame = heroGames[activeIndex] ?? heroGames[0];

    useEffect(() => {
        if (!autoPlay || heroGames.length <= 1) {
            return;
        }
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            return;
        }
        const timer = window.setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % heroGames.length);
        }, 6500);
        return () => window.clearInterval(timer);
    }, [autoPlay, heroGames.length]);

    return (
        <section className="relative overflow-hidden border-b" style={{ borderColor: 'var(--sp-border)' }}>
            <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                    <div className="lg:col-span-5">
                        <div className="mb-4 flex items-center gap-3 font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            <span className="inline-block h-0.5 w-7" style={{ backgroundColor: 'var(--sp-accent)' }} aria-hidden="true" />
                            <span>CLOUD STREAMING NODE // ID</span>
                        </div>

                        <h1
                            className="font-display text-3xl leading-[1.12] tracking-tight sm:text-5xl"
                            style={{ color: 'var(--sp-text)' }}
                        >
                            ONE ACCOUNT.
                            <span className="mt-1 block" style={{ color: 'var(--sp-accent)' }}>
                                EVERY SCREEN.
                            </span>
                        </h1>

                        <p className="mt-5 max-w-[52ch] text-base leading-relaxed" style={{ color: 'var(--sp-text-muted)' }}>
                            Stream high-end PC games from remote servers directly to your desktop, laptop, phone, or
                            Smart TV with zero massive downloads. Live game streaming coming soon.
                        </p>

                        <div className="mt-7 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => onPlayPreview(activeGame)}
                                className="sp-btn-primary chamfer-sm sp-accent-focus flex min-h-12 items-center gap-2 px-6 text-xs"
                            >
                                <Play size={16} weight="fill" aria-hidden="true" />
                                <span>Play {activeGame.title}</span>
                            </button>
                            <Link
                                href="/games"
                                className="sp-btn-outline chamfer-sm flex min-h-12 items-center gap-2 px-5 text-xs"
                            >
                                <Stack size={16} weight="bold" aria-hidden="true" />
                                <span>Game Catalog</span>
                            </Link>
                        </div>

                        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-3">
                            <div
                                className="sp-surface border-t-2 p-3"
                                style={{ borderTopColor: 'var(--sp-accent)' }}
                            >
                                <div className="font-display text-xs sm:text-sm" style={{ color: 'var(--sp-text)' }}>
                                    MULTI-SCREEN
                                </div>
                                <div className="mt-1 font-mono-tech text-[11px]" style={{ color: 'var(--sp-text-muted)' }}>
                                    PC · Mobile · TV
                                </div>
                            </div>
                            <div
                                className="sp-surface border-t-2 p-3"
                                style={{ borderTopColor: 'var(--sp-accent)' }}
                            >
                                <div className="font-display text-xs sm:text-sm" style={{ color: 'var(--sp-text)' }}>
                                    ZERO INSTALL
                                </div>
                                <div className="mt-1 font-mono-tech text-[11px]" style={{ color: 'var(--sp-text-muted)' }}>
                                    Save Storage
                                </div>
                            </div>
                            <div
                                className="sp-surface border-t-2 p-3"
                                style={{ borderTopColor: 'var(--sp-accent)' }}
                            >
                                <div className="font-display text-xs sm:text-sm" style={{ color: 'var(--sp-text)' }}>
                                    {startingPriceBadge}
                                </div>
                                <div className="mt-1 font-mono-tech text-[11px]" style={{ color: 'var(--sp-text-muted)' }}>
                                    Flexible Plans
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-7">
                        <div
                            className="chamfer-lg relative overflow-hidden border"
                            style={{
                                borderColor: 'var(--sp-border-strong)',
                                backgroundColor: '#050811',
                            }}
                        >
                            <div className="relative aspect-[16/9] w-full">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={activeGame.slug}
                                        src={activeGame.heroImage}
                                        alt={`${activeGame.title} featured artwork`}
                                        width={1920}
                                        height={1080}
                                        fetchPriority="high"
                                        initial={{ opacity: 0, scale: 1.03 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.35, ease: 'easeOut' }}
                                        className="h-full w-full object-cover"
                                    />
                                </AnimatePresence>

                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background: 'linear-gradient(180deg, rgba(5, 8, 17, 0.15) 0%, rgba(5, 8, 17, 0.35) 55%, rgba(5, 8, 17, 0.96) 100%)',
                                    }}
                                />

                                <div className="absolute top-3 right-3 z-10">
                                    <button
                                        type="button"
                                        onClick={() => setAutoPlay((prev) => !prev)}
                                        aria-label={autoPlay ? 'Pause hero auto-rotation' : 'Resume hero auto-rotation'}
                                        className="chamfer-sm flex h-11 items-center gap-2 border px-3 font-mono-tech text-[11px] font-semibold text-slate-100"
                                        style={{
                                            backgroundColor: 'rgba(5, 8, 17, 0.78)',
                                            borderColor: 'rgba(56, 189, 248, 0.45)',
                                        }}
                                    >
                                        {autoPlay ? (
                                            <>
                                                <Pause size={14} weight="bold" aria-hidden="true" />
                                                <span>Pause</span>
                                            </>
                                        ) : (
                                            <>
                                                <Play size={14} weight="bold" aria-hidden="true" />
                                                <span>Play</span>
                                            </>
                                        )}
                                    </button>
                                </div>

                                <div className="absolute right-0 bottom-0 left-0 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-end sm:p-6">
                                    <div>
                                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-sky-300">
                                            {activeGame.genres.join(' · ')} · {activeGame.releaseYear}
                                        </p>
                                        <h2 className="mt-1 font-display text-xl text-white sm:text-2xl">
                                            {activeGame.title}
                                        </h2>
                                    </div>
                                    <Link
                                        href={`/games/${activeGame.slug}`}
                                        className="sp-btn-primary chamfer-sm inline-flex min-h-11 shrink-0 items-center justify-center px-5 text-xs"
                                    >
                                        View Details
                                    </Link>
                                </div>
                            </div>
                        </div>

                        <div
                            role="tablist"
                            aria-label="Select featured hero game"
                            className="mt-4 grid grid-cols-5 gap-2 sm:gap-3"
                        >
                            {heroGames.map((game, index) => {
                                const isActive = index === activeIndex;
                                return (
                                    <button
                                        key={game.slug}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        aria-label={`Show ${game.title}`}
                                        onClick={() => {
                                            setActiveIndex(index);
                                            setAutoPlay(false);
                                        }}
                                        className="chamfer-sm relative overflow-hidden border transition-transform hover:-translate-y-0.5"
                                        style={{
                                            borderColor: isActive ? 'var(--sp-accent)' : 'var(--sp-border)',
                                            opacity: isActive ? 1 : 0.68,
                                        }}
                                    >
                                        <div className="aspect-[16/9] w-full bg-[#0a1224]">
                                            <img
                                                src={game.headerImage}
                                                alt={game.title}
                                                width={460}
                                                height={215}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        {isActive && (
                                            <span
                                                className="absolute inset-x-0 bottom-0 h-1"
                                                style={{ backgroundColor: 'var(--sp-accent)' }}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
