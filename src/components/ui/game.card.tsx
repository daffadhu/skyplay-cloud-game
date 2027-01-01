'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Heart, LockKey, Play } from '@phosphor-icons/react';
import type { GameItem } from '../../data/games.data';
import { isFreeGameTier } from '../../lib/game-slug';
import { useAccount } from '../../context/account.context';
import { useSound } from '../../context/sound.context';
import { GameVideoPreview } from './game.video.preview';

interface GameCardProps {
    game: GameItem;
    compact?: boolean;
    onQuickPlay?: (game: GameItem) => void;
}

export function GameCard({ game, compact = false, onQuickPlay }: GameCardProps) {
    const { hasPremiumAccess, favoriteSlugs, toggleFavorite } = useAccount();
    const { playCue } = useSound();
    const isFavorite = favoriteSlugs.includes(game.slug);
    const isFreeGame = isFreeGameTier(game.tier);
    const canPlay = isFreeGame || hasPremiumAccess;

    const cardRef = useRef<HTMLDivElement>(undefined as unknown as HTMLDivElement);
    const hoverTimerRef = useRef<number | undefined>(undefined);
    const [showVideo, setShowVideo] = useState(false);

    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);

    const smoothX = useSpring(pointerX, { stiffness: 260, damping: 24 });
    const smoothY = useSpring(pointerY, { stiffness: 260, damping: 24 });

    const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
    const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);

    useEffect(() => {
        return () => {
            if (hoverTimerRef.current !== undefined) {
                window.clearTimeout(hoverTimerRef.current);
            }
        };
    }, []);

    function handleMouseMove(event: MouseEvent<HTMLDivElement>): void {
        if (!cardRef.current || window.matchMedia('(pointer: coarse)').matches) {
            return;
        }
        const rect = cardRef.current.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        pointerX.set(x);
        pointerY.set(y);
    }

    function handlePointerEnter(event: PointerEvent<HTMLDivElement>): void {
        playCue('hover');
        if (event.pointerType === 'touch' || !game.trailerUrl) {
            return;
        }
        if (hoverTimerRef.current !== undefined) {
            window.clearTimeout(hoverTimerRef.current);
        }
        hoverTimerRef.current = window.setTimeout(() => {
            setShowVideo(true);
        }, 120);
    }

    function handleMouseLeave(): void {
        pointerX.set(0);
        pointerY.set(0);
        if (hoverTimerRef.current !== undefined) {
            window.clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = undefined;
        }
        setShowVideo(false);
    }

    return (
        <motion.article
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onPointerEnter={handlePointerEnter}
            onMouseLeave={handleMouseLeave}
            style={{ rotateX, rotateY, transformPerspective: 900 }}
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className="group relative flex flex-col will-change-transform"
        >
            <div className="sp-surface chamfer-md relative overflow-hidden transition-colors group-hover:border-[var(--sp-accent)]">
                <Link
                    href={`/games/${game.slug}`}
                    onClick={() => playCue('click')}
                    className="block focus-visible:outline-2"
                    aria-label={`View details for ${game.title}`}
                >
                    <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0a1224]">
                        <img
                            src={game.coverImage}
                            alt={`${game.title} cover`}
                            width={600}
                            height={900}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                        />
                        {showVideo && game.trailerUrl && (
                            <GameVideoPreview src={game.trailerUrl} />
                        )}
                        <div
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
                            style={{
                                background: 'linear-gradient(to top, rgba(5, 8, 17, 0.96) 0%, rgba(5, 8, 17, 0.45) 55%, transparent 100%)',
                            }}
                        />
                        <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2">
                            <span
                                className="chamfer-sm px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
                                style={
                                    !showVideo && isFreeGame
                                        ? { backgroundColor: 'var(--sp-success)', color: '#050811' }
                                        : { backgroundColor: 'var(--sp-accent)', color: 'var(--sp-accent-ink)' }
                                }
                            >
                                {showVideo ? 'Trailer' : game.tier}
                            </span>
                            <span className="font-mono-tech text-[11px] font-semibold text-slate-200">
                                {game.releaseYear}
                            </span>
                        </div>
                    </div>
                </Link>

                {onQuickPlay && (
                    <button
                        type="button"
                        onClick={() => {
                            playCue('open');
                            onQuickPlay(game);
                        }}
                        aria-label={canPlay ? `Quick play ${game.title}` : `Unlock ${game.title} with Premium`}
                        className="sp-btn-primary chamfer-sm absolute top-2.5 left-2.5 flex h-10 items-center gap-1.5 px-2.5 text-[10px] opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100"
                    >
                        {canPlay ? (
                            <>
                                <Play size={13} weight="fill" aria-hidden="true" />
                                <span>{isFreeGame && !hasPremiumAccess ? 'Play Free' : 'Play'}</span>
                            </>
                        ) : (
                            <>
                                <LockKey size={13} weight="bold" aria-hidden="true" />
                                <span>Premium</span>
                            </>
                        )}
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => {
                        playCue('click');
                        toggleFavorite(game.slug);
                    }}
                    aria-label={isFavorite ? `Remove ${game.title} from favorites` : `Save ${game.title} to favorites`}
                    aria-pressed={isFavorite}
                    className="chamfer-sm absolute top-2.5 right-2.5 flex h-10 w-10 items-center justify-center border transition-colors"
                    style={{
                        backgroundColor: 'rgba(5, 8, 17, 0.82)',
                        borderColor: isFavorite ? 'var(--sp-accent)' : 'rgba(148, 163, 184, 0.35)',
                        color: isFavorite ? '#38bdf8' : '#e2e8f0',
                    }}
                >
                    <Heart size={18} weight={isFavorite ? 'fill' : 'bold'} aria-hidden="true" />
                </button>
            </div>

            {!compact && (
                <div className="mt-3 px-0.5">
                    <Link
                        href={`/games/${game.slug}`}
                        onClick={() => playCue('click')}
                        className="block truncate text-sm font-bold transition-colors hover:underline"
                        style={{ color: 'var(--sp-text)' }}
                    >
                        {game.title}
                    </Link>
                    <p className="mt-1 truncate font-mono-tech text-xs" style={{ color: 'var(--sp-text-muted)' }}>
                        {game.genres.slice(0, 2).join(' · ')}
                    </p>
                </div>
            )}
        </motion.article>
    );
}
