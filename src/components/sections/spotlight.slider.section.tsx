'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { CaretLeft, CaretRight, Play } from '@phosphor-icons/react';
import type { GameItem } from '../../data/games.data';
import { useSound } from '../../context/sound.context';
import { GameVideoPreview } from '../ui/game.video.preview';

interface SpotlightSliderSectionProps {
    eyebrow: string;
    games: GameItem[];
    align?: 'left' | 'right';
    onPlayPreview: (game: GameItem) => void;
}

export function SpotlightSliderSection({
    eyebrow,
    games,
    align = 'right',
    onPlayPreview,
}: SpotlightSliderSectionProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const { playCue } = useSound();

    if (games.length === 0) {
        return undefined;
    }

    const activeGame = games[activeIndex] ?? games[0];
    const isLeft = align === 'left';

    function step(delta: number): void {
        playCue('switch');
        setActiveIndex((prev) => (prev + delta + games.length) % games.length);
    }

    return (
        <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
            <div
                className="chamfer-lg relative overflow-hidden border"
                style={{ borderColor: 'var(--sp-border-strong)', backgroundColor: '#050811' }}
            >
                <AnimatePresence mode="wait">
                    <motion.img
                        key={activeGame.slug}
                        src={activeGame.heroImage}
                        alt={activeGame.title}
                        width={1920}
                        height={1080}
                        loading="lazy"
                        initial={{ opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                </AnimatePresence>

                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background: isLeft
                            ? 'linear-gradient(270deg, rgba(5, 8, 17, 0.96) 0%, rgba(5, 8, 17, 0.8) 54%, rgba(5, 8, 17, 0.32) 100%)'
                            : 'linear-gradient(90deg, rgba(5, 8, 17, 0.96) 0%, rgba(5, 8, 17, 0.8) 54%, rgba(5, 8, 17, 0.32) 100%)',
                    }}
                />

                <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
                    <div className={`lg:col-span-7 ${isLeft ? 'lg:order-2' : 'lg:order-1'}`}>
                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest text-sky-300">
                            {eyebrow} // {activeGame.developer}
                        </p>
                        <h2 className="mt-2 font-display text-2xl text-white sm:text-4xl">
                            {activeGame.title}
                        </h2>
                        <p className="mt-1.5 font-mono-tech text-xs text-slate-300">
                            {activeGame.genres.join(' · ')} · {activeGame.releaseYear}
                        </p>
                        <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                            {activeGame.summary}
                        </p>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    playCue('open');
                                    onPlayPreview(activeGame);
                                }}
                                className="sp-btn-primary chamfer-sm inline-flex min-h-12 items-center gap-2 px-6 text-xs"
                            >
                                <Play size={15} weight="fill" aria-hidden="true" />
                                <span>Launch Preview Session</span>
                            </button>
                            <Link
                                href={`/games/${activeGame.slug}`}
                                onClick={() => playCue('click')}
                                className="chamfer-sm inline-flex min-h-12 items-center border border-sky-400/60 bg-slate-950/70 px-5 font-mono-tech text-xs font-semibold uppercase tracking-wider text-sky-200 transition-colors hover:bg-sky-400/15"
                            >
                                View Details
                            </Link>
                        </div>
                    </div>

                    <div className={`lg:col-span-5 ${isLeft ? 'lg:order-1' : 'lg:order-2'}`}>
                        <div className="chamfer-md overflow-hidden border border-sky-400/45 bg-slate-950/80 shadow-2xl">
                            <div className="relative aspect-[16/9] w-full overflow-hidden">
                                <AnimatePresence mode="wait">
                                    <motion.img
                                        key={`${activeGame.slug}-preview`}
                                        src={activeGame.gameplayImage}
                                        alt={`${activeGame.title} gameplay preview`}
                                        width={960}
                                        height={540}
                                        loading="lazy"
                                        initial={{ opacity: 0, scale: 1.04 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.3, ease: 'easeOut' }}
                                        className="h-full w-full object-cover"
                                    />
                                </AnimatePresence>
                                {activeGame.trailerUrl && (
                                    <GameVideoPreview key={activeGame.slug} src={activeGame.trailerUrl} />
                                )}
                                <div className="absolute top-2.5 left-2.5 z-10 chamfer-sm bg-slate-950/80 px-2.5 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-sky-300">
                                    Trailer Preview
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-sky-400/20 bg-slate-950/65 px-6 py-3.5 sm:px-10">
                    <div className="flex items-center gap-2" role="tablist" aria-label={`Select ${eyebrow} highlight`}>
                        {games.map((game, index) => {
                            const isActive = index === activeIndex;
                            return (
                                <button
                                    key={game.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-label={`Show ${game.title}`}
                                    onClick={() => {
                                        playCue('switch');
                                        setActiveIndex(index);
                                    }}
                                    className="h-2.5 transition-all duration-200"
                                    style={{
                                        width: isActive ? '28px' : '10px',
                                        backgroundColor: isActive ? 'var(--sp-accent)' : 'rgba(148, 163, 184, 0.4)',
                                    }}
                                />
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="mr-1 font-mono-tech text-[11px] text-slate-300">
                            {String(activeIndex + 1).padStart(2, '0')} / {String(games.length).padStart(2, '0')}
                        </span>
                        <button
                            type="button"
                            onClick={() => step(-1)}
                            aria-label="Previous spotlight"
                            className="chamfer-sm flex h-10 w-10 items-center justify-center border border-sky-400/35 bg-slate-950/80 text-slate-100 transition-colors hover:border-sky-400"
                        >
                            <CaretLeft size={16} weight="bold" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => step(1)}
                            aria-label="Next spotlight"
                            className="chamfer-sm flex h-10 w-10 items-center justify-center border border-sky-400/35 bg-slate-950/80 text-slate-100 transition-colors hover:border-sky-400"
                        >
                            <CaretRight size={16} weight="bold" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
