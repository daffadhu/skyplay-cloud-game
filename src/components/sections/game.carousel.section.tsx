'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import type { GameItem } from '../../data/games.data';
import { GameCard } from '../ui/game.card';
import { useSound } from '../../context/sound.context';

interface GameCarouselSectionProps {
    eyebrow: string;
    title: string;
    games: GameItem[];
    viewAllLabel?: string;
    onQuickPlay: (game: GameItem) => void;
}

export function GameCarouselSection({
    eyebrow,
    title,
    games,
    viewAllLabel,
    onQuickPlay,
}: GameCarouselSectionProps) {
    const trackRef = useRef<HTMLDivElement | undefined>(undefined);
    const { playCue } = useSound();

    function scrollTrack(direction: -1 | 1): void {
        const container = trackRef.current;
        if (!container) {
            return;
        }
        playCue('switch');
        const stepPx = Math.max(container.clientWidth * 0.78, 280);
        container.scrollBy({ left: direction * stepPx, behavior: 'smooth' });
    }

    return (
        <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                        {eyebrow}
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl" style={{ color: 'var(--sp-text)' }}>
                        {title}
                    </h2>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => scrollTrack(-1)}
                        aria-label={`Scroll ${title} left`}
                        className="sp-panel sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        <CaretLeft size={18} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => scrollTrack(1)}
                        aria-label={`Scroll ${title} right`}
                        className="sp-panel sp-nav-icon-btn chamfer-sm flex h-11 w-11 items-center justify-center"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        <CaretRight size={18} weight="bold" aria-hidden="true" />
                    </button>
                    {viewAllLabel && (
                        <Link
                            href="/games"
                            onClick={() => playCue('click')}
                            className="sp-btn-outline chamfer-sm ml-1 inline-flex min-h-11 items-center px-4 text-xs"
                        >
                            {viewAllLabel}
                        </Link>
                    )}
                </div>
            </div>

            <div
                ref={(node) => {
                    trackRef.current = node ?? undefined;
                }}
                className="sp-carousel-track mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 lg:gap-5"
            >
                {games.map((game) => (
                    <div
                        key={game.slug}
                        className="w-[172px] shrink-0 snap-start sm:w-[196px] lg:w-[208px]"
                    >
                        <GameCard game={game} onQuickPlay={onQuickPlay} />
                    </div>
                ))}
            </div>
        </section>
    );
}
