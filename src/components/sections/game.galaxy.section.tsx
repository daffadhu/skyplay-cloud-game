'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CaretLeft, CaretRight, Play } from '@phosphor-icons/react';
import { GAMES_CATALOG, type GameItem } from '../../data/games.data';
import { useSound } from '../../context/sound.context';

interface GameGalaxySectionProps {
    games?: GameItem[];
    onQuickPlay?: (game: GameItem) => void;
}

const DEFAULT_GALAXY_GAMES = GAMES_CATALOG.slice(0, 14);

export function GameGalaxySection({ games, onQuickPlay }: GameGalaxySectionProps) {
    const galaxyGames = games && games.length > 0 ? games : DEFAULT_GALAXY_GAMES;
    const [activeIndex, setActiveIndex] = useState(() => Math.min(3, Math.max(0, galaxyGames.length - 1)));
    const dragStartX = useRef(0);
    const { playCue } = useSound();

    function step(delta: number): void {
        playCue('switch');
        setActiveIndex((prev) => (prev + delta + galaxyGames.length) % galaxyGames.length);
    }

    const safeIndex = activeIndex % galaxyGames.length;
    const activeGame = galaxyGames[safeIndex] ?? galaxyGames[0];

    return (
        <section
            tabIndex={0}
            aria-label="Cloud game lineup. Use left and right arrow keys to browse."
            onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    step(1);
                } else if (event.key === 'ArrowLeft') {
                    event.preventDefault();
                    step(-1);
                }
            }}
            className="border-y py-16 lg:py-24"
            style={{
                backgroundColor: 'var(--sp-bg-elevated)',
                borderColor: 'var(--sp-border)',
            }}
        >
            <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="font-mono-tech text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--sp-accent)' }}>
                            CLOUD LINEUP
                        </p>
                        <h2 className="mt-2 font-display text-2xl sm:text-4xl" style={{ color: 'var(--sp-text)' }}>
                            Pick your next run
                        </h2>
                        <p className="mt-2 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                            Drag, swipe, or use arrow keys to flip through the deck. Click the center cover for details.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="mr-2 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                            {String(safeIndex + 1).padStart(2, '0')} / {String(galaxyGames.length).padStart(2, '0')}
                        </span>
                        <button
                            type="button"
                            onClick={() => step(-1)}
                            aria-label="Rotate galaxy left"
                            className="sp-panel chamfer-sm flex h-11 w-11 items-center justify-center transition-colors hover:border-[var(--sp-accent)]"
                            style={{ color: 'var(--sp-text)' }}
                        >
                            <CaretLeft size={20} weight="bold" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => step(1)}
                            aria-label="Rotate galaxy right"
                            className="sp-panel chamfer-sm flex h-11 w-11 items-center justify-center transition-colors hover:border-[var(--sp-accent)]"
                            style={{ color: 'var(--sp-text)' }}
                        >
                            <CaretRight size={20} weight="bold" aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <motion.div
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.18}
                    onDragStart={(_, info) => {
                        dragStartX.current = info.point.x;
                    }}
                    onDragEnd={(_, info) => {
                        const diff = info.point.x - dragStartX.current;
                        if (diff < -28 || info.velocity.x < -300) {
                            step(1);
                        } else if (diff > 28 || info.velocity.x > 300) {
                            step(-1);
                        }
                    }}
                    className="relative mt-10 flex h-[340px] cursor-grab items-center justify-center overflow-hidden select-none active:cursor-grabbing sm:h-[410px]"
                    style={{ perspective: 1100 }}
                >
                    {galaxyGames.map((game, index) => {
                        let offset = index - safeIndex;
                        if (offset > galaxyGames.length / 2) {
                            offset -= galaxyGames.length;
                        }
                        if (offset < -galaxyGames.length / 2) {
                            offset += galaxyGames.length;
                        }

                        const absOffset = Math.abs(offset);
                        if (absOffset > 3) {
                            return undefined;
                        }

                        const isCenter = offset === 0;
                        const xPos = offset * 185;
                        const scale = isCenter ? 1.04 : Math.max(0.7, 1 - absOffset * 0.12);
                        const opacity = isCenter ? 1 : Math.max(0.28, 1 - absOffset * 0.26);

                        return (
                            <motion.div
                                key={game.slug}
                                animate={{
                                    x: xPos,
                                    scale,
                                    opacity,
                                    rotateY: offset * -18,
                                    zIndex: 20 - absOffset,
                                }}
                                transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                                className="absolute w-[180px] sm:w-[225px]"
                            >
                                {isCenter ? (
                                    <Link
                                        href={`/games/${game.slug}`}
                                        onClick={() => playCue('click')}
                                        className="chamfer-md sp-accent-focus block overflow-hidden border-2"
                                        style={{ borderColor: 'var(--sp-accent)' }}
                                        aria-label={`Open ${game.title} details`}
                                    >
                                        <img
                                            src={game.coverImage}
                                            alt={game.title}
                                            width={600}
                                            height={900}
                                            draggable={false}
                                            className="aspect-[2/3] w-full object-cover"
                                        />
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            playCue('switch');
                                            setActiveIndex(index);
                                        }}
                                        aria-label={`Focus on ${game.title}`}
                                        className="chamfer-md block w-full overflow-hidden border transition-opacity hover:opacity-100"
                                        style={{ borderColor: 'var(--sp-border)' }}
                                    >
                                        <img
                                            src={game.coverImage}
                                            alt={game.title}
                                            width={600}
                                            height={900}
                                            draggable={false}
                                            className="aspect-[2/3] w-full object-cover"
                                        />
                                    </button>
                                )}
                            </motion.div>
                        );
                    })}
                </motion.div>

                <div className="mt-6 flex flex-col items-center text-center">
                    <h3 className="font-display text-xl sm:text-2xl" style={{ color: 'var(--sp-text)' }}>
                        {activeGame.title}
                    </h3>
                    <p className="mt-1 font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                        {activeGame.genres.join(' · ')} · {activeGame.releaseYear} · {activeGame.developer}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                        {onQuickPlay && (
                            <button
                                type="button"
                                onClick={() => {
                                    playCue('open');
                                    onQuickPlay(activeGame);
                                }}
                                className="sp-btn-primary chamfer-sm inline-flex min-h-11 items-center gap-2 px-5 text-xs"
                            >
                                <Play size={15} weight="fill" aria-hidden="true" />
                                <span>Play {activeGame.title}</span>
                            </button>
                        )}
                        <Link
                            href={`/games/${activeGame.slug}`}
                            onClick={() => playCue('click')}
                            className="sp-btn-outline chamfer-sm inline-flex min-h-11 items-center px-5 text-xs"
                        >
                            View Details
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
