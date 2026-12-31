'use client';

import { motion } from 'framer-motion';
import type { GameItem } from '@/data/games.data';

interface AuthBackdropProps {
    mode: 'login' | 'register' | 'forgot';
    sideTitle: string;
    slides: GameItem[];
    activeSlideIndex: number;
    onSelectSlide: (index: number) => void;
}

export function AuthBackdrop({
    mode,
    sideTitle,
    slides,
    activeSlideIndex,
    onSelectSlide,
}: AuthBackdropProps) {
    const activeSlide = slides[activeSlideIndex] ?? slides[0];

    return (
        <>
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                {slides.map((game, index) => (
                    <img
                        key={game.slug}
                        src={game.heroImage}
                        alt=""
                        className={`sp-auth-bg-img ${index === activeSlideIndex ? 'is-active' : ''}`}
                    />
                ))}
                <div className="sp-auth-scrim" />
            </div>

            <div className="relative z-10 hidden h-full flex-col justify-end px-10 pb-24 lg:flex xl:px-16">
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="max-w-xl"
                >
                    <p
                        className="font-mono-tech text-xs font-semibold uppercase tracking-[0.22em]"
                        style={{ color: '#7dd3fc' }}
                    >
                        SKYPLAY CLOUD // SESSION ACCESS
                    </p>
                    <h2
                        className="mt-3 font-display text-4xl leading-[1.08] tracking-tight xl:text-5xl"
                        style={{ color: '#f8fafc' }}
                    >
                        {sideTitle}
                    </h2>
                    {activeSlide && (
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <span
                                className="font-mono-tech text-xs font-semibold uppercase tracking-wider"
                                style={{ color: '#f8fafc' }}
                            >
                                {activeSlide.title}
                            </span>
                            <span className="h-1 w-1 rounded-full bg-sky-400" aria-hidden="true" />
                            <span className="text-xs" style={{ color: '#cbd5e1' }}>
                                {activeSlide.developer} &middot; {activeSlide.genres.slice(0, 2).join(' / ')}
                            </span>
                        </div>
                    )}

                    <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Featured game backdrops">
                        {slides.map((game, index) => {
                            const isCurrent = index === activeSlideIndex;
                            return (
                                <button
                                    key={game.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={isCurrent}
                                    aria-label={`Show ${game.title} backdrop`}
                                    onClick={() => onSelectSlide(index)}
                                    className="h-1.5 rounded-full transition-all duration-300"
                                    style={{
                                        width: isCurrent ? '2.5rem' : '0.85rem',
                                        backgroundColor: isCurrent ? '#38bdf8' : 'rgba(248, 250, 252, 0.32)',
                                    }}
                                />
                            );
                        })}
                    </div>
                </motion.div>
            </div>
        </>
    );
}
